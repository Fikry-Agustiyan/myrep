"use client";

import { useCallback, useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PropsGeserRail {
  children: ReactNode;
  label?: string;
  labelKiri?: string;
  labelKanan?: string;
}

const KELAS_PANAH =
  "absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border-light bg-base-white/90 text-rds-primary-200 shadow-sm backdrop-blur-sm transition hover:bg-rds-primary-200 hover:text-base-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light active:scale-95 disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none sm:inline-flex";

export function GeserRail({
  children,
  label = "Daftar platform streaming OTT",
  labelKiri = "Geser daftar OTT ke kiri",
  labelKanan = "Geser daftar OTT ke kanan",
}: PropsGeserRail) {
  const [viewportRef, emblaApi] = useEmblaCarousel({
    align: "start",
    containScroll: "trimSnaps",
    dragFree: false,
    duration: 22,
    skipSnaps: true,
  });
  const [bisaKiri, setBisaKiri] = useState(false);
  const [bisaKanan, setBisaKanan] = useState(true);

  const perbaruiPanah = useCallback(() => {
    if (!emblaApi) return;
    setBisaKiri(emblaApi.canScrollPrev());
    setBisaKanan(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on("init", perbaruiPanah);
    emblaApi.on("select", perbaruiPanah);
    emblaApi.on("reInit", perbaruiPanah);
    emblaApi.on("scroll", perbaruiPanah);
    return () => {
      emblaApi.off("init", perbaruiPanah);
      emblaApi.off("select", perbaruiPanah);
      emblaApi.off("reInit", perbaruiPanah);
      emblaApi.off("scroll", perbaruiPanah);
    };
  }, [emblaApi, perbaruiPanah]);

  function geser(arah: -1 | 1) {
    if (!emblaApi) return;
    const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (arah === -1) emblaApi.scrollPrev(kurangiGerak);
    else emblaApi.scrollNext(kurangiGerak);
  }

  function tanganiTombol(event: KeyboardEvent<HTMLDivElement>) {
    if (!emblaApi || event.target !== event.currentTarget) return;
    const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      emblaApi.scrollPrev(kurangiGerak);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      emblaApi.scrollNext(kurangiGerak);
    } else if (event.key === "Home") {
      event.preventDefault();
      emblaApi.scrollTo(0, kurangiGerak);
    } else if (event.key === "End") {
      event.preventDefault();
      emblaApi.scrollTo(emblaApi.scrollSnapList().length - 1, kurangiGerak);
    }
  }

  return (
    <div className="relative min-w-0 max-w-full overflow-x-clip">
      <button
        type="button"
        aria-label={labelKiri}
        disabled={!bisaKiri}
        onClick={() => geser(-1)}
        className={`${KELAS_PANAH} left-0`}
      >
        <ChevronLeft size={18} aria-hidden="true" />
      </button>
      <div className="sm:px-14">
        <div
          ref={viewportRef}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label={label}
          aria-keyshortcuts="ArrowLeft ArrowRight Home End"
          onKeyDown={tanganiTombol}
          className="max-w-full overflow-hidden py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
        >
          <div className="flex touch-pan-y gap-4">{children}</div>
        </div>
      </div>
      <button
        type="button"
        aria-label={labelKanan}
        disabled={!bisaKanan}
        onClick={() => geser(1)}
        className={`${KELAS_PANAH} right-0`}
      >
        <ChevronRight size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
