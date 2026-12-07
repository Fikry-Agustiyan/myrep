import type { Metadata } from "next";
import Link from "next/link";
import { Building2, ExternalLink, Info, MessageCircle } from "lucide-react";
import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import {
  ambilKontakSalesAktif,
  ambilPaketTerbit,
} from "@/lib/katalog/ambil-konten-terbit";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import styles from "./bisnis-page.module.css";

export const metadata: Metadata = {
  title: "MyRepublic Business — Solusi Internet Bisnis & Moratelindo | MyRepublic Indonesia",
  description:
    "Informasi layanan internet bisnis MyRepublic yang terintegrasi bersama Moratelindo beserta estimasi paket Business 20 hingga BusinessPro 500 dan kontak Sales Business.",
  openGraph: {
    title: "MyRepublic Business — Solusi Internet Bisnis & Moratelindo | MyRepublic Indonesia",
    description:
      "Daftar estimasi paket Business MyRepublic dengan CS prioritas 24 jam, Dynamic Private IP, dan konfirmasi penawaran resmi via Sales Business.",
    locale: "id_ID",
    type: "website",
  },
};

export default async function BisnisPage() {
  const [daftarPaketBisnis, kontakSales] = await Promise.all([
    ambilPaketTerbit("business"),
    ambilKontakSalesAktif(),
  ]);

  const tautanWaBisnis = buatTautanWa(
    kontakSales.nomorWa,
    "Halo Sales Business MyRepublic, saya ingin mengonfirmasi penawaran resmi paket Business dan integrasi layanan Moratelindo."
  );

  return (
    <div className={styles["halaman-bisnis"]}>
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
              <li aria-current="page">Bisnis</li>
            </ol>
          </nav>

          <span className={styles["lencana-hero"]}>
            <Building2 size={15} aria-hidden="true" />
            <span>MyRepublic Business · Terintegrasi dengan Moratelindo</span>
          </span>

          <h1 className={styles["judul-halaman"]}>
            Solusi Internet MyRepublic Business
          </h1>
          <p className={styles["deskripsi-halaman"]}>
            Konektivitas untuk usaha dan korporasi yang kini terintegrasi
            bersama Moratelindo dengan dukungan CS prioritas 24 jam dan Dynamic
            Private IP.
          </p>

          <div className={styles["baris-cta-hero"]}>
            <a
              href={tautanWaBisnis}
              target="_blank"
              rel="noopener noreferrer"
              className={styles["tombol-hero-primary"]}
            >
              <MessageCircle size={16} aria-hidden="true" />
              <span>Hubungi Sales Business</span>
            </a>
            <a
              href="https://forbusiness.myrepublic.co.id/"
              target="_blank"
              rel="noopener noreferrer"
              className={styles["tombol-hero-sekunder"]}
            >
              <span>Portal Resmi MyRepublic Business</span>
              <ExternalLink size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      <div className={styles["wadah-konten"]}>
        <section
          aria-labelledby="judul-transparansi-bisnis"
          className={styles["panel-transparansi"]}
        >
          <div className={styles["kepala-transparansi"]}>
            <Info size={20} aria-hidden="true" />
            <h2
              id="judul-transparansi-bisnis"
              className={styles["judul-transparansi"]}
            >
              Transparansi Sumber Data & Integrasi Moratelindo
            </h2>
          </div>

          <p className={styles["teks-transparansi"]}>
            MyRepublic for Business saat ini telah terintegrasi bersama
            Moratelindo untuk menghadirkan layanan korporasi yang lebih luas.
            Karena halaman bisnis resmi tidak mencantumkan tabel harga publik,
            daftar {daftarPaketBisnis.length} paket Business di bawah berasal
            dari referensi sumber sekunder sebagai estimasi awal termasuk PPN.
          </p>
          <p className={styles["teks-transparansi"]}>
            Mohon lakukan konfirmasi dan verifikasi penawaran resmi, biaya
            instalasi, serta ketersediaan area langsung melalui Sales Business
            MyRepublic sebelum melakukan pemesanan.
          </p>
        </section>

        <section
          aria-labelledby="judul-katalog-bisnis"
          className={styles["section-blok"]}
        >
          <div className={styles["kepala-section"]}>
            <h2 id="judul-katalog-bisnis" className={styles["judul-section"]}>
              Estimasi Paket Business ({daftarPaketBisnis.length} Paket)
            </h2>
            <p className={styles["subjudul-section"]}>
              Seluruh tarif pada kartu berikut merupakan estimasi termasuk PPN.
              Klik Hubungi Sales pada masing-masing paket untuk penawaran resmi.
            </p>
          </div>

          <div className={styles["grid-bisnis"]}>
            {daftarPaketBisnis.map((paket) => (
              <KartuPaket
                key={paket.id}
                paket={paket}
                nomorWaSales={kontakSales.nomorWa}
                modePpn="termasuk"
                tampilkanSublabelKategori
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
