import type { Metadata } from "next";
import { HeaderHalamanPublik } from "@/components/formulir/elemen-formulir";
import { FormPengaduan } from "@/components/formulir/form-pengaduan";
import { ambilKontakSalesAktif } from "@/lib/katalog/ambil-konten-terbit";
import styles from "./pengaduan-page.module.css";

export const metadata: Metadata = {
  title: "Layanan Pengaduan Pelanggan 24/7 | MyRepublic Indonesia",
  description:
    "Sampaikan keluhan gangguan internet, tagihan, instalasi, atau layanan TV/OTT MyRepublic via WhatsApp resmi maupun Call Center 1500-818.",
  openGraph: {
    title: "Layanan Pengaduan Pelanggan 24/7 | MyRepublic Indonesia",
    description:
      "Layanan pengaduan pelanggan 24/7 MyRepublic Indonesia via WhatsApp resmi dan Call Center 1500-818.",
    locale: "id_ID",
    type: "website",
  },
};

export default async function PengaduanPage() {
  const kontakSales = await ambilKontakSalesAktif();

  return (
    <div className={styles["halaman-pengaduan"]}>
      <HeaderHalamanPublik
        labelBreadcrumb="Pengaduan 24/7"
        judul="Layanan Pengaduan Pelanggan 24/7"
        deskripsi="Laporkan kendala layanan internet, tagihan, atau jadwal instalasi secara cepat melalui WhatsApp resmi MyRepublic atau hubungi Call Center 1500-818."
        varian="gelap"
      />

      <FormPengaduan kontakSales={kontakSales} />
    </div>
  );
}
