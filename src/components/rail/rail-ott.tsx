import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GeserRail } from "./geser-rail";
import { GambarLogo } from "@/components/gambar-konten/gambar-logo";
import type { ChannelOttPublik } from "@/lib/katalog/tipe-katalog";
import styles from "./rail-ott.module.css";

export interface PropsRailOtt {
  daftarOtt: ChannelOttPublik[];
  tampilkanTautanLihatSemua?: boolean;
}

export function RailOtt({ daftarOtt, tampilkanTautanLihatSemua = true }: PropsRailOtt) {
  return (
    <section aria-labelledby="judul-rail-ott" className={styles["section-rail"]}>
      <div className={styles["wadah-section"]}>
        <div className={styles["kepala-section"]}>
          <h2 id="judul-rail-ott" className={styles["judul-section"]}>
            {daftarOtt.length} Platform Streaming
          </h2>
          {tampilkanTautanLihatSemua ? (
            <Link href="/channel-ott" className={styles["tautan-lihat-semua"]}>
              <span>Lihat Semua Channel TV & OTT</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : null}
        </div>
        <GeserRail>
          {daftarOtt.map((item) => (
            <article key={item.id} className={styles["kartu-ott"]}>
              <div className={styles["baris-media"]}>
                <GambarLogo
                  gambarUrl={item.gambarUrl}
                  alt={item.nama}
                  judul={item.nama}
                  labelKategori="Platform OTT"
                  rasio="poster"
                />
              </div>
              <h3 className={item.gambarUrl ? styles["nama-ott"] : "sr-only"}>{item.nama}</h3>
            </article>
          ))}
        </GeserRail>
      </div>
    </section>
  );
}
