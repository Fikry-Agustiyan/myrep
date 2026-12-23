import type { Metadata } from "next";
import { metadataSeo } from "@/lib/seo";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Mail,
  MessageCircle,
  MessageSquareWarning,
  Percent,
  Phone,
  Wifi,
} from "lucide-react";
import { FaqAccordion } from "@/components/faq/faq-accordion";
import { GambarResmi } from "@/components/gambar-resmi/gambar-resmi";
import { HeaderHalamanPublik } from "@/components/formulir/elemen-formulir";
import { ambilFaqTerbit, ambilKontakSalesAktif } from "@/lib/katalog/ambil-konten-terbit";
import { DAFTAR_TOPIK_BANTUAN } from "@/lib/katalog/tipe-katalog";
import { buatTautanWa, formatNomorWaLokal } from "@/lib/whatsapp/buat-tautan-wa";
import styles from "./bantuan-page.module.css";
import { CtaWa } from "@/components/whatsapp/cta-wa";

export const metadata: Metadata = {
  ...metadataSeo("/bantuan"),
  title: "Pusat Bantuan & Layanan Pelanggan | MyRepublic Indonesia",
  description:
    "Akses topik bantuan resmi, Call Center 1500-818, email layanan info@myrepublic.co.id, WhatsApp resmi, FAQ, dan pintasan layanan pelanggan MyRepublic Indonesia.",
  openGraph: {
    title: "Pusat Bantuan & Layanan Pelanggan | MyRepublic Indonesia",
    description:
      "Pusat bantuan resmi MyRepublic Indonesia untuk informasi paket, instalasi, gangguan jaringan dan layanan pelanggan.",
    locale: "id_ID",
    type: "website",
  },
};

const PINTASAN_BANTUAN = [
  {
    judul: "Pengaduan 24/7",
    deskripsi: "Sampaikan gangguan koneksi, tagihan, atau jadwal instalasi via WhatsApp resmi.",
    labelTombol: "Hubungi via WhatsApp",
    ikon: "pengaduan",
    pesanWa: "Halo MyRepublic, saya ingin menyampaikan pengaduan layanan.",
  },
  {
    judul: "Paket Internet",
    deskripsi: "Lihat seluruh paket rumah, streaming, TV, gamer, dan Business.",
    labelTombol: "Lihat Paket",
    ikon: "paket",
    href: "/paket",
  },
  {
    judul: "Promo",
    deskripsi: "Lihat promo yang sedang berjalan beserta syarat dan periodenya.",
    labelTombol: "Lihat Promo",
    ikon: "promo",
    href: "/promo",
  },
  {
    judul: "Daftar FAQ Lengkap",
    deskripsi: "Telusuri seluruh pertanyaan yang sering diajukan seputar layanan MyRepublic.",
    labelTombol: "Lihat Semua FAQ",
    ikon: "faq",
    href: "/faq",
  },
] as const;

function IkonPintasan({ jenis }: { jenis: (typeof PINTASAN_BANTUAN)[number]["ikon"] }) {
  if (jenis === "pengaduan") {
    return <MessageSquareWarning size={20} aria-hidden="true" className={styles["ikon-aksen"]} />;
  }
  if (jenis === "paket") {
    return <Wifi size={20} aria-hidden="true" className={styles["ikon-aksen"]} />;
  }
  if (jenis === "promo") {
    return <Percent size={20} aria-hidden="true" className={styles["ikon-aksen"]} />;
  }
  return <BookOpen size={20} aria-hidden="true" className={styles["ikon-aksen"]} />;
}

