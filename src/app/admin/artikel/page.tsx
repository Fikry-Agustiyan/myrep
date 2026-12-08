import { redirect } from "next/navigation";
import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { artikel } from "@/db/schema";
import { KerangkaAdmin } from "@/components/admin/kerangka-admin";
import { ManajemenArtikel } from "@/components/admin/manajemen-artikel";
import styles from "@/components/admin/manajemen-tabel.module.css";
import { ambilSesiAdminSaatIni } from "@/lib/admin/rbac";
import { getDb } from "@/lib/drizzle";

async function KontenManajemenArtikel() {
  const sesi = await ambilSesiAdminSaatIni();
  if (!sesi) {
    redirect("/admin/login");
  }

  const daftarArtikel = await getDb()
    .select({
      id: artikel.id,
      slug: artikel.slug,
      judul: artikel.judul,
      url: artikel.url,
      gambarUrl: artikel.gambarUrl,
      sudahTerbit: artikel.sudahTerbit,
      sumber: artikel.sumber,
    })
    .from(artikel)
    .orderBy(asc(artikel.judul));

  return (
    <KerangkaAdmin
      judulHalaman="Manajemen Artikel & Berita"
      deskripsiHalaman="Kelola daftar artikel dan siaran pers resmi MyRepublic, validasi domain tautan, media gambar, dan status terbit."
    >
      <ManajemenArtikel daftarArtikelAwal={daftarArtikel} peran={sesi.peran} />
    </KerangkaAdmin>
  );
}

export default function HalamanAdminArtikel() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat manajemen artikel dan berita"
          className={styles["skeleton-halaman"]}
        >
          <div className={styles["skeleton-kartu"]} />
          <div className={styles["skeleton-kartu"]} />
        </div>
      }
    >
      <KontenManajemenArtikel />
    </Suspense>
  );
}
