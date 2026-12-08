import { redirect } from "next/navigation";
import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { testimoni } from "@/db/schema";
import { KerangkaAdmin } from "@/components/admin/kerangka-admin";
import { ManajemenTestimoni } from "@/components/admin/manajemen-testimoni";
import styles from "@/components/admin/manajemen-tabel.module.css";
import { ambilSesiAdminSaatIni } from "@/lib/admin/rbac";
import { getDb } from "@/lib/drizzle";

async function KontenManajemenTestimoni() {
  const sesi = await ambilSesiAdminSaatIni();
  if (!sesi) {
    redirect("/admin/login");
  }

  const daftarTestimoni = await getDb()
    .select({
      id: testimoni.id,
      slug: testimoni.slug,
      nama: testimoni.nama,
      segmen: testimoni.segmen,
      kategori: testimoni.kategori,
      teks: testimoni.teks,
      gambarUrl: testimoni.gambarUrl,
      sudahTerbit: testimoni.sudahTerbit,
      sumber: testimoni.sumber,
    })
    .from(testimoni)
    .orderBy(asc(testimoni.nama));

  return (
    <KerangkaAdmin
      judulHalaman="Manajemen Testimoni"
      deskripsiHalaman="Kelola ulasan dan testimoni pelanggan, segmen, kategori layanan, foto pelanggan, dan status terbit."
    >
      <ManajemenTestimoni
        daftarTestimoniAwal={daftarTestimoni}
        peran={sesi.peran}
      />
    </KerangkaAdmin>
  );
}

export default function HalamanAdminTestimoni() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat manajemen testimoni"
          className={styles["skeleton-halaman"]}
        >
          <div className={styles["skeleton-kartu"]} />
          <div className={styles["skeleton-kartu"]} />
        </div>
      }
    >
      <KontenManajemenTestimoni />
    </Suspense>
  );
}
