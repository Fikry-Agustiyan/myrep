import Link from "next/link";
import { GambarLogo } from "@/components/gambar-konten/gambar-logo";
import type { ChannelTvPublik } from "@/lib/katalog/tipe-katalog";
import styles from "./direktori-channel-tv.module.css";

export function GridChannelStatis({ daftarChannel }: { daftarChannel: ChannelTvPublik[] }) {
  return (
    <div className={styles["wadah-direktori"]}>
      <div className={styles["baris-status"]}>
        <p className={styles["teks-jumlah"]}>
          Menampilkan {daftarChannel.length} channel TV.{" "}
          <Link
            href="/channel-ott"
            className="inline-flex min-h-[44px] items-center font-semibold underline"
          >
            Cari dan saring channel
          </Link>
        </p>
      </div>
      <div className={styles["grid-channel"]}>
        {daftarChannel.map((item) => (
          <article key={item.id} className={styles["kartu-channel"]}>
            <GambarLogo
              gambarUrl={item.gambarUrl}
              alt={`Channel ${item.nomor} ${item.nama}`}
              judul={item.nama}
              labelKategori="Channel TV"
              nomorChannel={item.nomor}
              rasio="kartu"
            />
            <div className={styles["info-channel"]}>
              <span className={styles["nomor-channel"]}>Ch. {item.nomor}</span>
              <h3 className={styles["nama-channel"]}>{item.nama}</h3>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
