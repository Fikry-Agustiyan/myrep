"use server";

import { eq } from "drizzle-orm";
import { adminUser } from "@/db/schema";
import { verifikasiAksesAdmin, type PeranAdmin } from "@/lib/admin/rbac";
import {
  tanganiErrorDatabaseAdmin,
  type ResponsAksiAdmin,
} from "@/lib/admin/util-aksi";
import { getDb } from "@/lib/drizzle";
import { getEnvPublik } from "@/lib/env-publik";
import { buatKlienSupabaseService } from "@/lib/supabase/klien-service";
import { KODE_ERROR, buatResponsError } from "@/lib/validasi/kode-error";
import {
  buatResponsErrorValidasi,
  skemaResetSandiPenggunaAdmin,
  skemaTambahPenggunaAdmin,
  skemaUbahPeranPenggunaAdmin,
  type MasukanResetSandiPenggunaAdmin,
  type MasukanTambahPenggunaAdmin,
  type MasukanUbahPeranPenggunaAdmin,
} from "@/lib/validasi/skema-admin";

export interface BarisPenggunaAdmin {
  id: string;
  email: string;
  peran: PeranAdmin;
  createdAtIso: string;
  updatedAtIso: string;
}

const KOLOM_PENGGUNA_ADMIN = {
  id: adminUser.id,
  email: adminUser.email,
  peran: adminUser.peran,
  createdAt: adminUser.createdAt,
  updatedAt: adminUser.updatedAt,
};

function petakanBarisPengguna(baris: {
  id: string;
  email: string;
  peran: PeranAdmin;
  createdAt: Date;
  updatedAt: Date;
}): BarisPenggunaAdmin {
  return {
    id: baris.id,
    email: baris.email,
    peran: baris.peran,
    createdAtIso: baris.createdAt.toISOString(),
    updatedAtIso: baris.updatedAt.toISOString(),
  };
}

const PESAN_VALIDASI_AUTH: ReadonlyMap<string, string> = new Map([
  ["weak_password", "Kata sandi belum memenuhi syarat keamanan"],
  ["email_address_invalid", "Format email ditolak oleh autentikasi"],
  ["validation_failed", "Data pengguna tidak memenuhi ketentuan autentikasi"],
]);

function isErrorEmailDuplikat(error: {
  code?: string;
  message?: string;
}): boolean {
  const kode = error.code?.toLowerCase() ?? "";
  if (kode === "email_exists" || kode === "user_already_exists") {
    return true;
  }
  const pesan = error.message?.toLowerCase() ?? "";
  return (
    pesan.includes("already registered") ||
    pesan.includes("already exists") ||
    pesan.includes("email exists") ||
    pesan.includes("duplicate")
  );
}

function catatErrorServerAuth(konteks: string): void {
  console.error(
    JSON.stringify({
      waktu: new Date().toISOString(),
      kode: KODE_ERROR.KESALAHAN_SERVER,
      konteks,
    })
  );
}

export async function tambahPenggunaAdmin(
  masukan: MasukanTambahPenggunaAdmin
): Promise<ResponsAksiAdmin<BarisPenggunaAdmin>> {
  const akses = await verifikasiAksesAdmin(["admin"], { wajibMfaAal2: true });
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaTambahPenggunaAdmin.safeParse(masukan);
  if (!hasilValidasi.success) {
    const issuePertama = hasilValidasi.error.issues[0];
    return {
      sukses: false,
      error: buatResponsErrorValidasi(issuePertama?.message),
    };
  }

  const data = hasilValidasi.data;
  const supabaseService = buatKlienSupabaseService();

  let idPenggunaAuth: string;
  try {
    const { data: hasilAuth, error: errorAuth } =
      await supabaseService.auth.admin.createUser({
        email: data.email,
        password: data.kataSandi,
        email_confirm: true,
      });

    if (errorAuth || !hasilAuth.user) {
      if (errorAuth && isErrorEmailDuplikat(errorAuth)) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.DATA_SUDAH_ADA),
        };
      }
      const detailValidasiAuth = errorAuth?.code
        ? PESAN_VALIDASI_AUTH.get(errorAuth.code.toLowerCase())
        : undefined;
      if (detailValidasiAuth) {
        return {
          sukses: false,
          error: buatResponsError(
            KODE_ERROR.DATA_TIDAK_VALID,
            detailValidasiAuth
          ),
        };
      }
      catatErrorServerAuth("tambahPenggunaAdmin:createUser");
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
      };
    }

    idPenggunaAuth = hasilAuth.user.id;
  } catch {
    catatErrorServerAuth("tambahPenggunaAdmin:createUserException");
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
    };
  }

  try {
    const [dibuat] = await getDb()
      .insert(adminUser)
      .values({
        id: idPenggunaAuth,
        email: data.email,
        peran: data.peran,
      })
      .returning(KOLOM_PENGGUNA_ADMIN);

    if (!dibuat) {
      await supabaseService.auth.admin
        .deleteUser(idPenggunaAuth)
        .catch(() => undefined);
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
      };
    }

    return {
      sukses: true,
      data: petakanBarisPengguna(dibuat),
    };
  } catch (error) {
    await supabaseService.auth.admin
      .deleteUser(idPenggunaAuth)
      .catch(() => undefined);
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "tambahPenggunaAdmin"),
    };
  }
}

