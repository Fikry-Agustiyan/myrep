import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  FileText,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { HeaderHalamanPublik } from "@/components/formulir/elemen-formulir";
import styles from "./kebijakan-privasi.module.css";

export const metadata: Metadata = {
  title: "Kebijakan Privasi & Perlindungan Data Pribadi (UU PDP) | MyRepublic Indonesia",
  description:
    "Penjelasan pemrosesan data pribadi sesuai UU No. 27 Tahun 2022 (UU PDP) pada formulir /daftar dan /pengaduan MyRepublic Indonesia via WhatsApp (Meta).",
  openGraph: {
    title: "Kebijakan Privasi & Perlindungan Data Pribadi (UU PDP) | MyRepublic Indonesia",
    description:
      "Transparansi pemrosesan data pribadi pelanggan MyRepublic Indonesia sesuai UU PDP tanpa penyimpanan di database situs web.",
    locale: "id_ID",
    type: "website",
  },
};

const HAK_PENGGUNA_PDP = [
  {
    judul: "Hak atas Informasi & Kejelasan Tujuan",
    deskripsi:
      "Anda berhak memperoleh kejelasan mengenai tujuan pengumpulan data, dasar persetujuan, serta saluran WhatsApp resmi yang menerima permohonan Anda.",
  },
  {
    judul: "Hak atas Perbaikan & Pembaruan Data",
    deskripsi:
      "Sebelum maupun sesudah pesan diteruskan melalui WhatsApp resmi MyRepublic, Anda berhak melengkapi, memperbarui, atau memperbaiki data yang tidak akurat.",
  },
  {
    judul: "Hak Menarik Persetujuan",
    deskripsi:
      "Anda berhak menolak atau menarik kembali persetujuan pemrosesan data kapan saja melalui saluran resmi layanan pelanggan MyRepublic Indonesia.",
  },
  {
    judul: "Hak Penghapusan & Keberatan",
    deskripsi:
      "Anda dapat mengajukan permintaan penghentian pemrosesan atau penghapusan data pribadi yang diproses pada kanal layanan resmi sesuai ketentuan UU PDP.",
  },
] as const;

