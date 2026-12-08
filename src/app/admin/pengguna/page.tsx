import { redirect } from "next/navigation";
import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { adminUser } from "@/db/schema";
import { KerangkaAdmin } from "@/components/admin/kerangka-admin";
import { ManajemenPengguna } from "@/components/admin/manajemen-pengguna";
import styles from "@/components/admin/manajemen-tabel.module.css";
import type { BarisPenggunaAdmin } from "@/lib/admin/aksi-pengguna";
import { ambilSesiAdminSaatIni } from "@/lib/admin/rbac";
import { getDb } from "@/lib/drizzle";
import { buatKlienSupabaseServer } from "@/lib/supabase/klien-server";

async function KontenManajemenPengguna() {
  const sesi = await ambilSesiAdminSaatIni();
  if (!sesi) {
    redirect("/admin/login");
  }

  const mfaDinonaktifkanUntukUji =
    process.env.NONAKTIFKAN_MFA_E2E === "true" &&
    process.env.NODE_ENV !== "production";

  let mfaTerverifikasi = mfaDinonaktifkanUntukUji;
  if (!mfaTerverifikasi && sesi.peran === "admin") {
    const supabase = await buatKlienSupabaseServer();
    const { data: dataAal, error: errorAal } =
      await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    mfaTerverifikasi = !errorAal && dataAal?.currentLevel === "aal2";
  }

  let daftarPenggunaAwal: BarisPenggunaAdmin[] = [];
  if (sesi.peran === "admin") {
    const barisPengguna = await getDb()
      .select({
        id: adminUser.id,
        email: adminUser.email,
        peran: adminUser.peran,
        createdAt: adminUser.createdAt,
        updatedAt: adminUser.updatedAt,
      })
      .from(adminUser)
      .orderBy(asc(adminUser.createdAt), asc(adminUser.email));

    daftarPenggunaAwal = barisPengguna.map((item) => ({
      id: item.id,
      email: item.email,
      peran: item.peran,
      createdAtIso: item.createdAt.toISOString(),
      updatedAtIso: item.updatedAt.toISOString(),
    }));
  }

  return (
    <KerangkaAdmin
      judulHalaman="Pengguna & Peran"
      deskripsiHalaman="Kelola daftar akun administrator, editor, dan viewer beserta penetapan peran dan tautan reset kata sandi."
      peranDiizinkan={["admin"]}
    >
      <ManajemenPengguna
        daftarPenggunaAwal={daftarPenggunaAwal}
        idPenggunaSaatIni={sesi.peran === "admin" ? sesi.id : undefined}
        mfaTerverifikasi={mfaTerverifikasi}
      />
    </KerangkaAdmin>
  );
}

export default function HalamanAdminPengguna() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat manajemen pengguna dan peran"
          className={styles["skeleton-halaman"]}
        >
          <div className={styles["skeleton-kartu"]} />
          <div className={styles["skeleton-kartu"]} />
        </div>
      }
    >
      <KontenManajemenPengguna />
    </Suspense>
  );
}
