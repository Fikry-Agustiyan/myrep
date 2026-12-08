import { redirect } from "next/navigation";
import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { cabang } from "@/db/schema";
import { KerangkaAdmin } from "@/components/admin/kerangka-admin";
import { ManajemenCabang } from "@/components/admin/manajemen-cabang";
import styles from "@/components/admin/manajemen-tabel.module.css";
import { ambilSesiAdminSaatIni } from "@/lib/admin/rbac";
import { getDb } from "@/lib/drizzle";

async function KontenManajemenCabang() {
  const sesi = await ambilSesiAdminSaatIni();
  if (!sesi) {
    redirect("/admin/login");
  }

  const daftarCabang = await getDb()
    .select({
      id: cabang.id,
      slug: cabang.slug,
      nama: cabang.nama,
      alamat: cabang.alamat,
      sudahTerbit: cabang.sudahTerbit,
      sumber: cabang.sumber,
    })
    .from(cabang)
    .orderBy(asc(cabang.nama));

  return (
    <KerangkaAdmin
      judulHalaman="Manajemen Cabang"
      deskripsiHalaman="Kelola daftar kantor cabang resmi MyRepublic, alamat lengkap, sumber data, dan status terbit."
    >
      <ManajemenCabang daftarCabangAwal={daftarCabang} peran={sesi.peran} />
    </KerangkaAdmin>
  );
}

export default function HalamanAdminCabang() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat manajemen cabang"
          className={styles["skeleton-halaman"]}
        >
          <div className={styles["skeleton-kartu"]} />
          <div className={styles["skeleton-kartu"]} />
        </div>
      }
    >
      <KontenManajemenCabang />
    </Suspense>
  );
}
