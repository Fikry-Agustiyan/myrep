import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, Globe, Mail, MapPin, Phone } from "lucide-react";
import { HeaderHalamanPublik } from "@/components/formulir/elemen-formulir";
import {
  ambilCabangTerbit,
  ambilStatistikArea,
} from "@/lib/katalog/ambil-konten-terbit";
import styles from "./cabang-page.module.css";

export const metadata: Metadata = {
  title: "Informasi Kantor Cabang & Jangkauan Layanan | MyRepublic Indonesia",
  description:
    "Lihat informasi kantor cabang resmi MyRepublic Indonesia, ringkasan jangkauan 64 kota dan 98 kabupaten, serta layanan Call Center 1500-818.",
  openGraph: {
    title: "Informasi Kantor Cabang & Jangkauan Layanan | MyRepublic Indonesia",
    description:
      "Daftar kantor cabang resmi MyRepublic Indonesia, layanan Call Center 1500-818, dan cek jangkauan lokasi.",
    locale: "id_ID",
    type: "website",
  },
};

export default async function CabangPage() {
  const [daftarCabang, statistikArea] = await Promise.all([
    ambilCabangTerbit(),
    ambilStatistikArea(),
  ]);

  return (
    <div className={styles["halaman-cabang"]}>
      <HeaderHalamanPublik
        labelBreadcrumb="Cabang"
        judul="Kantor Cabang & Jangkauan Layanan"
        deskripsi="Informasi kantor cabang resmi MyRepublic Indonesia yang terverifikasi, cakupan wilayah nasional, serta saluran layanan pelanggan yang dapat dihubungi."
        varian="gelap"
      />

      <div className={styles["wadah-konten"]}>
        <section aria-labelledby="judul-ringkasan-cabang" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-ringkasan-cabang" className={styles["judul-section"]}>
              Jangkauan Nasional & Kontak Resmi
            </h2>
            <p className={styles["subjudul-section"]}>
              Pendaftaran maupun pengaduan tetap dapat dilakukan secara daring dari
              wilayah cakupan mana pun di Indonesia.
            </p>
          </div>

          <div className={styles["grid-ringkasan"]}>
            <article className={styles["kartu-ringkasan"]}>
              <div className={styles["kepala-kartu"]}>
                <Globe size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
                <h3 className={styles["judul-kartu"]}>Jangkauan Wilayah</h3>
              </div>
              <p className={styles["nilai-sorotan"]}>
                {statistikArea.kota} kota &amp; {statistikArea.kabupaten} kabupaten
              </p>
              <p className={styles["teks-kartu"]}>
                Total {statistikArea.totalKotaKabupaten} kota/kabupaten di Indonesia
                tercatat dalam cakupan jaringan layanan MyRepublic.
              </p>
            </article>

            <article className={styles["kartu-ringkasan"]}>
              <div className={styles["kepala-kartu"]}>
                <Phone size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
                <h3 className={styles["judul-kartu"]}>Call Center 24/7</h3>
              </div>
              <p className={styles["nilai-sorotan"]}>1500-818</p>
              <p className={styles["teks-kartu"]}>
                Hubungi layanan pelanggan resmi MyRepublic untuk informasi cakupan,
                instalasi, dan dukungan teknis.
              </p>
              <div className={styles["blok-aksi-kartu"]}>
                <a href="tel:1500818" className={styles["tautan-kartu"]}>
                  <span>Hubungi 1500-818</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              </div>
            </article>

            <article className={styles["kartu-ringkasan"]}>
              <div className={styles["kepala-kartu"]}>
                <Mail size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
                <h3 className={styles["judul-kartu"]}>Email Resmi</h3>
              </div>
              <p className={styles["nilai-sorotan"]}>info@myrepublic.co.id</p>
              <p className={styles["teks-kartu"]}>
                Saluran korespondensi resmi untuk pertanyaan layanan maupun tindak
                lanjut pelanggan MyRepublic Indonesia.
              </p>
              <div className={styles["blok-aksi-kartu"]}>
                <a
                  href="mailto:info@myrepublic.co.id"
                  className={styles["tautan-kartu"]}
                >
                  <span>Kirim Email</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              </div>
            </article>
          </div>
        </section>

        <section aria-labelledby="judul-daftar-cabang" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-daftar-cabang" className={styles["judul-section"]}>
              Daftar Kantor Cabang Terdaftar
            </h2>
            <p className={styles["subjudul-section"]}>
              Alamat kantor cabang fisik resmi yang diterbitkan pada sistem MyRepublic
              Indonesia.
            </p>
          </div>

          {daftarCabang.length > 0 ? (
            <div className={styles["grid-cabang"]}>
              {daftarCabang.map((item) => (
                <article key={item.id} className={styles["kartu-cabang"]}>
                  <div className={styles["kepala-kartu"]}>
                    <Building2
                      size={20}
                      aria-hidden="true"
                      className={styles["ikon-aksen"]}
                    />
                    <h3 className={styles["judul-cabang"]}>{item.nama}</h3>
                  </div>
                  <div className={styles["baris-alamat"]}>
                    <MapPin
                      size={18}
                      aria-hidden="true"
                      className={styles["ikon-alamat"]}
                    />
                    <p className={styles["teks-alamat"]}>{item.alamat}</p>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className={styles["keadaan-kosong"]}>
              Belum ada kantor cabang yang diterbitkan saat ini.
            </div>
          )}
        </section>

        <section aria-labelledby="judul-cta-cabang" className={styles["kartu-cta"]}>
          <div className={styles["isi-cta"]}>
            <h2 id="judul-cta-cabang" className={styles["judul-cta"]}>
              Periksa Ketersediaan Alamat Anda Sekarang
            </h2>
            <p className={styles["teks-cta"]}>
              Cek jangkauan jaringan fiber dan MyRepublic Air di kecamatan Anda atau
              ajukan pendaftaran paket internet secara langsung.
            </p>
          </div>
          <div className={styles["aksi-cta"]}>
            <Link href="/cek-lokasi" className={styles["tombol-utama"]}>
              <MapPin size={16} aria-hidden="true" />
              <span>Cek Lokasi Jangkauan</span>
            </Link>
            <Link href="/daftar" className={styles["tombol-sekunder"]}>
              <span>Daftar Layanan</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
