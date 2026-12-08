import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Building2,
  Gauge,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquareWarning,
  Phone,
} from "lucide-react";
import { FaqAccordion } from "@/components/faq/faq-accordion";
import { HeaderHalamanPublik } from "@/components/formulir/elemen-formulir";
import {
  ambilFaqTerbit,
  ambilKontakSalesAktif,
} from "@/lib/katalog/ambil-konten-terbit";
import { DAFTAR_TOPIK_BANTUAN } from "@/lib/katalog/cakupan-lokasi";
import {
  buatTautanWa,
  formatNomorWaLokal,
} from "@/lib/whatsapp/buat-tautan-wa";
import styles from "./bantuan-page.module.css";

export const metadata: Metadata = {
  title: "Pusat Bantuan & Layanan Pelanggan | MyRepublic Indonesia",
  description:
    "Akses topik bantuan resmi, Call Center 1500-818, email layanan info@myrepublic.co.id, WhatsApp resmi, FAQ, dan pintasan layanan pelanggan MyRepublic Indonesia.",
  openGraph: {
    title: "Pusat Bantuan & Layanan Pelanggan | MyRepublic Indonesia",
    description:
      "Pusat bantuan resmi MyRepublic Indonesia untuk informasi paket, instalasi, gangguan jaringan, speed test, dan kantor cabang.",
    locale: "id_ID",
    type: "website",
  },
};

const PINTASAN_BANTUAN = [
  {
    href: "/pengaduan",
    judul: "Pengaduan 24/7",
    deskripsi:
      "Kirim laporan gangguan koneksi, tagihan, atau jadwal instalasi via WhatsApp resmi.",
    labelTombol: "Buat Pengaduan",
    ikon: "pengaduan",
  },
  {
    href: "/speed-test",
    judul: "Panduan Speed Test",
    deskripsi:
      "Ikuti langkah persiapan uji kecepatan fiber yang akurat via Speedtest.net dan Fast.com.",
    labelTombol: "Buka Panduan",
    ikon: "speed-test",
  },
  {
    href: "/cek-lokasi",
    judul: "Cek Lokasi Jangkauan",
    deskripsi:
      "Periksa ketersediaan jaringan 100% Fiber Optic dan MyRepublic Air di wilayah Anda.",
    labelTombol: "Cek Alamat",
    ikon: "cek-lokasi",
  },
  {
    href: "/cabang",
    judul: "Informasi Cabang",
    deskripsi:
      "Lihat alamat kantor cabang terdaftar serta ringkasan cakupan layanan nasional.",
    labelTombol: "Lihat Cabang",
    ikon: "cabang",
  },
  {
    href: "/faq",
    judul: "Daftar FAQ Lengkap",
    deskripsi:
      "Telusuri seluruh pertanyaan yang sering diajukan seputar layanan MyRepublic.",
    labelTombol: "Lihat Semua FAQ",
    ikon: "faq",
  },
] as const;

function IkonPintasan({ jenis }: { jenis: (typeof PINTASAN_BANTUAN)[number]["ikon"] }) {
  if (jenis === "pengaduan") {
    return <MessageSquareWarning size={20} aria-hidden="true" className={styles["ikon-aksen"]} />;
  }
  if (jenis === "speed-test") {
    return <Gauge size={20} aria-hidden="true" className={styles["ikon-aksen"]} />;
  }
  if (jenis === "cek-lokasi") {
    return <MapPin size={20} aria-hidden="true" className={styles["ikon-aksen"]} />;
  }
  if (jenis === "cabang") {
    return <Building2 size={20} aria-hidden="true" className={styles["ikon-aksen"]} />;
  }
  return <BookOpen size={20} aria-hidden="true" className={styles["ikon-aksen"]} />;
}

