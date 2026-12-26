"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type TouchEvent,
  type WheelEvent,
} from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import { isBannerBerandaDicabut } from "@/lib/katalog/gambar-resmi";
import { isTautanTujuanBannerValid } from "@/lib/validasi/url-dan-formulir";
import styles from "./carousel-banner-beranda.module.css";

export interface BannerBeranda {
  slug: string;
  judul: string;
  alt: string;
  gambar_url: string;
  tautan_tujuan: string;
  urutan: number;
  sudah_terbit: boolean;
}

export interface PropsCarouselBannerBeranda {
  daftarBanner: BannerBeranda[];
}

const JEDA_PUTAR_OTOMATIS_MS = 6000;
const BATAS_GESER_PROGRAMATIS_MS = 1500;
const BATAS_MAKS_GESER_PROGRAMATIS_MS = 3000;
const JEDA_AKHIR_GESER_MANUAL_MS = 250;
const MAKS_PERCOBAAN_GESER_PROGRAMATIS = 3;
const AMBANG_RODA_HORIZONTAL = 8;

export function siapkanBannerBeranda(daftarBanner: BannerBeranda[]): BannerBeranda[] {
  return daftarBanner
    .filter(
      (banner) =>
        banner.sudah_terbit &&
        !isBannerBerandaDicabut({
          slug: banner.slug,
          judul: banner.judul,
          alt: banner.alt,
          gambarUrl: banner.gambar_url,
          tautanTujuan: banner.tautan_tujuan,
        })
    )
    .slice()
    .sort((a, b) => a.urutan - b.urutan || a.slug.localeCompare(b.slug));
}

