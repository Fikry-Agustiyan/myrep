import type { Metadata } from "next";
import { metadataSeo } from "@/lib/seo";
import Link from "next/link";
import { KartuPromo } from "@/components/kartu-promo/kartu-promo";
import { ambilPromoTerbit } from "@/lib/katalog/ambil-konten-terbit";
import styles from "./promo-page.module.css";

export const metadata: Metadata = {
  ...metadataSeo("/promo"),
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
          <h1 className={styles["judul-halaman"]}>Promo & Penawaran MyRepublic</h1>
          <p className={styles["deskripsi-halaman"]}>
            Temukan program promo internet fiber, upgrade kecepatan, add-on perangkat, dan penawaran
            MyRepublic Air beserta periode berlakunya.
          </p>
        </div>
      </header>

      <div className={styles["wadah-konten"]}>
        {daftarPromo.length > 0 ? (
          <div className={styles["grid-promo"]}>
            {daftarPromo.map((promo) => (
              <KartuPromo key={promo.id} promo={promo} tingkatJudul={2} />
            ))}
          </div>
        ) : (
          <div className={styles["keadaan-kosong"]}>Belum ada promo yang diterbitkan saat ini.</div>
        )}
      </div>
    </div>
  );
}
