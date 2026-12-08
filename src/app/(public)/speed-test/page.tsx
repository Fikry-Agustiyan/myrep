import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  Gauge,
  Headphones,
  MessageSquareWarning,
  Router,
  Wifi,
} from "lucide-react";
import { HeaderHalamanPublik } from "@/components/formulir/elemen-formulir";
import styles from "./speed-test.module.css";

export const metadata: Metadata = {
  title: "Panduan Uji Kecepatan Internet (Speed Test) | MyRepublic Indonesia",
  description:
    "Panduan langkah uji kecepatan jaringan fiber MyRepublic Indonesia secara akurat menggunakan Speedtest.net dan Fast.com serta pintasan layanan bantuan dan pengaduan.",
  openGraph: {
    title: "Panduan Uji Kecepatan Internet (Speed Test) | MyRepublic Indonesia",
    description:
      "Pelajari cara mempersiapkan perangkat dan jaringan sebelum mengukur kecepatan koneksi fiber MyRepublic via Speedtest.net atau Fast.com.",
    locale: "id_ID",
    type: "website",
  },
};

const LANGKAH_PERSIAPAN = [
  {
    nomor: "01",
    judul: "Gunakan Kabel LAN atau Dekat dengan Router",
    deskripsi:
      "Untuk hasil paling stabil, hubungkan laptop atau komputer langsung ke port LAN modem/ONT menggunakan kabel Ethernet. Bila menguji via Wi-Fi, posisikan perangkat dekat dengan router tanpa halangan dinding tebal.",
  },
  {
    nomor: "02",
    judul: "Hentikan Unduhan & Streaming Sementara",
    deskripsi:
      "Pastikan tidak ada perangkat lain di rumah yang sedang mengunduh berkas besar, memperbarui sistem operasi, atau memutar video beresolusi tinggi agar kapasitas jalur tidak terbagi saat pengujian.",
  },
  {
    nomor: "03",
    judul: "Nonaktifkan VPN, Proxy, & Sinkronisasi Latar",
    deskripsi:
      "Tutup aplikasi sinkronisasi cloud serta matikan sementara VPN atau proxy pada perangkat uji agar trafik langsung mengarah ke server pengujian terdekat tanpa perantara tambahan.",
  },
  {
    nomor: "04",
    judul: "Ulangi Pengujian & Catat Hasilnya",
    deskripsi:
      "Jalankan pengujian di beberapa waktu berbeda lalu bandingkan hasil pengukuran unduh, unggah, serta latensi dengan spesifikasi paket MyRepublic yang aktif pada layanan Anda.",
  },
] as const;

