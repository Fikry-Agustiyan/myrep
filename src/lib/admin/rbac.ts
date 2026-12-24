import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { eq } from "drizzle-orm";
import { adminUser } from "@/db/schema";
import { getDb } from "@/lib/drizzle";
import { buatKlienSupabaseServer } from "@/lib/supabase/klien-server";
import { KODE_ERROR, buatResponsError, type ResponsError } from "@/lib/validasi/kode-error";
import { catatAuditAdmin } from "@/lib/admin/keamanan";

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

export async function verifikasiAksesAdmin(
  peranDiizinkan: readonly PeranAdmin[]
): Promise<HasilVerifikasiAkses> {
  const supabase = await buatKlienSupabaseServer();
  const {
    data: { user },
    error: errorAuth,
  } = await supabase.auth.getUser();

  if (errorAuth || !user) {
    catatAuditAdmin("tulis_anonim_ditolak", "anonim");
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
    catatAuditAdmin("tulis_non_admin_ditolak", user.email ?? user.id);
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.AKSES_DITOLAK),
    };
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
