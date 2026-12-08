import type { Metadata } from "next";
import { Suspense } from "react";
import { CekLokasiInteraktif } from "@/components/cek-lokasi/cek-lokasi-interaktif";
import { HeaderHalamanPublik } from "@/components/formulir/elemen-formulir";
import {
  ambilKecamatanTerbit,
  ambilKontakSalesAktif,
  ambilKotaTerbit,
  ambilPaketTerbit,
  ambilProvinsiSemua,
  ambilStatistikArea,
} from "@/lib/katalog/ambil-konten-terbit";
import type {
  KecamatanPublik,
  KontakSalesPublik,
  KotaPublik,
  PaketPublik,
  ProvinsiPublik,
  StatistikAreaPublik,
} from "@/lib/katalog/cakupan-lokasi";
import styles from "./cek-lokasi-page.module.css";

export const metadata: Metadata = {
  title: "Cek Jangkauan Lokasi Internet Fiber & Air | MyRepublic Indonesia",
  description:
    "Periksa cakupan jaringan 100% Fiber Optic dan MyRepublic Air di 64 kota dan 98 kabupaten seluruh 34 provinsi Indonesia.",
  openGraph: {
    title: "Cek Jangkauan Lokasi Internet Fiber & Air | MyRepublic Indonesia",
    description:
      "Cek ketersediaan layanan internet MyRepublic di kota, kabupaten, atau kecamatan Anda.",
    locale: "id_ID",
    type: "website",
  },
};

type SearchParamsCekLokasi = Promise<{
  q?: string;
  provinsi?: string;
  kota?: string;
}>;

async function KontenCekLokasi({
  searchParams,
  daftarProvinsi,
  daftarKota,
  daftarKecamatan,
  daftarPaket,
  statistikArea,
  kontakSales,
}: {
  searchParams: SearchParamsCekLokasi;
  daftarProvinsi: ProvinsiPublik[];
  daftarKota: KotaPublik[];
  daftarKecamatan: KecamatanPublik[];
  daftarPaket: PaketPublik[];
  statistikArea: StatistikAreaPublik;
  kontakSales: KontakSalesPublik;
}) {
  const params = await searchParams;
  const kunci = [params.q ?? "", params.provinsi ?? "", params.kota ?? ""].join("|");

  return (
    <CekLokasiInteraktif
      key={kunci}
      daftarProvinsi={daftarProvinsi}
      daftarKota={daftarKota}
      daftarKecamatan={daftarKecamatan}
      daftarPaket={daftarPaket}
      statistikArea={statistikArea}
      kontakSales={kontakSales}
      qAwal={params.q}
      provinsiAwal={params.provinsi}
      kotaAwal={params.kota}
    />
  );
}

export default async function CekLokasiPage({
  searchParams,
}: {
  searchParams: SearchParamsCekLokasi;
}) {
  const [
    daftarProvinsi,
    daftarKota,
    daftarKecamatan,
    daftarPaket,
    statistikArea,
    kontakSales,
  ] = await Promise.all([
    ambilProvinsiSemua(),
    ambilKotaTerbit(),
    ambilKecamatanTerbit(),
    ambilPaketTerbit(),
    ambilStatistikArea(),
    ambilKontakSalesAktif(),
  ]);

  return (
    <div className={styles["halaman-cek-lokasi"]}>
      <HeaderHalamanPublik
        labelBreadcrumb="Cek Lokasi"
        judul="Cek Jangkauan Lokasi MyRepublic"
        deskripsi="Pastikan ketersediaan jaringan 100% Fiber Optic atau layanan fixed wireless MyRepublic Air di alamat Anda sebelum berlangganan."
        varian="gelap"
      />

      <Suspense
        fallback={
          <div className={styles["skeleton-konten"]} role="status" aria-live="polite">
            Memuat data jangkauan wilayah MyRepublic...
          </div>
        }
      >
        <KontenCekLokasi
          searchParams={searchParams}
          daftarProvinsi={daftarProvinsi}
          daftarKota={daftarKota}
          daftarKecamatan={daftarKecamatan}
          daftarPaket={daftarPaket}
          statistikArea={statistikArea}
          kontakSales={kontakSales}
        />
      </Suspense>
    </div>
  );
}