export default function SpeedTestPage() {
  return (
    <div className={styles["halaman-speed-test"]}>
      <HeaderHalamanPublik
        labelBreadcrumb="Speed Test"
        judul="Panduan Uji Kecepatan Jaringan Fiber"
        deskripsi="Persiapkan perangkat dan jaringan rumah Anda dengan benar sebelum mengukur performa unduh, unggah, dan latensi melalui layanan pengujian kecepatan independen."
        varian="gelap"
      />

      <div className={styles["wadah-konten"]}>
        <section aria-labelledby="judul-alat-eksternal" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-alat-eksternal" className={styles["judul-section"]}>
              Layanan Uji Kecepatan Eksternal
            </h2>
            <p className={styles["subjudul-section"]}>
              Gunakan salah satu platform pengukuran independen berikut di tab baru
              setelah menyiapkan perangkat Anda.
            </p>
          </div>

          <div className={styles["grid-alat"]}>
            <article className={styles["kartu-alat"]}>
              <div className={styles["kepala-kartu"]}>
                <Gauge size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
                <h3 className={styles["judul-kartu"]}>Speedtest by Ookla</h3>
              </div>
              <p className={styles["teks-kartu"]}>
                Mengukur kecepatan unduh (download), kecepatan unggah (upload), serta
                latensi (ping) terhadap server pengujian terdekat secara menyeluruh.
              </p>
              <div className={styles["blok-aksi"]}>
                <a
                  href="https://www.speedtest.net/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles["tombol-utama"]}
                >
                  <span>Buka Speedtest.net</span>
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
              </div>
            </article>

            <article className={styles["kartu-alat"]}>
              <div className={styles["kepala-kartu"]}>
                <Wifi size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
                <h3 className={styles["judul-kartu"]}>Fast.com</h3>
              </div>
              <p className={styles["teks-kartu"]}>
                Mengukur performa kecepatan unduh koneksi internet langsung dari
                peramban secara ringkas untuk melihat respons koneksi terhadap layanan
                streaming.
              </p>
              <div className={styles["blok-aksi"]}>
                <a
                  href="https://fast.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles["tombol-utama"]}
                >
                  <span>Buka Fast.com</span>
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
              </div>
            </article>
          </div>
        </section>

        <section aria-labelledby="judul-langkah-uji" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-langkah-uji" className={styles["judul-section"]}>
              4 Langkah Persiapan Pengukuran Akurat
            </h2>
            <p className={styles["subjudul-section"]}>
              Kondisi perangkat, jenis antarmuka jaringan, dan beban trafik aktif
              sangat memengaruhi hasil pengujian kecepatan.
            </p>
          </div>

          <ol className={styles["grid-langkah"]}>
            {LANGKAH_PERSIAPAN.map((langkah) => (
              <li key={langkah.nomor} className={styles["kartu-langkah"]}>
                <span className={styles["nomor-langkah"]}>
                  Langkah {langkah.nomor}
                </span>
                <h3 className={styles["judul-langkah"]}>{langkah.judul}</h3>
                <p className={styles["teks-langkah"]}>{langkah.deskripsi}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="judul-indikator-hasil" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-indikator-hasil" className={styles["judul-section"]}>
              Parameter yang Diukur Saat Uji Kecepatan
            </h2>
            <p className={styles["subjudul-section"]}>
              Pahami tiga metrik utama yang ditampilkan oleh layanan uji kecepatan
              untuk mengevaluasi kualitas koneksi fiber Anda.
            </p>
          </div>

          <div className={styles["grid-parameter"]}>
            <article className={styles["kartu-parameter"]}>
              <Router size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
              <h3 className={styles["judul-kartu"]}>Kecepatan Unduh (Download)</h3>
              <p className={styles["teks-kartu"]}>
                Menunjukkan laju penerimaan data dari server internet ke perangkat
                Anda saat membuka halaman web, mengunduh berkas, atau menonton video.
              </p>
            </article>

            <article className={styles["kartu-parameter"]}>
              <Router size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
              <h3 className={styles["judul-kartu"]}>Kecepatan Unggah (Upload)</h3>
              <p className={styles["teks-kartu"]}>
                Menunjukkan laju pengiriman data dari perangkat Anda ke internet saat
                panggilan video, siaran langsung, atau pencadangan berkas cloud.
              </p>
            </article>

            <article className={styles["kartu-parameter"]}>
              <Gauge size={20} aria-hidden="true" className={styles["ikon-aksen"]} />
              <h3 className={styles["judul-kartu"]}>Latensi (Ping)</h3>
              <p className={styles["teks-kartu"]}>
                Menunjukkan waktu respons paket data pulang-pergi antara perangkat dan
                server pengujian yang berpengaruh pada kelancaran gim daring dan
                konferensi video.
              </p>
            </article>
          </div>
        </section>

        <section aria-labelledby="judul-tindak-lanjut" className={styles["kartu-cta"]}>
          <div className={styles["isi-cta"]}>
            <h2 id="judul-tindak-lanjut" className={styles["judul-cta"]}>
              Hasil Pengujian Tidak Sesuai atau Koneksi Bermasalah?
            </h2>
            <p className={styles["teks-cta"]}>
              Bila kecepatan turun drastis atau koneksi terputus meski sudah diuji
              langsung dengan kabel LAN, laporkan kendala Anda melalui layanan
              pengaduan 24/7 atau buka Pusat Bantuan.
            </p>
          </div>

          <div className={styles["aksi-cta"]}>
            <Link href="/pengaduan" className={styles["tombol-utama"]}>
              <MessageSquareWarning size={16} aria-hidden="true" />
              <span>Laporkan di Pengaduan</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link href="/bantuan" className={styles["tombol-sekunder"]}>
              <Headphones size={16} aria-hidden="true" />
              <span>Buka Pusat Bantuan</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
