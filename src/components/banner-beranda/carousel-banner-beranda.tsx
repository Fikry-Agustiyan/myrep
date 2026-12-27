"use client";

import Link from "next/link";
import { useEffect, useState, type ComponentType } from "react";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import { isTautanTujuanBannerValid } from "@/lib/validasi/url-gambar";
import type { BannerBeranda, PropsCarouselBannerBeranda } from "./carousel-banner-penuh";
import styles from "./carousel-banner-beranda.module.css";

export type { BannerBeranda, PropsCarouselBannerBeranda };

export function CarouselBannerBeranda({ daftarBanner }: PropsCarouselBannerBeranda) {
  const [Penuh, setPenuh] = useState<ComponentType<PropsCarouselBannerBeranda> | null>(null);

  useEffect(() => {
    let aktif = true;
    const pewaktu = window.setTimeout(() => {
      import("./carousel-banner-penuh").then((modul) => {
        if (aktif) setPenuh(() => modul.CarouselBannerBeranda);
      });
    }, 2500);
    return () => {
      aktif = false;
      window.clearTimeout(pewaktu);
    };
  }, []);

  if (Penuh) return <Penuh daftarBanner={daftarBanner} />;

  const banner = daftarBanner
    .filter((item) => item.sudah_terbit)
    .slice()
    .sort((a, b) => a.urutan - b.urutan || a.slug.localeCompare(b.slug))[0];
  if (!banner) return null;

  const isi = (
    <GambarKonten
      gambarUrl={banner.gambar_url}
      alt={banner.alt}
      judul={banner.judul}
      kategori="banner"
      labelKategori="Promo Pilihan"
      sublabel="Lihat penawaran"
      rasio="banner"
      prioritas
      muatSegera
      sizes="(max-width: 768px) 88vw, 1212px"
      kualitas={40}
    />
  );

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Banner pilihan MyRepublic"
      className={styles["section-banner"]}
    >
      <div className={styles["wadah-banner"]}>
        <div className={styles["trek-banner"]}>
          <article
            aria-roledescription="slide"
            aria-label={`1 dari ${daftarBanner.length}: ${banner.judul}`}
            className={styles["slide-banner"]}
          >
            {isTautanTujuanBannerValid(banner.tautan_tujuan) ? (
              <Link href={banner.tautan_tujuan} className={styles["tautan-banner"]}>
                {isi}
              </Link>
            ) : (
              <span className={styles["tautan-banner"]}>{isi}</span>
            )}
          </article>
        </div>
      </div>
    </section>
  );
}