function gerakDikurangi(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function CarouselBannerBeranda({ daftarBanner }: PropsCarouselBannerBeranda) {
  const bannerTerbit = useMemo(() => siapkanBannerBeranda(daftarBanner), [daftarBanner]);
  const [indeksAktif, setIndeksAktif] = useState(0);
  const [dijedaManual, setDijedaManual] = useState(false);
  const [sedangHover, setSedangHover] = useState(false);
  const [sedangFokus, setSedangFokus] = useState(false);
  const [gerakDikurangiAktif, setGerakDikurangiAktif] = useState(false);
  const [sedangGeserManual, setSedangGeserManual] = useState(false);
  const [tetanggaSiap, setTetanggaSiap] = useState(false);
  const trekRef = useRef<HTMLDivElement | null>(null);
  const stripDotRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<Array<HTMLButtonElement | null>>([]);
  const tautanSlideRef = useRef<Array<HTMLAnchorElement | null>>([]);
  const tujuanGeserProgramatisRef = useRef<number | null>(null);
  const percobaanGeserProgramatisRef = useRef(0);
  const tenggatGeserProgramatisRef = useRef(0);
  const pewaktuGeserProgramatisRef = useRef<number | null>(null);
  const pewaktuRetryGeserProgramatisRef = useRef<number | null>(null);
  const penanganAkhirGeserProgramatisRef = useRef<(() => void) | null>(null);
  const sedangGeserManualRef = useRef(false);
  const pointerManualRef = useRef<number | null>(null);
  const pewaktuAkhirGeserManualRef = useRef<number | null>(null);
  const waktuGeserTerakhirRef = useRef(0);
  const pewaktuSnapGeserRef = useRef<number | null>(null);
  const sentuhAktifRef = useRef(false);
  const geserProgramatisRef = useRef<((indeks: number) => void) | null>(null);
  const akhiriGeserManualRef = useRef<((pointerId?: number) => void) | null>(null);
  const batalkanGeserProgramatisRef = useRef<(() => void) | null>(null);
  const indeksAman = Math.min(indeksAktif, Math.max(bannerTerbit.length - 1, 0));

  useEffect(() => {
    if (
      bannerTerbit.length < 2 ||
      dijedaManual ||
      sedangHover ||
      sedangFokus ||
      sedangGeserManual ||
      gerakDikurangiAktif
    ) {
      return;
    }

    const pewaktu = window.setInterval(() => {
      if (document.hidden) {
        return;
      }
      setIndeksAktif((indeks) => (indeks + 1) % bannerTerbit.length);
    }, JEDA_PUTAR_OTOMATIS_MS);

    return () => window.clearInterval(pewaktu);
  }, [
    bannerTerbit.length,
    dijedaManual,
    sedangHover,
    sedangFokus,
    sedangGeserManual,
    gerakDikurangiAktif,
  ]);

  useEffect(() => {
    const pewaktu = window.setTimeout(() => setTetanggaSiap(true), 2500);
    return () => window.clearTimeout(pewaktu);
  }, []);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      return;
    }
    const kueriGerak = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sinkronkanGerak = () => setGerakDikurangiAktif(kueriGerak.matches);
    sinkronkanGerak();
    kueriGerak.addEventListener("change", sinkronkanGerak);
    return () => kueriGerak.removeEventListener("change", sinkronkanGerak);
  }, []);

  useEffect(() => {
    geserProgramatisRef.current = geserProgramatisKe;
    akhiriGeserManualRef.current = akhiriGeserManual;
    batalkanGeserProgramatisRef.current = batalkanGeserProgramatis;
  });

  useEffect(() => {
    if (!sedangGeserManualRef.current) {
      geserProgramatisRef.current?.(indeksAman);
    }
  }, [bannerTerbit.length, indeksAman]);

  useEffect(() => {
    const strip = stripDotRef.current;
    const dotAktif = strip?.children[indeksAman] as HTMLElement | undefined;
    if (!strip || !dotAktif || strip.scrollWidth <= strip.clientWidth) {
      return;
    }
    strip.scrollTo({
      left: dotAktif.offsetLeft - (strip.clientWidth - dotAktif.offsetWidth) / 2,
      behavior: gerakDikurangi() ? "auto" : "smooth",
    });
  }, [indeksAman]);

  useEffect(() => {
    const trek = trekRef.current;
    const elemenAktif = document.activeElement;
    if (!trek || !elemenAktif || !trek.contains(elemenAktif)) {
      return;
    }
    const tautanAktif = tautanSlideRef.current[indeksAman];
    if (tautanAktif && elemenAktif !== tautanAktif) {
      tautanAktif.focus({ preventScroll: true });
    } else if (!tautanAktif && elemenAktif instanceof HTMLElement) {
      elemenAktif.blur();
    }
  }, [indeksAman]);

  useEffect(() => {
    const akhiriDariJendela = (event: globalThis.PointerEvent) => {
      if (pointerManualRef.current !== null && event.pointerId === pointerManualRef.current) {
        akhiriGeserManualRef.current?.(event.pointerId);
      }
    };
    const akhiriDariBlur = () => {
      sentuhAktifRef.current = false;
      if (sedangGeserManualRef.current) {
        akhiriGeserManualRef.current?.();
      }
    };
    window.addEventListener("pointerup", akhiriDariJendela);
    window.addEventListener("pointercancel", akhiriDariJendela);
    window.addEventListener("blur", akhiriDariBlur);
    return () => {
      window.removeEventListener("pointerup", akhiriDariJendela);
      window.removeEventListener("pointercancel", akhiriDariJendela);
      window.removeEventListener("blur", akhiriDariBlur);
    };
  }, []);

  useEffect(
    () => () => {
      batalkanGeserProgramatisRef.current?.();
      if (pewaktuAkhirGeserManualRef.current !== null) {
        window.clearTimeout(pewaktuAkhirGeserManualRef.current);
      }
      if (pewaktuSnapGeserRef.current !== null) {
        window.clearTimeout(pewaktuSnapGeserRef.current);
      }
    },
    []
  );

  if (bannerTerbit.length === 0) {
    return null;
  }

  function batalkanGeserProgramatis() {
    const trek = trekRef.current;
    if (trek && penanganAkhirGeserProgramatisRef.current) {
      trek.removeEventListener("scrollend", penanganAkhirGeserProgramatisRef.current);
    }
    penanganAkhirGeserProgramatisRef.current = null;
    tujuanGeserProgramatisRef.current = null;
    if (pewaktuGeserProgramatisRef.current !== null) {
      window.clearTimeout(pewaktuGeserProgramatisRef.current);
      pewaktuGeserProgramatisRef.current = null;
    }
    if (pewaktuRetryGeserProgramatisRef.current !== null) {
      window.clearTimeout(pewaktuRetryGeserProgramatisRef.current);
      pewaktuRetryGeserProgramatisRef.current = null;
    }
  }

  function sinkronkanIndeksDariPosisi(): number | null {
    const trek = trekRef.current;
    if (!trek || trek.clientWidth === 0 || bannerTerbit.length === 0) {
      return null;
    }
    const indeks = Math.min(
      Math.max(Math.round(trek.scrollLeft / trek.clientWidth), 0),
      bannerTerbit.length - 1
    );
    setIndeksAktif(indeks);
    return indeks;
  }

  function akhiriGeserProgramatis(tujuan: number, percobaan = 0) {
    if (tujuanGeserProgramatisRef.current !== tujuan) {
      return;
    }
    batalkanGeserProgramatis();
    const trek = trekRef.current;
    if (
      percobaan < MAKS_PERCOBAAN_GESER_PROGRAMATIS &&
      trek &&
      Math.abs(trek.scrollLeft - tujuan) > 2
    ) {
      tujuanGeserProgramatisRef.current = tujuan;
      percobaanGeserProgramatisRef.current = percobaan;
      pewaktuRetryGeserProgramatisRef.current = window.setTimeout(() => {
        pewaktuRetryGeserProgramatisRef.current = null;
        if (tujuanGeserProgramatisRef.current === tujuan) {
          tujuanGeserProgramatisRef.current = null;
          geserProgramatisKe(Math.round(tujuan / trek.clientWidth), percobaan + 1);
        }
      }, JEDA_AKHIR_GESER_MANUAL_MS);
      return;
    }
    sinkronkanIndeksDariPosisi();
  }

  function jadwalkanBatasWaktuGeserProgramatis() {
    if (pewaktuGeserProgramatisRef.current !== null) {
      window.clearTimeout(pewaktuGeserProgramatisRef.current);
    }
    const tujuan = tujuanGeserProgramatisRef.current;
    if (tujuan === null) {
      pewaktuGeserProgramatisRef.current = null;
      return;
    }
    const percobaan = percobaanGeserProgramatisRef.current;
    const sisaWaktu = Math.max(0, tenggatGeserProgramatisRef.current - Date.now());
    pewaktuGeserProgramatisRef.current = window.setTimeout(
      () => akhiriGeserProgramatis(tujuan, percobaan),
      Math.min(BATAS_GESER_PROGRAMATIS_MS, sisaWaktu)
    );
  }

  function batalkanPewaktuSnapGeser() {
    if (pewaktuSnapGeserRef.current !== null) {
      window.clearTimeout(pewaktuSnapGeserRef.current);
      pewaktuSnapGeserRef.current = null;
    }
  }

  function jadwalkanSnapGeser() {
    batalkanPewaktuSnapGeser();
    pewaktuSnapGeserRef.current = window.setTimeout(() => {
      pewaktuSnapGeserRef.current = null;
      if (sentuhAktifRef.current) {
        jadwalkanSnapGeser();
        return;
      }
      if (
        !sedangGeserManualRef.current &&
        tujuanGeserProgramatisRef.current === null &&
        Date.now() - waktuGeserTerakhirRef.current >= JEDA_AKHIR_GESER_MANUAL_MS
      ) {
        const indeks = sinkronkanIndeksDariPosisi();
        if (indeks !== null) {
          geserProgramatisKe(indeks);
        }
      }
    }, JEDA_AKHIR_GESER_MANUAL_MS);
  }

  function geserProgramatisKe(indeks: number, percobaan = 0) {
    batalkanPewaktuSnapGeser();
    const trek = trekRef.current;
    if (!trek || trek.clientWidth === 0 || bannerTerbit.length === 0) {
      return;
    }
    const tujuan = indeks * trek.clientWidth;
    if (tujuanGeserProgramatisRef.current === tujuan) {
      return;
    }
    if (Math.abs(trek.scrollLeft - tujuan) <= 2) {
      batalkanGeserProgramatis();
      return;
    }
    batalkanGeserProgramatis();
    tujuanGeserProgramatisRef.current = tujuan;
    percobaanGeserProgramatisRef.current = percobaan;
    tenggatGeserProgramatisRef.current = Date.now() + BATAS_MAKS_GESER_PROGRAMATIS_MS;
    const selesaiScrollEnd = () => akhiriGeserProgramatis(tujuan, percobaan);
    penanganAkhirGeserProgramatisRef.current = selesaiScrollEnd;
    jadwalkanBatasWaktuGeserProgramatis();
    trek.addEventListener("scrollend", selesaiScrollEnd, { once: true });
    trek.scrollTo({
      left: tujuan,
      behavior:
        percobaan > 0 ||
        gerakDikurangi() ||
        Math.abs(tujuan - trek.scrollLeft) > trek.clientWidth * 1.5
          ? "instant"
          : "smooth",
    });
  }

  function batalkanGeserManual() {
    batalkanPewaktuSnapGeser();
    sedangGeserManualRef.current = false;
    pointerManualRef.current = null;
    setSedangGeserManual(false);
    if (pewaktuAkhirGeserManualRef.current !== null) {
      window.clearTimeout(pewaktuAkhirGeserManualRef.current);
      pewaktuAkhirGeserManualRef.current = null;
    }
  }

  function pindahKe(indeks: number) {
    const tujuan = (indeks + bannerTerbit.length) % bannerTerbit.length;
    const trek = trekRef.current;
    if (sedangGeserManualRef.current && trek) {
      trek.scrollTo({ left: trek.scrollLeft, behavior: "instant" });
    }
    batalkanGeserManual();
    setIndeksAktif(tujuan);
    geserProgramatisKe(tujuan);
  }

  function tanganiTombol(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      pindahKe(indeksAman - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      pindahKe(indeksAman + 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      pindahKe(0);
    } else if (event.key === "End") {
      event.preventDefault();
      pindahKe(bannerTerbit.length - 1);
    }
  }

  function mulaiGeserManual(pointerId: number | null = null) {
    const trek = trekRef.current;
    batalkanPewaktuSnapGeser();
    batalkanGeserProgramatis();
    sedangGeserManualRef.current = true;
    pointerManualRef.current = pointerId;
    setSedangGeserManual(true);
    if (pewaktuAkhirGeserManualRef.current !== null) {
      window.clearTimeout(pewaktuAkhirGeserManualRef.current);
      pewaktuAkhirGeserManualRef.current = null;
    }
    trek?.scrollTo({ left: trek.scrollLeft, behavior: "instant" });
  }

  function finalisasiGeserManual() {
    if (!sedangGeserManualRef.current) {
      return;
    }
    if (
      sentuhAktifRef.current ||
      Date.now() - waktuGeserTerakhirRef.current < JEDA_AKHIR_GESER_MANUAL_MS
    ) {
      jadwalkanAkhirGeserManual();
      return;
    }
    batalkanGeserManual();
    const indeks = sinkronkanIndeksDariPosisi();
    if (indeks !== null) {
      geserProgramatisKe(indeks);
    }
  }

  function jadwalkanAkhirGeserManual() {
    if (pewaktuAkhirGeserManualRef.current !== null) {
      window.clearTimeout(pewaktuAkhirGeserManualRef.current);
    }
    pewaktuAkhirGeserManualRef.current = window.setTimeout(
      finalisasiGeserManual,
      JEDA_AKHIR_GESER_MANUAL_MS
    );
  }

  function akhiriGeserManual(pointerId?: number) {
    if (!sedangGeserManualRef.current) {
      return;
    }
    if (
      pointerId !== undefined &&
      pointerManualRef.current !== null &&
      pointerId !== pointerManualRef.current
    ) {
      return;
    }
    pointerManualRef.current = null;
    sinkronkanIndeksDariPosisi();
    jadwalkanAkhirGeserManual();
  }

  function tanganiPointerTurun(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) {
      return;
    }
    mulaiGeserManual(event.pointerId);
  }

  function tanganiRodaGeser(event: WheelEvent<HTMLDivElement>) {
    const horizontal = Math.abs(event.deltaX);
    const vertikal = Math.abs(event.deltaY);
    if (horizontal < AMBANG_RODA_HORIZONTAL || horizontal <= vertikal) {
      return;
    }
    if (!sedangGeserManualRef.current) {
      mulaiGeserManual();
    }
    jadwalkanAkhirGeserManual();
  }

  function tanganiGeser() {
    const trek = trekRef.current;
    if (!trek || trek.clientWidth === 0) {
      return;
    }
    const tujuanProgramatis = tujuanGeserProgramatisRef.current;
    if (tujuanProgramatis !== null) {
      if (Math.abs(trek.scrollLeft - tujuanProgramatis) <= 2) {
        akhiriGeserProgramatis(tujuanProgramatis);
      } else {
        jadwalkanBatasWaktuGeserProgramatis();
      }
      return;
    }
    waktuGeserTerakhirRef.current = Date.now();
    sinkronkanIndeksDariPosisi();
    if (sedangGeserManualRef.current) {
      if (pewaktuAkhirGeserManualRef.current !== null) {
        jadwalkanAkhirGeserManual();
      }
    } else if (!sentuhAktifRef.current) {
      jadwalkanSnapGeser();
    }
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Banner pilihan MyRepublic"
      className={styles["section-banner"]}
      onKeyDown={tanganiTombol}
      onMouseEnter={() => setSedangHover(true)}
      onMouseLeave={() => setSedangHover(false)}
      onFocus={() => setSedangFokus(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setSedangFokus(false);
        }
      }}
    >
      <div className={styles["wadah-banner"]}>
        <div
          ref={trekRef}
          className={styles["trek-banner"]}
          onScroll={tanganiGeser}
          onPointerDown={tanganiPointerTurun}
          onPointerUp={(event) => akhiriGeserManual(event.pointerId)}
          onPointerCancel={(event) => akhiriGeserManual(event.pointerId)}
          onLostPointerCapture={(event) => akhiriGeserManual(event.pointerId)}
          onWheel={tanganiRodaGeser}
          onTouchStart={(event: TouchEvent<HTMLDivElement>) => {
            sentuhAktifRef.current = event.touches.length > 0;
            batalkanPewaktuSnapGeser();
          }}
          onTouchEnd={(event: TouchEvent<HTMLDivElement>) => {
            sentuhAktifRef.current = event.touches.length > 0;
            if (!sentuhAktifRef.current) {
              if (sedangGeserManualRef.current) {
                akhiriGeserManual();
              } else {
                jadwalkanSnapGeser();
              }
            }
          }}
          onTouchCancel={(event: TouchEvent<HTMLDivElement>) => {
            sentuhAktifRef.current = event.touches.length > 0;
            if (!sentuhAktifRef.current) {
              if (sedangGeserManualRef.current) {
                akhiriGeserManual();
              } else {
                jadwalkanSnapGeser();
              }
            }
          }}
        >
          {bannerTerbit.map((banner, indeks) => {
            const aktif = indeks === indeksAman;
            const tetangga =
              Math.abs(indeks - indeksAman) <= 1 ||
              (indeksAman === 0 && indeks === bannerTerbit.length - 1) ||
              (indeksAman === bannerTerbit.length - 1 && indeks === 0);
            const isi: ReactNode =
              aktif || (tetangga && tetanggaSiap) ? (
                <GambarKonten
                  gambarUrl={banner.gambar_url}
                  alt={banner.alt}
                  judul={banner.judul}
                  kategori="banner"
                  labelKategori="Promo Pilihan"
                  sublabel="Lihat penawaran"
                  rasio="banner"
                  prioritas={aktif && indeks === 0}
                  muatSegera={aktif}
                  sizes="(max-width: 768px) 100vw, 1212px"
                  kualitas={65}
                />
              ) : null;
            const kelasSlide = styles["slide-banner"];
            const labelSlide = `${indeks + 1} dari ${bannerTerbit.length}: ${banner.judul}`;
            const tautanValid = isTautanTujuanBannerValid(banner.tautan_tujuan);
            const tautanInternal = tautanValid;
            const tujuanInternal = banner.tautan_tujuan;

            return (
              <article
                key={banner.slug}
                aria-roledescription="slide"
                aria-label={labelSlide}
                aria-hidden={!aktif}
                className={kelasSlide}
              >
                {tautanInternal ? (
                  <Link
                    ref={(elemen) => {
                      tautanSlideRef.current[indeks] = elemen;
                    }}
                    href={tujuanInternal}
                    tabIndex={aktif ? 0 : -1}
                    className={styles["tautan-banner"]}
                  >
                    {isi}
                  </Link>
                ) : (
                  <span className={styles["tautan-banner"]}>{isi}</span>
                )}
              </article>
            );
          })}
        </div>

        {bannerTerbit.length > 1 ? (
          <>
            <button
              type="button"
              aria-label="Banner sebelumnya"
              onClick={() => pindahKe(indeksAman - 1)}
              className="absolute bottom-0.5 left-0 z-10 inline-flex size-11 items-center justify-center rounded-full border border-border-light bg-base-white text-rds-primary-200 transition hover:bg-primary hover:text-base-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light active:scale-95 motion-reduce:transition-none md:top-[calc((100%-48px)/2)] md:bottom-auto md:left-1 md:-translate-y-1/2 md:shadow-sm md:hover:bg-primary md:hover:text-base-white"
            >
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Banner berikutnya"
              onClick={() => pindahKe(indeksAman + 1)}
              className="absolute right-14 bottom-0.5 z-10 inline-flex size-11 items-center justify-center rounded-full border border-border-light bg-base-white text-rds-primary-200 transition hover:bg-primary hover:text-base-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light active:scale-95 motion-reduce:transition-none md:top-[calc((100%-48px)/2)] md:right-1 md:bottom-auto md:-translate-y-1/2 md:shadow-sm md:hover:bg-primary md:hover:text-base-white"
            >
              <ChevronRight size={20} aria-hidden="true" />
            </button>
            <div
              ref={stripDotRef}
              role="group"
              aria-label="Pilih banner"
              className="absolute right-[6.5rem] bottom-0 left-12 z-10 flex overflow-x-auto overscroll-x-contain scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden motion-reduce:scroll-auto md:right-auto md:left-1/2 md:w-fit md:max-w-[calc(100%-7rem)] md:-translate-x-1/2"
            >
              {bannerTerbit.map((banner, indeks) => (
                <button
                  key={banner.slug}
                  ref={(elemen) => {
                    dotRef.current[indeks] = elemen;
                  }}
                  type="button"
                  tabIndex={indeks === indeksAman ? 0 : -1}
                  aria-label={`Tampilkan banner ${indeks + 1}: ${banner.judul}`}
                  aria-current={indeks === indeksAman ? "true" : undefined}
                  onClick={() => pindahKe(indeks)}
                  onKeyDown={(event) => {
                    if (
                      event.key === "ArrowLeft" ||
                      event.key === "ArrowRight" ||
                      event.key === "Home" ||
                      event.key === "End"
                    ) {
                      const tujuan =
                        event.key === "Home"
                          ? 0
                          : event.key === "End"
                            ? bannerTerbit.length - 1
                            : (indeks +
                                (event.key === "ArrowRight" ? 1 : -1) +
                                bannerTerbit.length) %
                              bannerTerbit.length;
                      requestAnimationFrame(() => dotRef.current[tujuan]?.focus());
                    }
                  }}
                  className="group inline-flex h-11 min-w-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
                >
                  <span
                    aria-hidden="true"
                    className={
                      indeks === indeksAman
                        ? "h-2 w-6 rounded-full bg-rds-primary-200 ring-1 ring-black/40 shadow-sm transition-all motion-reduce:transition-none"
                        : "h-2 w-2 rounded-full bg-rds-primary-200/30 ring-1 ring-black/40 shadow-sm transition-all group-hover:bg-rds-primary-200/60 motion-reduce:transition-none "
                    }
                  />
                </button>
              ))}
            </div>
            {gerakDikurangiAktif ? null : (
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
            )}
            <p
              className="sr-only"
              aria-live={dijedaManual || sedangFokus || gerakDikurangiAktif ? "polite" : "off"}
            >
              Banner {indeksAman + 1} dari {bannerTerbit.length}: {bannerTerbit[indeksAman].judul}
            </p>
          </>
        ) : null}
      </div>
    </section>
  );
}
