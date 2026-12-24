import type { Metadata } from "next";
import { metadataSeo } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight, Calculator, MapPin, MessageCircle, Router, Wifi } from "lucide-react";
import { DaftarPaketDenganPpn } from "@/components/paket/daftar-paket-dengan-ppn";
import { ambilKontakSalesAktif, ambilPaketTerbit } from "@/lib/katalog/ambil-konten-terbit";
import { formatRupiah } from "@/lib/validasi/harga-dan-ppn";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import styles from "./air-page.module.css";
import { CtaWa } from "@/components/whatsapp/cta-wa";

export const metadata: Metadata = {
  ...metadataSeo("/air"),
  title: "MyRepublic Air — Internet 100 Mbps Tanpa Kabel Fiber | MyRepublic Indonesia",
  description:
    "Paket MyRepublic Air100 Hemat, Air100 Keluarga, dan Air100 Prima dengan kecepatan 100 Mbps per 30 hari untuk wilayah Sumatra, Kalimantan, Sulawesi, Bali, dan Nusa Tenggara.",
  openGraph: {
    title: "MyRepublic Air — Internet 100 Mbps Tanpa Kabel Fiber | MyRepublic Indonesia",
    description:
      "Layanan internet Wi-Fi 6 True 5G Fiber Quality dengan pilihan +27, +44, hingga +63 TV channel dan tarif per 30 hari.",
    locale: "id_ID",
    type: "website",
  },
};

export default async function AirPage() {
  const [daftarPaketAir, kontakSales] = await Promise.all([
    ambilPaketTerbit("myrepublic_air"),
    ambilKontakSalesAktif(),
  ]);

  const hargaModemTeks = formatRupiah(850000);
  const tautanWaAir = buatTautanWa(
    kontakSales.nomorWa,
    "Halo Sales MyRepublic, saya ingin menanyakan ketersediaan dan pemesanan paket MyRepublic Air."
  );

  return (
    <div className={styles["halaman-air"]}>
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
              <li aria-current="page">MyRepublic Air</li>
            </ol>
          </nav>

          <span className={styles["lencana-hero"]}>
            <Wifi size={15} aria-hidden="true" />
            <span>Wi-Fi 6 Ultra Speed · True 5G Fiber Quality</span>
          </span>

          <h1 className={styles["judul-halaman"]}>
            MyRepublic Air — Internet 100 Mbps per 30 Hari
          </h1>
          <p className={styles["deskripsi-halaman"]}>
            Solusi internet rumah berkecepatan 100 Mbps dengan Truly Unlimited, ideal hingga 5
            perangkat, lengkap dengan MyRepAir Apps dan pilihan bundling channel TV.
          </p>

          <div className={styles["baris-cta-hero"]}>
            <CtaWa
              href={tautanWaAir}
              target="_blank"
              rel="noopener noreferrer"
              className={styles["tombol-hero-primary"]}
            >
              <span>Tanyakan ketersediaan via WhatsApp</span>
            </CtaWa>
            <Link
              href="/paket?kategori=myrepublic_air#estimator"
              className={styles["tombol-hero-sekunder"]}
            >
              <Calculator size={16} aria-hidden="true" />
              <span>Simulasi Estimator Air</span>
            </Link>
          </div>
        </div>
      </header>

      <div className={styles["wadah-konten"]}>
        <section aria-labelledby="judul-paket-air" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-paket-air" className={styles["judul-section"]}>
              Pilihan Paket MyRepublic Air
            </h2>
            <p className={styles["subjudul-section"]}>
              Seluruh paket Air menawarkan kecepatan 100 Mbps dengan masa aktif per 30 hari serta
              variasi channel TV sesuai kebutuhan keluarga.
            </p>
          </div>

          <DaftarPaketDenganPpn daftarPaket={daftarPaketAir} nomorWaSales={kontakSales.nomorWa} />
        </section>

        <div className={styles["grid-info"]}>
          <section aria-labelledby="judul-wilayah-air" className={styles["kartu-info"]}>
            <div className={styles["kepala-info"]}>
              <MapPin size={20} aria-hidden="true" className={styles["ikon-info"]} />
              <h2 id="judul-wilayah-air" className={styles["judul-kartu"]}>
                Wilayah Jangkauan MyRepublic Air
              </h2>
            </div>

            <p className={styles["teks-info"]}>
              Layanan MyRepublic Air tersedia untuk menjangkau area di luar jaringan kabel fiber
              pada wilayah operasional berikut:
            </p>

            <p className={styles["sorotan-wilayah"]}>
              Sumatra, Kalimantan, Sulawesi, Bali, dan Nusa Tenggara
            </p>

            <div className={styles["baris-aksi-kartu"]}>
              <CtaWa
                href={tautanWaAir}
                target="_blank"
                rel="noopener noreferrer"
                className={styles["tombol-primary"]}
              >
                <span>Tanyakan ketersediaan via WhatsApp</span>
                <ArrowRight size={16} aria-hidden="true" />
              </CtaWa>
            </div>
          </section>

          <section aria-labelledby="judul-detail-air" className={styles["kartu-info"]}>
            <div className={styles["kepala-info"]}>
              <Router size={20} aria-hidden="true" className={styles["ikon-info"]} />
              <h2 id="judul-detail-air" className={styles["judul-kartu"]}>
                Detail Paket & Perangkat Modem Air
              </h2>
            </div>

            <p className={styles["teks-info"]}>
              Harga besar pada kartu paket adalah total per 30 hari termasuk PPN 11%, dengan rincian
              harga dasar + PPN di tiap kartu. Perangkat modem dapat dibeli dengan harga resmi{" "}
              <strong>{hargaModemTeks}</strong>.
            </p>

            <dl className={styles["daftar-detail"]}>
              <div className={styles["baris-detail"]}>
                <dt>Harga Beli Modem</dt>
                <dd>{hargaModemTeks}</dd>
              </div>
              <div className={styles["baris-detail"]}>
                <dt>Kecepatan Paket</dt>
                <dd>100 Mbps</dd>
              </div>
              <div className={styles["baris-detail"]}>
                <dt>Periode Tagihan</dt>
                <dd>/30 hari (total termasuk PPN 11%)</dd>
              </div>
              <div className={styles["baris-detail"]}>
                <dt>Kapasitas Ideal</dt>
                <dd>Hingga 5 perangkat</dd>
              </div>
            </dl>

            <div className={styles["baris-aksi-kartu"]}>
              <Link
                href="/paket?kategori=myrepublic_air#estimator"
                className={styles["tombol-primary"]}
              >
                <Calculator size={16} aria-hidden="true" />
                <span>Hitung di Estimator</span>
              </Link>
              <CtaWa
                href={tautanWaAir}
                target="_blank"
                rel="noopener noreferrer"
                className={styles["tombol-outline"]}
              >
                <MessageCircle size={16} aria-hidden="true" />
                <span>Tanya Sales</span>
              </CtaWa>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
