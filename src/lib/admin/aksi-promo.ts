"use server";

import { eq } from "drizzle-orm";
import { promo } from "@/db/schema";
import { verifikasiAksesAdmin } from "@/lib/admin/rbac";
import { revalidasiEntitas } from "@/lib/admin/revalidasi";
import {
  tanganiErrorDatabaseAdmin,
  type ResponsAksiAdmin,
} from "@/lib/admin/util-aksi";
import { getDb } from "@/lib/drizzle";
import { KODE_ERROR, buatResponsError } from "@/lib/validasi/kode-error";
import {
  buatResponsErrorValidasi,
  skemaIdUuidAdmin,
  skemaPromoAdmin,
  skemaToggleTerbitAdmin,
  type MasukanPromoAdmin,
} from "@/lib/validasi/skema-admin";

export interface BarisPromoAdmin {
  id: string;
  slug: string;
  nama: string;
  periode: string;
  periodeMulai: string | null;
  periodeSelesai: string | null;
  catatan: string | null;
  catatanPublik: string | null;
  deskripsi: string;
  gambarUrl: string | null;
  sumber: string;
  sudahTerbit: boolean;
}

const KOLOM_PROMO_ADMIN = {
  id: promo.id,
  slug: promo.slug,
  nama: promo.nama,
  periode: promo.periode,
  periodeMulai: promo.periodeMulai,
  periodeSelesai: promo.periodeSelesai,
  catatan: promo.catatan,
  catatanPublik: promo.catatanPublik,
  deskripsi: promo.deskripsi,
  gambarUrl: promo.gambarUrl,
  sumber: promo.sumber,
  sudahTerbit: promo.sudahTerbit,
};

export async function simpanPromoAdmin(
  masukan: MasukanPromoAdmin
): Promise<ResponsAksiAdmin<BarisPromoAdmin>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaPromoAdmin.safeParse(masukan);
  if (!hasilValidasi.success) {
    const issuePertama = hasilValidasi.error.issues[0];
    return {
      sukses: false,
      error: buatResponsErrorValidasi(issuePertama?.message),
    };
  }

  const data = hasilValidasi.data;

  try {
    const db = getDb();
    let barisTersimpan: BarisPromoAdmin | undefined;

    if (data.id) {
      const [diperbarui] = await db
        .update(promo)
        .set({
          slug: data.slug,
          nama: data.nama,
          periode: data.periode,
          periodeMulai: data.periodeMulai,
          periodeSelesai: data.periodeSelesai,
          deskripsi: data.deskripsi,
          gambarUrl: data.gambarUrl,
          catatan: data.catatan,
          catatanPublik: data.catatanPublik,
          sumber: data.sumber,
          sudahTerbit: data.sudahTerbit,
          updatedAt: new Date(),
        })
        .where(eq(promo.id, data.id))
        .returning(KOLOM_PROMO_ADMIN);

      if (!diperbarui) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
        };
      }

      barisTersimpan = diperbarui;
    } else {
      const [dibuat] = await db
        .insert(promo)
        .values({
          slug: data.slug,
          nama: data.nama,
          periode: data.periode,
          periodeMulai: data.periodeMulai,
          periodeSelesai: data.periodeSelesai,
          deskripsi: data.deskripsi,
          gambarUrl: data.gambarUrl,
          catatan: data.catatan,
          catatanPublik: data.catatanPublik,
          sumber: data.sumber,
          sudahTerbit: data.sudahTerbit,
        })
        .returning(KOLOM_PROMO_ADMIN);

      if (!dibuat) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
        };
      }

      barisTersimpan = dibuat;
    }

    revalidasiEntitas("promo");

    return {
      sukses: true,
      data: barisTersimpan,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "simpanPromoAdmin"),
    };
  }
}

export async function ubahTerbitPromoAdmin(
  id: string,
  sudahTerbit: boolean
): Promise<ResponsAksiAdmin<BarisPromoAdmin>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaToggleTerbitAdmin.safeParse({ id, sudahTerbit });
  if (!hasilValidasi.success) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.DATA_TIDAK_VALID),
    };
  }

  try {
    const [diperbarui] = await getDb()
      .update(promo)
      .set({
        sudahTerbit: hasilValidasi.data.sudahTerbit,
        updatedAt: new Date(),
      })
      .where(eq(promo.id, hasilValidasi.data.id))
      .returning(KOLOM_PROMO_ADMIN);

    if (!diperbarui) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    revalidasiEntitas("promo");

    return {
      sukses: true,
      data: diperbarui,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "ubahTerbitPromoAdmin"),
    };
  }
}

export async function hapusPromoAdmin(
  id: string
): Promise<ResponsAksiAdmin<{ id: string; nama: string }>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaIdUuidAdmin.safeParse(id);
  if (!hasilValidasi.success) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.DATA_TIDAK_VALID),
    };
  }

  try {
    const [terhapus] = await getDb()
      .delete(promo)
      .where(eq(promo.id, hasilValidasi.data))
      .returning({ id: promo.id, nama: promo.nama });

    if (!terhapus) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    revalidasiEntitas("promo");

    return {
      sukses: true,
      data: terhapus,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "hapusPromoAdmin"),
    };
  }
}
