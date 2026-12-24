import type { Metadata } from "next";
import { metadataSeo } from "@/lib/seo";
import Link from "next/link";
import { DirektoriChannelTv } from "@/components/channel/direktori-channel-tv";
import { RailOtt } from "@/components/rail/rail-ott";
import {
  ambilChannelOttTerbit,
  ambilChannelTvTerbit,
  ambilPaketTerbit,
} from "@/lib/katalog/ambil-konten-terbit";
import { formatRupiah, hitungHargaDenganPpn } from "@/lib/validasi/harga-dan-ppn";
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
    const total = hitungHargaDenganPpn(item.hargaBulananIdr, item.hargaTermasukPpn);
    if (terendah === null || total < terendah) {
      return total;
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

          <ul className={styles["strip-statistik"]} aria-label="Ringkasan hiburan">
            <li>
              <strong>{daftarChannelTv.length} channel TV</strong>
              <span>Pencarian, filter kategori, kelompok nomor</span>
            </li>
            <li>
              <strong>{daftarChannelOtt.length} Platform Streaming</strong>
              <span>Direktori Channel TV & OTT</span>
            </li>
            <li>
              <strong>{daftarPaketStreaming.length} Paket Streaming</strong>
              <span>
                {hargaStreamingTermurah !== null
                  ? `Mulai dari ${formatRupiah(hargaStreamingTermurah)}/bulan termasuk PPN 11%`
                  : "Tersedia di katalog paket"}
              </span>
            </li>
          </ul>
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
