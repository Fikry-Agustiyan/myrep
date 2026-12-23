import type { Metadata } from "next";
import { metadataSeo } from "@/lib/seo";
import Link from "next/link";
import { Suspense } from "react";
import { KatalogPaketInteraktif } from "@/components/paket/katalog-paket-interaktif";
import { RailOtt } from "@/components/rail/rail-ott";
import {
  ambilAddonOttTerbit,
  ambilChannelOttTerbit,
  ambilAddonPerangkatTerbit,
  ambilKontakSalesAktif,
  ambilPaketTerbit,
} from "@/lib/katalog/ambil-konten-terbit";
import styles from "./paket-page.module.css";

export const metadata: Metadata = {
  ...metadataSeo("/paket"),
  title: "Katalog Paket Internet Fiber, Streaming, TV & Bisnis | MyRepublic Indonesia",
  description:
    "Lihat paket internet fiber MyRepublic 1:1 simetris, MyGamer, Internet + Streaming, Internet + TV, MyRepublic Air, dan Business beserta estimator tagihan PPN 11%.",
  openGraph: {
    title: "Katalog Paket Internet Fiber, Streaming, TV & Bisnis | MyRepublic Indonesia",
    description:
      "Temukan paket internet fiber terbaik untuk rumah, gamer, maupun bisnis dengan rekomendasi cepat dan estimator PPN 11%.",
    locale: "id_ID",
    type: "website",
  },
};

type SearchParamsPaket = Promise<{
  kategori?: string;
  subtab?: string;
  subTab?: string;
  sort?: string;
  q?: string;
  paket?: string;
  segmen?: string;
  kecepatan?: string;
}>;

async function KontenKatalogPaket({ searchParams }: { searchParams: SearchParamsPaket }) {
  const [params, daftarPaket, daftarAddonPerangkat, daftarAddonOtt, daftarOtt, kontakSales] =
    await Promise.all([
      searchParams,
      ambilPaketTerbit(),
      ambilAddonPerangkatTerbit(),
      ambilAddonOttTerbit(),
      ambilChannelOttTerbit(),
      ambilKontakSalesAktif(),
    ]);

  const kategoriParam = params.kategori ?? "";
  const subTabParam = params.subtab ?? params.subTab ?? "";
  const sortParam = params.sort ?? "";
  const qParam = params.q ?? "";
  const paketParam = params.paket ?? "";
  const segmenParam = params.segmen ?? "";
  const kecepatanParam = params.kecepatan ?? "";
  const kunciKatalog = [
    kategoriParam,
    subTabParam,
    sortParam,
    qParam,
    paketParam,
    segmenParam,
    kecepatanParam,
  ].join("|");

  return (
    <>
      <KatalogPaketInteraktif
        key={kunciKatalog}
        daftarPaket={daftarPaket}
        daftarAddonPerangkat={daftarAddonPerangkat}
        daftarAddonOtt={daftarAddonOtt}
        nomorWaSales={kontakSales.nomorWa}
        kategoriAwal={params.kategori}
        subTabAwal={params.subtab ?? params.subTab}
        sortAwal={params.sort}
        qAwal={params.q}
        paketEstimatorAwal={params.paket}
        segmenAwal={params.segmen}
        kecepatanAwal={params.kecepatan}
      />
      <RailOtt daftarOtt={daftarOtt} />
    </>
  );
}

export default function PaketPage({ searchParams }: { searchParams: SearchParamsPaket }) {
  return (
    <div className={styles["halaman-paket"]}>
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
              <li aria-current="page">Paket</li>
            </ol>
          </nav>
          <h1 className={styles["judul-halaman"]}>Katalog Paket Internet MyRepublic</h1>
          <p className={styles["deskripsi-halaman"]}>
            Pilih paket internet fiber simetris dan unlimited, lalu hitung simulasi tagihan termasuk
            add-on dan PPN 11%.
          </p>
          <p>
            Harga dan promo terakhir diverifikasi{" "}
            <time dateTime="2026-12-23">23 Desember 2026</time>.
          </p>
        </div>
      </header>

      <Suspense
        fallback={
          <div className={styles["skeleton-katalog"]} role="status" aria-live="polite">
            Memuat katalog paket MyRepublic...
          </div>
        }
      >
        <KontenKatalogPaket searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
