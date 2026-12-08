import { redirect } from "next/navigation";
import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { adminUser } from "@/db/schema";
import { KerangkaAdmin } from "@/components/admin/kerangka-admin";
import { ManajemenPengguna } from "@/components/admin/manajemen-pengguna";
import styles from "@/components/admin/manajemen-tabel.module.css";
import type { BarisPenggunaAdmin } from "@/lib/admin/aksi-pengguna";
import { ambilSesiAdminSaatIni, cekStatusMfaAal2 } from "@/lib/admin/rbac";
import { getDb } from "@/lib/drizzle";

async function KontenManajemenPengguna() {
  const sesi = await ambilSesiAdminSaatIni();
  if (!sesi) {
    redirect("/admin/login");
  }

  let mfaTerverifikasi = false;
  let daftarPenggunaAwal: BarisPenggunaAdmin[] = [];

  if (sesi.peran === "admin") {
    const [statusMfa, barisPengguna] = await Promise.all([
      cekStatusMfaAal2(),
      getDb()
        .select({
          id: adminUser.id,
          email: adminUser.email,
          peran: adminUser.peran,
          createdAt: adminUser.createdAt,
          updatedAt: adminUser.updatedAt,
        })
        .from(adminUser)
        .orderBy(asc(adminUser.createdAt), asc(adminUser.email)),
    ]);

    mfaTerverifikasi = statusMfa;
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
