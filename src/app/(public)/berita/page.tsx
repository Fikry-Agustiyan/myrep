import type { Metadata } from "next";
import { ExternalLink, Newspaper } from "lucide-react";
import { HeaderHalamanPublik } from "@/components/formulir/elemen-formulir";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import { ambilArtikelTerbit } from "@/lib/katalog/ambil-konten-terbit";
import styles from "./berita-page.module.css";

export const metadata: Metadata = {
  title: "Berita & Artikel Resmi | MyRepublic Indonesia",
  description:
    "Kumpulan berita, siaran pers, panduan cek jaringan, dan informasi layanan internet fiber resmi dari MyRepublic Indonesia.",
  openGraph: {
    title: "Berita & Artikel Resmi | MyRepublic Indonesia",
    description:
      "Baca artikel panduan dan berita resmi terbaru mengenai layanan internet fiber MyRepublic Indonesia.",
    locale: "id_ID",
    type: "website",
  },
};

export default async function BeritaPage() {
  const daftarArtikel = await ambilArtikelTerbit();

  return (
    <div className={styles["halaman-berita"]}>
      <HeaderHalamanPublik
        labelBreadcrumb="Berita"
        judul="Berita & Artikel MyRepublic"
        deskripsi="Siaran pers, penghargaan jaringan, panduan perawatan perangkat rumah, dan informasi terbaru layanan internet fiber MyRepublic Indonesia."
        varian="gelap"
      />

      <div className={styles["wadah-konten"]}>
        <div className={styles["baris-ringkasan"]}>
          <span className={styles["lencana-jumlah"]}>
            <Newspaper size={16} aria-hidden="true" />
            <span>{daftarArtikel.length} Berita & Artikel Resmi</span>
          </span>
        </div>

        {daftarArtikel.length > 0 ? (
          <div className={styles["grid-artikel"]}>
            {daftarArtikel.map((artikel) => (
              <article key={artikel.id} className={styles["kartu-artikel"]}>
                <GambarKonten
                  gambarUrl={artikel.gambarUrl}
                  alt={artikel.judul}
                  judul={artikel.judul}
                  kategori="artikel"
                  labelKategori="Berita"
                  rasio="kartu"
                />

                <h2 className={styles["judul-artikel"]}>
                  <a
                    href={artikel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles["tautan-judul-artikel"]}
                  >
                    {artikel.judul}
                  </a>
                </h2>

                <div className={styles["blok-aksi"]}>
                  <a
                    href={artikel.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles["tombol-baca"]}
                  >
                    <span>Baca Selengkapnya</span>
                    <ExternalLink size={16} aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className={styles["keadaan-kosong"]}>
            Belum ada berita atau artikel yang diterbitkan saat ini.
          </div>
        )}
      </div>
    </div>
  );
}