export default async function BantuanPage() {
  const [daftarFaq, kontakSales] = await Promise.all([
    ambilFaqTerbit(),
    ambilKontakSalesAktif(),
  ]);

  const nomorWaLokal = formatNomorWaLokal(kontakSales.nomorWa);
  const tautanWaUmum = buatTautanWa(
    kontakSales.nomorWa,
    kontakSales.pesanPembukaUmum
  );

  return (
    <div className={styles["halaman-bantuan"]}>
      <HeaderHalamanPublik
        labelBreadcrumb="Pusat Bantuan"
        judul="Pusat Bantuan MyRepublic Indonesia"
        deskripsi="Temukan saluran komunikasi resmi, 6 topik bantuan pelanggan, pertanyaan populer, serta pintasan layanan mandiri untuk membantu kebutuhan koneksi internet Anda."
        varian="gelap"
      />

      <div className={styles["wadah-atas"]}>
        <section aria-labelledby="judul-kontak-bantuan" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-kontak-bantuan" className={styles["judul-section"]}>
              Saluran Layanan &amp; Kontak Resmi
            </h2>
            <p className={styles["subjudul-section"]}>
              Pilih kanal komunikasi resmi MyRepublic Indonesia sesuai kebutuhan
              pendaftaran maupun bantuan pelanggan Anda.
            </p>
          </div>

          <div className={styles["grid-kontak"]}>
            <article className={styles["kartu-kontak-wa"]}>
              <div className={styles["kepala-kartu"]}>
                <MessageCircle
                  size={20}
                  aria-hidden="true"
                  className={styles["ikon-wa"]}
                />
                <h3 className={styles["judul-kartu-gelap"]}>
                  {kontakSales.namaKontak}
                </h3>
              </div>
              <p className={styles["nilai-kontak-gelap"]}>{nomorWaLokal}</p>
              <p className={styles["teks-kartu-gelap"]}>
                Konsultasi paket, promo, dan layanan pelanggan melalui WhatsApp resmi
                MyRepublic Indonesia.
              </p>
              <div className={styles["blok-aksi"]}>
                <a
                  href={tautanWaUmum}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles["tombol-wa"]}
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  <span>Hubungi via WhatsApp</span>
                </a>
              </div>
            </article>

            <article className={styles["kartu-kontak"]}>
              <div className={styles["kepala-kartu"]}>
                <Phone size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
                <h3 className={styles["judul-kartu"]}>Call Center 24/7</h3>
              </div>
              <p className={styles["nilai-kontak"]}>1500-818</p>
              <p className={styles["teks-kartu"]}>
                Layanan telepon resmi 24 jam untuk dukungan teknis, gangguan
                jaringan, serta pertanyaan akun pelanggan.
              </p>
              <div className={styles["blok-aksi"]}>
                <a href="tel:1500818" className={styles["tombol-outline"]}>
                  <Phone size={16} aria-hidden="true" />
                  <span>Hubungi 1500-818</span>
                </a>
              </div>
            </article>

            <article className={styles["kartu-kontak"]}>
              <div className={styles["kepala-kartu"]}>
                <Mail size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
                <h3 className={styles["judul-kartu"]}>Email Resmi</h3>
              </div>
              <p className={styles["nilai-kontak"]}>info@myrepublic.co.id</p>
              <p className={styles["teks-kartu"]}>
                Kirim pertanyaan tertulis mengenai layanan, penawaran, maupun
                kebutuhan informasi pelanggan MyRepublic.
              </p>
              <div className={styles["blok-aksi"]}>
                <a
                  href="mailto:info@myrepublic.co.id"
                  className={styles["tombol-outline"]}
                >
                  <Mail size={16} aria-hidden="true" />
                  <span>Kirim Email</span>
                </a>
              </div>
            </article>
          </div>
        </section>

        <section aria-labelledby="judul-topik-bantuan" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-topik-bantuan" className={styles["judul-section"]}>
              Topik Bantuan Pelanggan
            </h2>
            <p className={styles["subjudul-section"]}>
              Enam topik layanan resmi yang mencakup kebutuhan berlangganan,
              instalasi, hingga perangkat dan TV kabel.
            </p>
          </div>

          <ul className={styles["grid-topik"]}>
            {DAFTAR_TOPIK_BANTUAN.map((topik) => (
              <li key={topik} className={styles["kartu-topik"]}>
                <BookOpen
                  size={18}
                  aria-hidden="true"
                  className={styles["ikon-aksen"]}
                />
                <span className={styles["nama-topik"]}>{topik}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <FaqAccordion daftarFaq={daftarFaq.slice(0, 6)} tampilkanTautanSemua />

      <div className={styles["wadah-bawah"]}>
        <section aria-labelledby="judul-pintasan-layanan" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-pintasan-layanan" className={styles["judul-section"]}>
              Pintasan Layanan Mandiri
            </h2>
            <p className={styles["subjudul-section"]}>
              Akses cepat ke formulir pengaduan, panduan uji kecepatan, cek jangkauan
              area, kantor cabang, dan halaman FAQ lengkap.
            </p>
          </div>

          <div className={styles["grid-pintasan"]}>
            {PINTASAN_BANTUAN.map((pintasan) => (
              <article key={pintasan.href} className={styles["kartu-pintasan"]}>
                <div className={styles["kepala-kartu"]}>
                  <IkonPintasan jenis={pintasan.ikon} />
                  <h3 className={styles["judul-kartu"]}>{pintasan.judul}</h3>
                </div>
                <p className={styles["teks-kartu"]}>{pintasan.deskripsi}</p>
                <div className={styles["blok-aksi"]}>
                  <Link href={pintasan.href} className={styles["tombol-utama"]}>
                    <span>{pintasan.labelTombol}</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
