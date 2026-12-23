import type { Metadata } from "next";
import { metadataSeo } from "@/lib/seo";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Calendar,
  Globe,
  Headphones,
  Home,
  Mail,
  Phone,
  Users,
  Wifi,
} from "lucide-react";
import { HeaderHalamanPublik } from "@/components/formulir/elemen-formulir";
import { StripPenghargaan } from "@/components/penghargaan/strip-penghargaan";
import { ambilKontakSalesAktif } from "@/lib/katalog/ambil-konten-terbit";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import styles from "./tentang-kami.module.css";
import { CtaWa } from "@/components/whatsapp/cta-wa";

export const metadata: Metadata = {
  ...metadataSeo("/tentang-kami"),
  title: "Tentang Kami — PT Eka Mas Republik | MyRepublic Indonesia",
  description:
    "Profil resmi MyRepublic Indonesia di bawah naungan PT Eka Mas Republik sejak 2015 dengan misi Internet untuk Semua Orang di 162 kota/kabupaten.",
  openGraph: {
    title: "Tentang Kami — PT Eka Mas Republik | MyRepublic Indonesia",
    description:
      "Beroperasi sejak 2015 melayani 2.000.000+ pelanggan dengan jaringan fiber dan layanan internet di 162 kota/kabupaten Indonesia.",
    locale: "id_ID",
    type: "website",
  },
};

export default async function TentangKamiPage() {
  const kontakSales = await ambilKontakSalesAktif();
  const tautanWa = buatTautanWa(
    kontakSales.nomorWa,
    "Halo Sales MyRepublic, saya ingin menanyakan ketersediaan layanan MyRepublic."
  );
  const namaPerusahaan = "PT Eka Mas Republik";
  const beroperasiSejak = 2015;
  const pelanggan = "2.000.000+ pelanggan";
  const rumahTersambung = "1.6 juta rumah tersambung";
  const penggunaInternet = "lebih dari 2.3 juta pengguna internet";
  const misi = "Internet untuk Semua Orang";

  return (
    <div className={styles["halaman-tentang"]}>
      <HeaderHalamanPublik
        labelBreadcrumb="Tentang Kami"
        judul="Tentang MyRepublic Indonesia"
        deskripsi={`Mengenal ${namaPerusahaan} sebagai penyelenggara layanan internet fiber dan TV berlangganan yang beroperasi sejak ${beroperasiSejak} dengan misi ${misi}.`}
        varian="gelap"
      />

      <div className={styles["wadah-konten"]}>
        <section aria-labelledby="judul-profil-perusahaan" className={styles["kartu-misi"]}>
          <div className={styles["kepala-misi"]}>
            <span className={styles["lencana-misi"]}>
              <Building2 size={15} aria-hidden="true" />
              <span>{namaPerusahaan}</span>
            </span>
            <h2 id="judul-profil-perusahaan" className={styles["judul-misi"]}>
              Misi Kami: {misi}
            </h2>
          </div>
          <p className={styles["teks-misi"]}>
            {namaPerusahaan} menghadirkan layanan MyRepublic Indonesia sejak {beroperasiSejak} untuk
            menyediakan koneksi internet fiber berkecepatan tinggi yang simetris 1:1 dan tanpa batas
            kuota (unlimited tanpa FUP) bagi keluarga, gamer, dan pelaku usaha di Indonesia.
          </p>
        </section>

        <section aria-labelledby="judul-skala-layanan" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-skala-layanan" className={styles["judul-section"]}>
              Pencapaian &amp; Skala Layanan
            </h2>
            <p className={styles["subjudul-section"]}>
              Pertumbuhan layanan MyRepublic Indonesia dalam memperluas akses internet berkualitas.
            </p>
          </div>

          <div className={styles["grid-statistik"]}>
            <article className={styles["kartu-statistik"]}>
              <Calendar size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
              <span className={styles["label-statistik"]}>Beroperasi Sejak</span>
              <span className={styles["nilai-statistik"]}>{beroperasiSejak}</span>
            </article>

            <article className={styles["kartu-statistik"]}>
              <Users size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
              <span className={styles["label-statistik"]}>Pelanggan Aktif</span>
              <span className={styles["nilai-statistik"]}>{pelanggan}</span>
            </article>

            <article className={styles["kartu-statistik"]}>
              <Home size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
              <span className={styles["label-statistik"]}>Cakupan Hunian</span>
              <span className={styles["nilai-statistik"]}>{rumahTersambung}</span>
            </article>

            <article className={styles["kartu-statistik"]}>
              <Wifi size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
              <span className={styles["label-statistik"]}>Pengguna Internet</span>
              <span className={styles["nilai-statistik"]}>{penggunaInternet}</span>
            </article>
          </div>
        </section>

        <section aria-labelledby="judul-jangkauan-kontak" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-jangkauan-kontak" className={styles["judul-section"]}>
              Jangkauan Nasional &amp; Saluran Resmi
            </h2>
            <p className={styles["subjudul-section"]}>
              Informasi wilayah layanan, katalog produk, serta kontak resmi {namaPerusahaan}.
            </p>
          </div>

          <div className={styles["grid-info"]}>
            <article className={styles["kartu-info"]}>
              <div className={styles["kepala-info"]}>
                <Globe size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
                <h3 className={styles["judul-info"]}>Wilayah Jangkauan</h3>
              </div>
              <p className={styles["teks-info"]}>
                Tanyakan ketersediaan layanan langsung ke Sales MyRepublic melalui WhatsApp.
              </p>
              <div className={styles["aksi-info"]}>
                <CtaWa
                  href={tautanWa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles["tautan-sekunder"]}
                >
                  <span>Tanyakan ketersediaan via WhatsApp</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </CtaWa>
              </div>
            </article>

            <article className={styles["kartu-info"]}>
              <div className={styles["kepala-info"]}>
                <Wifi size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
                <h3 className={styles["judul-info"]}>Portofolio Layanan</h3>
              </div>
              <p className={styles["nilai-info"]}>Fiber 1:1 &amp; MyRepublic Air</p>
              <p className={styles["teks-info"]}>
                Tersedia paket Internet Only, Internet + Streaming, Internet + TV, MyGamer,
                MyRepublic Air, serta solusi Business.
              </p>
              <div className={styles["aksi-info"]}>
                <Link href="/paket" className={styles["tautan-sekunder"]}>
                  <span>Lihat Paket</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <CtaWa
                  href={tautanWa}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles["tautan-utama"]}
                >
                  <span>Langganan via WhatsApp</span>
                </CtaWa>
              </div>
            </article>

            <article className={styles["kartu-info"]}>
              <div className={styles["kepala-info"]}>
                <Headphones size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
                <h3 className={styles["judul-info"]}>Kontak Resmi</h3>
              </div>
              <p className={styles["nilai-info"]}>1500-818</p>
              <p className={styles["teks-info"]}>
                Email layanan resmi: info@myrepublic.co.id. Hubungi kami untuk pertanyaan layanan,
                bantuan teknis, maupun kerja sama.
              </p>
              <div className={styles["aksi-info"]}>
                <a href="tel:1500818" className={styles["tautan-sekunder"]}>
                  <Phone size={15} aria-hidden="true" />
                  <span>1500-818</span>
                </a>
                <a href="mailto:info@myrepublic.co.id" className={styles["tautan-sekunder"]}>
                  <Mail size={15} aria-hidden="true" />
                  <span>Email</span>
                </a>
              </div>
            </article>
          </div>
        </section>
      </div>
      <StripPenghargaan />
    </div>
  );
}
