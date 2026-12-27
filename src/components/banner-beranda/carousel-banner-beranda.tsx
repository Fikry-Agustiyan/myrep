"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import { isTautanTujuanBannerValid } from "@/lib/validasi/url-gambar";
import {
  siapkanBannerBeranda,
  type BannerBeranda,
  type PropsCarouselBannerBeranda,
} from "./persiapan-banner";
import styles from "./carousel-banner-beranda.module.css";

export type { BannerBeranda, PropsCarouselBannerBeranda };

const kelasPanah =
  "absolute bottom-0.5 z-10 inline-flex size-11 items-center justify-center rounded-full border border-border-light bg-base-white text-rds-primary-200 transition hover:bg-primary hover:text-base-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light active:scale-95 motion-reduce:transition-none md:top-[calc((100%-48px)/2)] md:bottom-auto md:-translate-y-1/2 md:shadow-sm";

export function CarouselBannerBeranda({ daftarBanner }: PropsCarouselBannerBeranda) {
  const bannerTerbit = useMemo(() => siapkanBannerBeranda(daftarBanner), [daftarBanner]);
  const [Penuh, setPenuh] = useState<ComponentType<PropsCarouselBannerBeranda> | null>(null);
  const [indeksAktif, setIndeksAktif] = useState(0);
  const [dijedaManual, setDijedaManual] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const pointerDiDalamRef = useRef(false);

  useEffect(() => {
    let aktif = true;
    let pewaktu = 0;
    const cobaTukar = (modul: typeof import("./carousel-banner-penuh")) => {
      if (!aktif) return;
      const section = sectionRef.current;
      const fokusDiDalam = section?.contains(document.activeElement) ?? false;
      if (fokusDiDalam || pointerDiDalamRef.current) {
        pewaktu = window.setTimeout(() => cobaTukar(modul), 300);
        return;
      }
      setPenuh(() => modul.CarouselBannerBeranda);
    };
    pewaktu = window.setTimeout(() => {
      import("./carousel-banner-penuh").then(cobaTukar);
    }, 2500);
    return () => {
      aktif = false;
      window.clearTimeout(pewaktu);
    };
  }, []);

  if (Penuh) {
    return <Penuh daftarBanner={daftarBanner} indeksAwal={indeksAktif} dijedaAwal={dijedaManual} />;
  }

  const indeksAman = Math.min(indeksAktif, Math.max(bannerTerbit.length - 1, 0));
  const banner = bannerTerbit[indeksAman];
  if (!banner) return null;
  const pindahKe = (indeks: number) =>
    setIndeksAktif((indeks + bannerTerbit.length) % bannerTerbit.length);

  const isi = (
    <GambarKonten
      gambarUrl={banner.gambar_url}
      alt={banner.alt}
      judul={banner.judul}
      kategori="banner"
      labelKategori="Promo Pilihan"
      sublabel="Lihat penawaran"
      rasio="banner"
      prioritas={indeksAman === 0}
      muatSegera
      sizes="(max-width: 768px) 100vw, 1212px"
      kualitas={55}
    />
  );

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Banner pilihan MyRepublic"
      className={styles["section-banner"]}
      onPointerDown={() => {
        pointerDiDalamRef.current = true;
      }}
      onPointerUp={() => {
        pointerDiDalamRef.current = false;
      }}
      onPointerCancel={() => {
        pointerDiDalamRef.current = false;
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") pindahKe(indeksAman - 1);
        if (event.key === "ArrowRight") pindahKe(indeksAman + 1);
      }}
    >
      <div className={styles["wadah-banner"]}>
        <div className={styles["trek-banner"]}>
          <article
            aria-roledescription="slide"
            aria-label={`${indeksAman + 1} dari ${bannerTerbit.length}: ${banner.judul}`}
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
        {bannerTerbit.length > 1 ? (
          <>
            <button
              type="button"
              aria-label="Banner sebelumnya"
              onClick={() => pindahKe(indeksAman - 1)}
              className={`${kelasPanah} left-0 md:left-1`}
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Banner berikutnya"
              onClick={() => pindahKe(indeksAman + 1)}
              className={`${kelasPanah} right-14 md:right-1`}
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
            <div
              role="group"
              aria-label="Pilih banner"
              className="absolute right-[6.5rem] bottom-0 left-12 z-10 flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:right-auto md:left-1/2 md:w-fit md:max-w-[calc(100%-7rem)] md:-translate-x-1/2"
            >
              {bannerTerbit.map((item, indeks) => (
                <button
                  key={item.slug}
                  type="button"
                  tabIndex={indeks === indeksAman ? 0 : -1}
                  aria-label={`Tampilkan banner ${indeks + 1}: ${item.judul}`}
                  aria-current={indeks === indeksAman ? "true" : undefined}
                  onClick={() => pindahKe(indeks)}
                  className="group inline-flex h-11 min-w-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
                >
                  <span
                    aria-hidden="true"
                    className={
                      indeks === indeksAman
                        ? "h-2 w-6 rounded-full bg-rds-primary-200 ring-1 ring-black/40 shadow-sm"
                        : "h-2 w-2 rounded-full bg-rds-primary-200/30 ring-1 ring-black/40 shadow-sm group-hover:bg-rds-primary-200/60"
                    }
                  />
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-label={dijedaManual ? "Putar banner otomatis" : "Jeda banner otomatis"}
              aria-pressed={dijedaManual}
              onClick={() => setDijedaManual((nilai) => !nilai)}
              className={styles["tombol-jeda"]}
            >
              {dijedaManual ? (
                <Play size={18} aria-hidden="true" />
              ) : (
                <Pause size={18} aria-hidden="true" />
              )}
            </button>
          </>
        ) : null}
      </div>
    </section>
  );
}