export async function ubahPeranPenggunaAdmin(
  masukan: MasukanUbahPeranPenggunaAdmin
): Promise<ResponsAksiAdmin<BarisPenggunaAdmin>> {
  const akses = await verifikasiAksesAdmin(["admin"], { wajibMfaAal2: true });
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaUbahPeranPenggunaAdmin.safeParse(masukan);
  if (!hasilValidasi.success) {
    const issuePertama = hasilValidasi.error.issues[0];
    return {
      sukses: false,
      error: buatResponsErrorValidasi(issuePertama?.message),
    };
  }

  const data = hasilValidasi.data;

  try {
    return await getDb().transaction(async (tx) => {
      const daftarAdminAktif = await tx
        .select({ id: adminUser.id })
        .from(adminUser)
        .where(eq(adminUser.peran, "admin"))
        .for("update");

      const [target] = await tx
        .select({ id: adminUser.id, peran: adminUser.peran })
        .from(adminUser)
        .where(eq(adminUser.id, data.id))
        .limit(1);

      if (!target) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
        };
      }

      if (
        target.peran === "admin" &&
        data.peran !== "admin" &&
        daftarAdminAktif.length <= 1
      ) {
        return {
          sukses: false,
          error: buatResponsError(
            KODE_ERROR.ADMIN_TERAKHIR_TIDAK_BISA_DITURUNKAN
          ),
        };
      }

      const [diperbarui] = await tx
        .update(adminUser)
        .set({
          peran: data.peran,
          updatedAt: new Date(),
        })
        .where(eq(adminUser.id, data.id))
        .returning(KOLOM_PENGGUNA_ADMIN);

      if (!diperbarui) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
        };
      }

      return {
        sukses: true,
        data: petakanBarisPengguna(diperbarui),
      };
    });
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "ubahPeranPenggunaAdmin"),
    };
  }
}

export async function kirimTautanResetSandiAdmin(
  masukan: MasukanResetSandiPenggunaAdmin
): Promise<ResponsAksiAdmin<{ id: string; email: string }>> {
  const akses = await verifikasiAksesAdmin(["admin"], { wajibMfaAal2: true });
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaResetSandiPenggunaAdmin.safeParse(masukan);
  if (!hasilValidasi.success) {
    const issuePertama = hasilValidasi.error.issues[0];
    return {
      sukses: false,
      error: buatResponsErrorValidasi(issuePertama?.message),
    };
  }

  try {
    const [target] = await getDb()
      .select({ id: adminUser.id, email: adminUser.email })
      .from(adminUser)
      .where(eq(adminUser.id, hasilValidasi.data.id))
      .limit(1);

    if (!target) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    const origin = getEnvPublik().NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
    const { error } = await buatKlienSupabaseService().auth.resetPasswordForEmail(
      target.email,
      {
        redirectTo: `${origin}/admin/login`,
      }
    );

    if (error) {
      catatErrorServerAuth("kirimTautanResetSandiAdmin");
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
      };
    }

    return {
      sukses: true,
      data: {
        id: target.id,
        email: target.email,
      },
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "kirimTautanResetSandiAdmin"),
    };
  }
}
