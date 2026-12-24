import type { Metadata } from "next";
import { metadataSeo } from "@/lib/seo";
import Link from "next/link";
import { DirektoriChannelTv } from "@/components/channel/direktori-channel-tv";
import { Card, CardContent } from "@/components/ui/card";
import { RailOtt } from "@/components/rail/rail-ott";
import {
  ambilChannelOttTerbit,
  ambilChannelTvTerbit,
  ambilPaketTerbit,
} from "@/lib/katalog/ambil-konten-terbit";
import { formatRupiah } from "@/lib/validasi/harga-dan-ppn";
import styles from "./channel-ott.module.css";

export const metadata: Metadata = {
  ...metadataSeo("/channel-ott"),
  title: "Direktori Channel TV & Platform Streaming OTT | MyRepublic Indonesia",
  description:
    "Jelajahi direktori channel TV dan platform streaming MyRepublic Indonesia lengkap dengan pencarian serta filter kategori dan kelompok nomor.",
  openGraph: {
    title: "Direktori Channel TV & Platform Streaming OTT | MyRepublic Indonesia",
    description:
      "Cari channel TV berdasarkan nama atau nomor dan lihat platform streaming yang tersedia pada paket MyRepublic.",
    locale: "id_ID",
    type: "website",
  },
};

export default async function ChannelOttPage() {
  const [daftarChannelOtt, daftarChannelTv, daftarPaketStreaming] = await Promise.all([
    ambilChannelOttTerbit(),
    ambilChannelTvTerbit(),
    ambilPaketTerbit("internet_streaming"),
  ]);

  const hargaStreamingTermurah = daftarPaketStreaming.reduce<number | null>((terendah, item) => {
    if (item.hargaBulananIdr === null) {
      return terendah;
    }
    if (terendah === null || item.hargaBulananIdr < terendah) {
      return item.hargaBulananIdr;
    }
    return terendah;
  }, null);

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

          <h1 className={styles["judul-halaman"]}>Channel TV & Platform Streaming OTT</h1>
          <p className={styles["deskripsi-halaman"]}>
            Nikmati hiburan lengkap dengan {daftarChannelTv.length} channel TV serta dukungan{" "}
            {daftarChannelOtt.length} platform streaming untuk keluarga dan penggemar olahraga.
          </p>

          <div className={styles["baris-ringkasan"]}>
            <Card className="gap-1 py-4">
              <CardContent className="flex flex-col gap-1 px-4">
                <span className={styles["angka-ringkasan"]}>
                  {daftarChannelTv.length} channel TV
                </span>
                <span className={styles["label-ringkasan"]}>
                  Tersedia untuk pencarian nama, filter kategori, dan kelompok nomor
                </span>
              </CardContent>
            </Card>
            <Card className="gap-1 py-4">
              <CardContent className="flex flex-col gap-1 px-4">
                <span className={styles["angka-ringkasan"]}>
                  {daftarChannelOtt.length} Platform Streaming
                </span>
                <span className={styles["label-ringkasan"]}>
                  Platform pada direktori Channel TV & OTT
                </span>
              </CardContent>
            </Card>
            <Card className="gap-1 py-4">
              <CardContent className="flex flex-col gap-1 px-4">
                <span className={styles["angka-ringkasan"]}>
                  {daftarPaketStreaming.length} Paket Streaming
                </span>
                <span className={styles["label-ringkasan"]}>
                  {hargaStreamingTermurah !== null
                    ? `Mulai dari ${formatRupiah(hargaStreamingTermurah)}/bulan`
                    : "Tersedia di katalog paket"}
                </span>
              </CardContent>
            </Card>
          </div>
        </div>
      </header>

      <RailOtt daftarOtt={daftarChannelOtt} tampilkanTautanLihatSemua={false} />

      <section aria-labelledby="judul-direktori-tv" className={styles["section-direktori"]}>
        <div className={styles["blok-judul"]}>
          <h2 id="judul-direktori-tv" className={styles["judul-section"]}>
            Direktori {daftarChannelTv.length} channel TV
          </h2>
          <p className={styles["subjudul-section"]}>
            Cari channel favorit berdasarkan nama atau nomor saluran, lalu saring cepat menggunakan
            kategori atau kelompok nomor.
          </p>
        </div>

        <DirektoriChannelTv daftarChannel={daftarChannelTv} />
      </section>
    </div>
  );
}
