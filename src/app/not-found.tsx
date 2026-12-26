import type { Metadata } from "next";
import { FooterPublik } from "@/components/footer-publik/footer-publik";
import { HeaderPublik } from "@/components/header-publik/header-publik";
import { ambilKontakSalesAktif } from "@/lib/katalog/ambil-konten-terbit";
import { KontenTidakDitemukan } from "@/components/tidak-ditemukan/konten-tidak-ditemukan";

export const metadata: Metadata = {
  title: "Halaman Tidak Ditemukan | MyRepublic Indonesia",
};

export default async function HalamanTidakDitemukan() {
  const kontakSales = await ambilKontakSalesAktif();
  return (
    <>
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-md focus:bg-rds-primary-200 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-base-white"
      >
        Lewati ke konten utama
      </a>
      <HeaderPublik
        nomorWaSales={kontakSales.nomorWa}
        namaKontak={kontakSales.namaKontak}
        pesanPembukaUmum={kontakSales.pesanPembukaUmum}
      />
      <main id="konten-utama" className="flex flex-1">
        <KontenTidakDitemukan />
      </main>
      <FooterPublik
        nomorWaSales={kontakSales.nomorWa}
        namaKontak={kontakSales.namaKontak}
        pesanPembukaUmum={kontakSales.pesanPembukaUmum}
      />
    </>
  );
}
