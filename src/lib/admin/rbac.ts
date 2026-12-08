import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { eq } from "drizzle-orm";
import { adminUser } from "@/db/schema";
import { getDb } from "@/lib/drizzle";
import { buatKlienSupabaseServer } from "@/lib/supabase/klien-server";
import { KODE_ERROR, buatResponsError, type ResponsError } from "@/lib/validasi/kode-error";

export type PeranAdmin = "admin" | "editor" | "viewer";

export interface SesiAdmin {
  id: string;
  email: string;
  peran: PeranAdmin;
}

export type HasilVerifikasiAkses =
  { sukses: true; sesi: SesiAdmin } | { sukses: false; error: ResponsError };

export const ambilSesiAdminSaatIni = cache(async (): Promise<SesiAdmin | null> => {
  await io();
  const supabase = await buatKlienSupabaseServer();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const [barisAdmin] = await getDb()
    .select({
      id: adminUser.id,
      email: adminUser.email,
      peran: adminUser.peran,
    })
    .from(adminUser)
    .where(eq(adminUser.id, user.id))
    .limit(1);

  if (!barisAdmin) {
    return null;
  }

  return {
    id: barisAdmin.id,
    email: barisAdmin.email,
    peran: barisAdmin.peran,
  };
});

export function isMfaE2eDinonaktifkan(): boolean {
  return process.env.NONAKTIFKAN_MFA_E2E === "true" && process.env.NODE_ENV !== "production";
}

export async function cekStatusMfaAal2(
  supabase?: Awaited<ReturnType<typeof buatKlienSupabaseServer>>
): Promise<boolean> {
  if (isMfaE2eDinonaktifkan()) {
    return true;
  }

  let klien = supabase;
  if (!klien) {
    klien = await buatKlienSupabaseServer();
  }

  const { data, error } = await klien.auth.mfa.getAuthenticatorAssuranceLevel();
  return !error && data?.currentLevel === "aal2";
}

export async function verifikasiAksesAdmin(
  peranDiizinkan: readonly PeranAdmin[],
  opsi?: { wajibMfaAal2?: boolean }
): Promise<HasilVerifikasiAkses> {
  const supabase = await buatKlienSupabaseServer();
  const {
    data: { user },
    error: errorAuth,
  } = await supabase.auth.getUser();

  if (errorAuth || !user) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.BELUM_TERAUTENTIKASI),
    };
  }

  const [barisAdmin] = await getDb()
    .select({
      id: adminUser.id,
      email: adminUser.email,
      peran: adminUser.peran,
    })
    .from(adminUser)
    .where(eq(adminUser.id, user.id))
    .limit(1);

  if (!barisAdmin || !peranDiizinkan.includes(barisAdmin.peran)) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.AKSES_DITOLAK),
    };
  }

  if (opsi?.wajibMfaAal2) {
    const mfaTerverifikasi = await cekStatusMfaAal2(supabase);
    if (!mfaTerverifikasi) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.MFA_DIPERLUKAN),
      };
    }
  }

  return {
    sukses: true,
    sesi: {
      id: barisAdmin.id,
      email: barisAdmin.email,
      peran: barisAdmin.peran,
    },
  };
}
