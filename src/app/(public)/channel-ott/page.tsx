import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Tv } from "lucide-react";
import { DirektoriChannelTv } from "@/components/channel/direktori-channel-tv";
import { RailOtt } from "@/components/rail/rail-ott";
import {
  ambilChannelOttTerbit,
  ambilChannelTvTerbit,
  ambilPaketTerbit,
} from "@/lib/katalog/ambil-konten-terbit";
import { formatRupiah } from "@/lib/validasi/harga-dan-ppn";
import styles from "./channel-ott.module.css";

export const metadata: Metadata = {
  title: "Direktori Channel TV & Platform Streaming OTT | MyRepublic Indonesia",
  description:
    "Jelajahi daftar 145 channel TV dan 6 platform streaming resmi MyRepublic Indonesia lengkap dengan pencarian instan serta filter kelompok nomor.",
  openGraph: {
    title: "Direktori Channel TV & Platform Streaming OTT | MyRepublic Indonesia",
    description:
      "Cari channel TV berdasarkan nama atau nomor dan lihat platform streaming resmi yang tersedia pada paket MyRepublic.",
    locale: "id_ID",
    type: "website",
  },
};

const PLATFORM_STREAMING_RESMI = [
  "Vidio",
  "We TV",
  "Vision+",
  "Genflix",
  "Bilibili",
  "Viu",
] as const;

export default async function ChannelOttPage() {
  const [daftarChannelOtt, daftarChannelTv, daftarPaketStreaming] =
    await Promise.all([
      ambilChannelOttTerbit(),
      ambilChannelTvTerbit(),
      ambilPaketTerbit("internet_streaming"),
    ]);

  const hargaStreamingTermurah = daftarPaketStreaming.reduce<number | null>(
    (terendah, item) => {
      if (item.hargaBulananIdr === null) {
        return terendah;
      }
      if (terendah === null || item.hargaBulananIdr < terendah) {
        return item.hargaBulananIdr;
      }
      return terendah;
    },
    null
  );

  return (
    <div className={styles["halaman-channel-ott"]}>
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
              <li aria-current="page">Channel TV & OTT</li>
            </ol>
          </nav>

          <h1 className={styles["judul-halaman"]}>
            Channel TV & Platform Streaming OTT
          </h1>
          <p className={styles["deskripsi-halaman"]}>
            Nikmati hiburan lengkap dengan {daftarChannelTv.length} channel TV
            serta dukungan {PLATFORM_STREAMING_RESMI.length} platform streaming
            resmi untuk keluarga dan penggemar olahraga.
          </p>

          <div className={styles["baris-ringkasan"]}>
            <div className={styles["kartu-ringkasan"]}>
              <span className={styles["angka-ringkasan"]}>
                {daftarChannelTv.length} channel TV
              </span>
              <span className={styles["label-ringkasan"]}>
                Tersedia untuk pencarian nama dan kelompok nomor
              </span>
            </div>
            <div className={styles["kartu-ringkasan"]}>
              <span className={styles["angka-ringkasan"]}>
                {PLATFORM_STREAMING_RESMI.length} Platform Streaming
              </span>
              <span className={styles["label-ringkasan"]}>
                Mitra resmi pada halaman Channel TV & OTT
              </span>
            </div>
            <div className={styles["kartu-ringkasan"]}>
              <span className={styles["angka-ringkasan"]}>
                {daftarPaketStreaming.length} Paket Streaming
              </span>
              <span className={styles["label-ringkasan"]}>
                {hargaStreamingTermurah !== null
                  ? `Mulai dari ${formatRupiah(hargaStreamingTermurah)}/bulan`
                  : "Tersedia di katalog paket"}
              </span>
            </div>
          </div>
        </div>
      </header>

      <RailOtt daftarOtt={daftarChannelOtt} />

      <section
        aria-labelledby="judul-platform-resmi"
        className={styles["section-platform"]}
      >
        <div className={styles["kepala-section"]}>
          <div className={styles["blok-judul"]}>
            <h2 id="judul-platform-resmi" className={styles["judul-section"]}>
              6 Platform Streaming Resmi
            </h2>
            <p className={styles["subjudul-section"]}>
              Nikmati akses platform streaming populer dalam bundel paket
              Internet + Streaming MyRepublic.
            </p>
          </div>
          <Link
            href="/paket?kategori=internet_streaming"
            className={styles["tombol-streaming"]}
          >
            <span>Lihat Paket Internet + Streaming</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>

        <div className={styles["grid-platform"]}>
          {PLATFORM_STREAMING_RESMI.map((platform) => (
            <div key={platform} className={styles["kartu-platform"]}>
              <Tv
                size={18}
                aria-hidden="true"
                className={styles["ikon-platform"]}
              />
              <span className={styles["nama-platform"]}>{platform}</span>
            </div>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="judul-direktori-tv"
        className={styles["section-direktori"]}
      >
        <div className={styles["blok-judul"]}>
          <h2 id="judul-direktori-tv" className={styles["judul-section"]}>
            Direktori {daftarChannelTv.length} channel TV
          </h2>
          <p className={styles["subjudul-section"]}>
            Cari channel favorit berdasarkan nama atau nomor saluran, lalu
            saring cepat menggunakan kelompok nomor.
          </p>
        </div>

        <DirektoriChannelTv daftarChannel={daftarChannelTv} />
      </section>
    </div>
  );
}