export default async function BantuanPage() {
  const [daftarFaq, kontakSales] = await Promise.all([ambilFaqTerbit(), ambilKontakSalesAktif()]);

  const nomorWaLokal = formatNomorWaLokal(kontakSales.nomorWa);
  const tautanWaUmum = buatTautanWa(kontakSales.nomorWa, kontakSales.pesanPembukaUmum);

  return (
    <div className={styles["halaman-bantuan"]}>
      <HeaderHalamanPublik
        labelBreadcrumb="Pusat Bantuan"
        judul="Pusat Bantuan MyRepublic Indonesia"
        deskripsi="Temukan saluran komunikasi resmi, 6 topik bantuan pelanggan, pertanyaan populer, serta pintasan layanan mandiri untuk membantu kebutuhan koneksi internet Anda."
        varian="gelap"
      />

      <div className={styles["wadah-atas"]}>
        <section aria-label="Aplikasi MyRepublic" className={styles["blok-aplikasi"]}>
          <GambarResmi
            src="/images/bantuan/maira.webp"
            alt="Maira, asisten virtual MyRepublic"
            width={140}
            height={140}
            className={styles["gambar-maira"]}
          />
          <div>
            <h2 className={styles["judul-section"]}>Aplikasi MyRepublic</h2>
            <p className={styles["subjudul-section"]}>
              Kelola layanan dan dapatkan bantuan melalui aplikasi resmi MyRepublic.
            </p>
            <div className={styles["daftar-badge"]}>
              <GambarResmi
                src="/images/badge/app-store.webp"
                alt="Unduh aplikasi MyRepublic di App Store"
                width={160}
                height={48}
                className={styles["badge-toko"]}
              />
              <GambarResmi
                src="/images/badge/play-store.webp"
                alt="Unduh aplikasi MyRepublic di Google Play Store"
                width={160}
                height={48}
                className={styles["badge-toko"]}
              />
            </div>
          </div>
        </section>
        <section aria-labelledby="judul-kontak-bantuan" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-kontak-bantuan" className={styles["judul-section"]}>
              Saluran Layanan &amp; Kontak Resmi
            </h2>
            <p className={styles["subjudul-section"]}>
              Pilih kanal komunikasi resmi MyRepublic Indonesia sesuai kebutuhan pendaftaran maupun
              bantuan pelanggan Anda.
            </p>
          </div>

          <div className={styles["grid-kontak"]}>
            <article className={styles["kartu-kontak-wa"]}>
              <div className={styles["kepala-kartu"]}>
                <MessageCircle size={20} aria-hidden="true" className={styles["ikon-wa"]} />
                <h3 className={styles["judul-kartu-gelap"]}>{kontakSales.namaKontak}</h3>
              </div>
              <p className={styles["nilai-kontak-gelap"]}>{nomorWaLokal}</p>
              <p className={styles["teks-kartu-gelap"]}>
                Konsultasi paket, promo, dan layanan pelanggan melalui WhatsApp resmi MyRepublic
                Indonesia.
              </p>
              <div className={styles["blok-aksi"]}>
                <CtaWa
                  href={tautanWaUmum}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles["tombol-wa"]}
                >
                  <MessageCircle size={16} aria-hidden="true" />
                  <span>Hubungi via WhatsApp</span>
                </CtaWa>
              </div>
            </article>

            <article className={styles["kartu-kontak"]}>
              <div className={styles["kepala-kartu"]}>
                <Phone size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
                <h3 className={styles["judul-kartu"]}>Call Center 24/7</h3>
              </div>
              <p className={styles["nilai-kontak"]}>1500-818</p>
              <p className={styles["teks-kartu"]}>
                Layanan telepon resmi 24 jam untuk dukungan teknis, gangguan jaringan, serta
                pertanyaan akun pelanggan.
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
                Kirim pertanyaan tertulis mengenai layanan, penawaran, maupun kebutuhan informasi
                pelanggan MyRepublic.
              </p>
              <div className={styles["blok-aksi"]}>
                <a href="mailto:info@myrepublic.co.id" className={styles["tombol-outline"]}>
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
              Enam topik layanan resmi yang mencakup kebutuhan berlangganan, instalasi, hingga
              perangkat dan TV kabel.
            </p>
          </div>

          <ul className={styles["grid-topik"]}>
            {DAFTAR_TOPIK_BANTUAN.map((topik) => (
              <li key={topik} className={styles["kartu-topik"]}>
                <BookOpen size={18} aria-hidden="true" className={styles["ikon-aksen"]} />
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
              Akses cepat ke WhatsApp pengaduan, paket, promo, dan halaman FAQ lengkap.
            </p>
          </div>

          <div className={styles["grid-pintasan"]}>
            {PINTASAN_BANTUAN.map((pintasan) => (
              <article key={pintasan.judul} className={styles["kartu-pintasan"]}>
                <div className={styles["kepala-kartu"]}>
                  <IkonPintasan jenis={pintasan.ikon} />
                  <h3 className={styles["judul-kartu"]}>{pintasan.judul}</h3>
                </div>
                <p className={styles["teks-kartu"]}>{pintasan.deskripsi}</p>
                <div className={styles["blok-aksi"]}>
                  {"pesanWa" in pintasan ? (
                    <CtaWa
                      href={buatTautanWa(kontakSales.nomorWa, pintasan.pesanWa)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles["tombol-utama"]}
                    >
                      <span>{pintasan.labelTombol}</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </CtaWa>
                  ) : (
                    <Link href={pintasan.href} className={styles["tombol-utama"]}>
                      <span>{pintasan.labelTombol}</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
