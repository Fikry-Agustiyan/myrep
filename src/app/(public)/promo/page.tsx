import type { Metadata } from "next";
import { metadataSeo } from "@/lib/seo";
import Link from "next/link";
import { Suspense } from "react";
import { DaftarPromo } from "@/components/promo/daftar-promo";
import { ambilKontakSalesAktif, ambilPromoTerbit } from "@/lib/katalog/ambil-konten-terbit";
import { ambilTanggalHariIniJakarta } from "@/lib/validasi/promo";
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

async function KontenPromo() {
  const [daftarPromo, kontakSales] = await Promise.all([
    ambilPromoTerbit(),
    ambilKontakSalesAktif(),
  ]);
  const tanggalHariIni = ambilTanggalHariIniJakarta();

  if (daftarPromo.length === 0) {
    return (
      <div className={styles["keadaan-kosong"]}>Belum ada promo yang diterbitkan saat ini.</div>
    );
  }

  return (
    <DaftarPromo
      daftarPromo={daftarPromo}
      nomorWaSales={kontakSales.nomorWa}
      tanggalHariIni={tanggalHariIni}
      tingkatJudul={2}
    />
  );
}

export default function PromoPage() {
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
            MyRepublic Air beserta periode berlakunya. Promo yang sudah berakhir dilipat di bagian
            bawah daftar.
          </p>
        </div>
      </header>

      <div className={styles["wadah-konten"]}>
        <Suspense
          fallback={
            <div className={styles["keadaan-kosong"]} role="status" aria-live="polite">
              Memuat promo MyRepublic...
            </div>
          }
        >
          <KontenPromo />
        </Suspense>
      </div>
    </div>
  );
}