export default function KebijakanPrivasiPage() {
  return (
    <div className={styles["halaman-privasi"]}>
      <HeaderHalamanPublik
        labelBreadcrumb="Kebijakan Privasi"
        judul="Kebijakan Privasi & Perlindungan Data Pribadi"
        deskripsi="Komitmen transparansi PT Eka Mas Republik (MyRepublic Indonesia) dalam memproses data pribadi formulir daring sesuai Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)."
        varian="gelap"
      />

      <div className={styles["wadah-konten"]}>
        <section aria-labelledby="judul-ringkasan-pdp" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-ringkasan-pdp" className={styles["judul-section"]}>
              Prinsip Pemrosesan Data Formulir Web
            </h2>
            <p className={styles["subjudul-section"]}>
              Berlaku untuk seluruh pengisian data pada formulir pendaftaran (/daftar)
              maupun formulir pengaduan pelanggan (/pengaduan).
            </p>
          </div>

          <div className={styles["grid-pilar"]}>
            <article className={styles["kartu-pilar"]}>
              <MessageCircle
                size={20}
                aria-hidden="true"
                className={styles["ikon-aksen"]}
              />
              <h3 className={styles["judul-pilar"]}>
                Diteruskan ke WhatsApp (Meta) Resmi
              </h3>
              <p className={styles["teks-pilar"]}>
                Data yang Anda masukkan pada formulir /daftar dan /pengaduan
                diteruskan secara langsung ke layanan WhatsApp (Meta) resmi
                MyRepublic Indonesia hanya setelah Anda memberikan persetujuan
                eksplisit.
              </p>
            </article>

            <article className={styles["kartu-pilar"]}>
              <Lock size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
              <h3 className={styles["judul-pilar"]}>
                Tanpa Penyimpanan di Database Situs Web
              </h3>
              <p className={styles["teks-pilar"]}>
                Situs web ini tidak menyimpan data pribadi calon pelanggan (prospek)
                maupun isi pengaduan pelanggan ke dalam database aplikasi web.
              </p>
            </article>

            <article className={styles["kartu-pilar"]}>
              <ShieldCheck
                size={20}
                aria-hidden="true"
                className={styles["ikon-aksen"]}
              />
              <h3 className={styles["judul-pilar"]}>
                Tanpa NIK, Foto KTP, atau Kartu Pembayaran
              </h3>
              <p className={styles["teks-pilar"]}>
                Pada tahap pengisian formulir web, sistem tidak meminta maupun
                mengumpulkan Nomor Induk Kependudukan (NIK), foto KTP, ataupun data
                kartu pembayaran. Verifikasi dokumen resmi dilakukan oleh tim
                instalasi di lapangan sesuai prosedur layanan.
              </p>
            </article>
          </div>
        </section>

        <section aria-labelledby="judul-rincian-pemrosesan" className={styles["kartu-dokumen"]}>
          <div className={styles["kepala-dokumen"]}>
            <FileText size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
            <h2 id="judul-rincian-pemrosesan" className={styles["judul-dokumen"]}>
              Rincian Pemrosesan Data Berdasarkan Formulir
            </h2>
          </div>

          <div className={styles["daftar-pasal"]}>
            <div className={styles["blok-pasal"]}>
              <h3 className={styles["judul-pasal"]}>
                1. Formulir Pendaftaran Layanan (/daftar)
              </h3>
              <p className={styles["teks-pasal"]}>
                Data yang diisi meliputi nama lengkap, nomor HP/WhatsApp aktif, alamat
                email, alamat pemasangan, pilihan paket beserta add-on opsional, serta
                catatan tambahan. Informasi tersebut disusun menjadi draf pesan
                pendaftaran untuk Anda kirim langsung melalui WhatsApp (Meta) resmi
                Sales MyRepublic Indonesia guna pengecekan teknis jaringan dan
                penjadwalan instalasi.
              </p>
            </div>

            <div className={styles["blok-pasal"]}>
              <h3 className={styles["judul-pasal"]}>
                2. Formulir Pengaduan Pelanggan (/pengaduan)
              </h3>
              <p className={styles["teks-pasal"]}>
                Data yang diisi meliputi nama lengkap, nomor HP/WhatsApp aktif, ID
                pelanggan (opsional), kategori keluhan, dan detail kendala. Seluruh
                rincian hanya digunakan untuk meneruskan laporan gangguan atau
                pertanyaan layanan ke WhatsApp (Meta) resmi Layanan Pelanggan
                MyRepublic Indonesia tanpa penyimpanan ke database situs web.
              </p>
            </div>

            <div className={styles["blok-pasal"]}>
              <h3 className={styles["judul-pasal"]}>
                3. Dasar Pemrosesan &amp; Pihak Ketiga WhatsApp (Meta)
              </h3>
              <p className={styles["teks-pasal"]}>
                Pemrosesan dan penerusan pesan dilaksanakan atas dasar persetujuan
                sah yang diberikan secara eksplisit oleh pengguna melalui kotak
                persetujuan sebelum pengiriman pesan, sejalan dengan ketentuan UU No.
                27 Tahun 2022 (UU PDP). Saat Anda memilih membuka tautan WhatsApp,
                komunikasi berlangsung pada platform WhatsApp (Meta) sesuai kebijakan
                layanan pesan tersebut.
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="judul-hak-pengguna" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-hak-pengguna" className={styles["judul-section"]}>
              Hak Pengguna Sesuai UU No. 27 Tahun 2022 (UU PDP)
            </h2>
            <p className={styles["subjudul-section"]}>
              Sebagai subjek data pribadi, Anda memiliki hak penuh atas keakuratan
              serta pengendalian data yang Anda sampaikan.
            </p>
          </div>

          <div className={styles["grid-hak"]}>
            {HAK_PENGGUNA_PDP.map((hak) => (
              <article key={hak.judul} className={styles["kartu-hak"]}>
                <h3 className={styles["judul-hak"]}>{hak.judul}</h3>
                <p className={styles["teks-hak"]}>{hak.deskripsi}</p>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="judul-kontak-privasi" className={styles["kartu-kontak"]}>
          <div className={styles["isi-kontak"]}>
            <h2 id="judul-kontak-privasi" className={styles["judul-kontak"]}>
              Kontak Layanan &amp; Permintaan Terkait Data Pribadi
            </h2>
            <p className={styles["teks-kontak"]}>
              Untuk pertanyaan mengenai kebijakan privasi, verifikasi layanan resmi,
              atau pelaksanaan hak subjek data sesuai UU PDP, hubungi Call Center
              1500-818 atau kirim email ke info@myrepublic.co.id.
            </p>
          </div>

          <div className={styles["aksi-kontak"]}>
            <a href="tel:1500818" className={styles["tombol-utama"]}>
              <Phone size={16} aria-hidden="true" />
              <span>Call Center 1500-818</span>
            </a>
            <a
              href="mailto:info@myrepublic.co.id"
              className={styles["tombol-sekunder"]}
            >
              <Mail size={16} aria-hidden="true" />
              <span>info@myrepublic.co.id</span>
            </a>
            <Link href="/daftar" className={styles["tombol-sekunder"]}>
              <span>Formulir Daftar</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link href="/pengaduan" className={styles["tombol-sekunder"]}>
              <span>Formulir Pengaduan</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
