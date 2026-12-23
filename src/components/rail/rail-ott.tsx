"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import type { ChannelOttPublik } from "@/lib/katalog/cakupan-lokasi";
import styles from "./rail-ott.module.css";

export interface PropsRailOtt {
  daftarOtt: ChannelOttPublik[];
  tampilkanTautanLihatSemua?: boolean;
}

export function RailOtt({ daftarOtt, tampilkanTautanLihatSemua = true }: PropsRailOtt) {
  const railRef = useRef<HTMLDivElement | null>(null);

  function geserRail(arah: -1 | 1) {
    const kontainer = railRef.current;
    if (!kontainer) {
      return;
    }
    const jarak = Math.round(kontainer.clientWidth * 0.8) * arah;
    const prefersReduced =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    kontainer.scrollBy({ left: jarak, behavior: prefersReduced ? "auto" : "smooth" });
  }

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

        <div className={styles["pembungkus-rail"]}>
          <button
            type="button"
            aria-label="Geser daftar OTT ke kiri"
            onClick={() => geserRail(-1)}
            className={`${styles["tombol-panah"]} ${styles["panah-kiri"]}`}
          >
            <span className={styles["pil-panah"]}>
              <ChevronLeft size={18} aria-hidden="true" />
            </span>
          </button>

          <div
            ref={railRef}
            tabIndex={0}
            className={styles["daftar-rail"]}
            role="region"
            aria-label="Daftar platform streaming OTT"
          >
            {daftarOtt.map((item) => (
              <article key={item.id} className={styles["kartu-ott"]}>
                <div className={styles["baris-media"]}>
                  <GambarKonten
                    gambarUrl={item.gambarUrl}
                    alt={item.nama}
                    judul={item.nama}
                    kategori="ott"
                    labelKategori="Platform OTT"
                    rasio="poster"
                  />
                </div>
                <h3 className={item.gambarUrl ? styles["nama-ott"] : "sr-only"}>{item.nama}</h3>
              </article>
            ))}
          </div>

          <button
            type="button"
            aria-label="Geser daftar OTT ke kanan"
            onClick={() => geserRail(1)}
            className={`${styles["tombol-panah"]} ${styles["panah-kanan"]}`}
          >
            <span className={styles["pil-panah"]}>
              <ChevronRight size={18} aria-hidden="true" />
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
