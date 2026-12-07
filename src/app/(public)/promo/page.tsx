import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import { LencanaStatusPromo } from "@/components/promo/lencana-status-promo";
import { ambilPromoTerbit } from "@/lib/katalog/ambil-konten-terbit";
import styles from "./promo-page.module.css";

export const metadata: Metadata = {
  title: "Promo & Penawaran Spesial Internet Fiber | MyRepublic Indonesia",
  description:
    "Lihat seluruh promo resmi MyRepublic Indonesia termasuk promo speed booster, harga spesial internet fiber, Add-on Android Entertainment Box, dan MyRepublic Air.",
  openGraph: {
    title: "Promo & Penawaran Spesial Internet Fiber | MyRepublic Indonesia",
    description:
      "Daftar promo aktif dan arsip penawaran resmi layanan internet fiber MyRepublic Indonesia.",
    locale: "id_ID",
    type: "website",
  },
};

export default async function PromoPage() {
  const daftarPromo = await ambilPromoTerbit();

  return (
    <div className={styles["halaman-promo"]}>
      <header className={styles["header-halaman"]}>
        <div className={styles["wadah-header"]}>
          <nav aria-label="Breadcrumb">
            <ol className={styles["breadcrumb-daftar"]}>
              <li>
                <Link href="/" className={styles["tautan-breadcrumb"]}>
                  Beranda
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">Promo</li>
            </ol>
          </nav>
          <h1 className={styles["judul-halaman"]}>
            Promo & Penawaran MyRepublic
          </h1>
          <p className={styles["deskripsi-halaman"]}>
            Temukan program promo internet fiber, upgrade kecepatan, add-on
            perangkat, dan penawaran MyRepublic Air beserta periode berlakunya.
          </p>
        </div>
      </header>

      <div className={styles["wadah-konten"]}>
        {daftarPromo.length > 0 ? (
          <div className={styles["grid-promo"]}>
            {daftarPromo.map((promo) => (
              <article key={promo.id} className={styles["kartu-promo"]}>
                <GambarKonten
                  gambarUrl={promo.gambarUrl}
                  alt={promo.nama}
                  judul={promo.nama}
                  kategori="promo"
                  labelKategori="Promo"
                  rasio="kartu"
                />

                <div className={styles["kepala-kartu"]}>
                  <h2 className={styles["judul-promo"]}>
                    <Link
                      href={`/promo/${promo.slug}`}
                      className={styles["tautan-judul-promo"]}
                    >
                      {promo.nama}
                    </Link>
                  </h2>
                  <LencanaStatusPromo periodeSelesai={promo.periodeSelesai} />
                </div>

                <p className={styles["periode-promo"]}>{promo.periode}</p>

                <p className={styles["deskripsi-promo"]}>{promo.deskripsi}</p>

                {promo.catatanPublik ? (
                  <p className={styles["catatan-publik"]}>
                    {promo.catatanPublik}
                  </p>
                ) : null}

                <div className={styles["blok-aksi"]}>
                  <Link
                    href={`/promo/${promo.slug}`}
                    className={styles["tombol-detail"]}
                  >
                    <span>Lihat Detail Promo</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className={styles["keadaan-kosong"]}>
            Belum ada promo yang diterbitkan saat ini.
          </div>
        )}
      </div>
    </div>
  );
}
