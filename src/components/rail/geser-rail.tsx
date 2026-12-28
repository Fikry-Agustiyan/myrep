"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import type { EmblaCarouselType } from "embla-carousel";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PropsGeserRail {
  children: ReactNode;
  label?: string;
  labelKiri?: string;
  labelKanan?: string;
}

const KELAS_PANAH =
  "absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border-light bg-base-white/90 text-rds-primary-200 shadow-sm backdrop-blur-sm transition hover:bg-rds-primary-200 hover:text-base-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light active:scale-95 aria-disabled:cursor-not-allowed aria-disabled:opacity-40 motion-reduce:transition-none sm:inline-flex";

const SELEKTOR_DAPAT_FOKUS =
  "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]";

export function GeserRail({
  children,
  label = "Daftar platform streaming OTT",
  labelKiri = "Geser daftar OTT ke kiri",
  labelKanan = "Geser daftar OTT ke kanan",
}: PropsGeserRail) {
  const [emblaApi, setEmblaApi] = useState<EmblaCarouselType | null>(null);
  const [bisaKiri, setBisaKiri] = useState(false);
  const [bisaKanan, setBisaKanan] = useState(true);
  const refViewport = useRef<HTMLDivElement | null>(null);
  const refWadahSlide = useRef<HTMLDivElement | null>(null);

  const pasangRefViewport = useCallback((elemen: HTMLDivElement | null) => {
    refViewport.current = elemen;
  }, []);

  useEffect(() => {
    let aktif = true;
    let api: EmblaCarouselType | null = null;
    const muat = () => {
      import("embla-carousel").then((modul) => {
        if (!aktif || !refViewport.current || api) return;
        api = modul.default(refViewport.current, {
          align: "start",
          containScroll: "trimSnaps",
          dragFree: false,
          duration: 22,
          skipSnaps: true,
        });
        setEmblaApi(api);
      });
    };
    const pewaktu = window.setTimeout(muat, 4000);
    const wadah = refViewport.current;
    let pengamat: IntersectionObserver | null = null;
    if (wadah && typeof IntersectionObserver === "function") {
      pengamat = new IntersectionObserver(
        (entri) => {
          if (entri.some((item) => item.isIntersecting)) muat();
        },
        { rootMargin: "800px" }
      );
      pengamat.observe(wadah);
    }
    return () => {
      aktif = false;
      window.clearTimeout(pewaktu);
      pengamat?.disconnect();
      api?.destroy();
    };
  }, []);

  const sinkronkanSlideTerlihat = useCallback(() => {
    if (!emblaApi || !refWadahSlide.current || typeof emblaApi.slidesInView !== "function") return;
    const indeksTerlihat = new Set(emblaApi.slidesInView());
    Array.from(refWadahSlide.current.children).forEach((slide, indeks) => {
      if (!(slide instanceof HTMLElement)) return;
      const terlihat = indeksTerlihat.size === 0 || indeksTerlihat.has(indeks);
      const elemenDapatFokus = Array.from(
        slide.querySelectorAll<HTMLElement>(SELEKTOR_DAPAT_FOKUS)
      );
      if (terlihat) {
        slide.inert = false;
        slide.removeAttribute("aria-hidden");
        elemenDapatFokus.forEach((elemen) => {
          const tabindexAsli = elemen.dataset.tabindexAsli;
          if (tabindexAsli !== undefined) {
            if (tabindexAsli === "") elemen.removeAttribute("tabindex");
            else elemen.setAttribute("tabindex", tabindexAsli);
            delete elemen.dataset.tabindexAsli;
          }
        });
        return;
      }
      if (slide.contains(document.activeElement)) {
        refViewport.current?.focus({ preventScroll: true });
      }
      elemenDapatFokus.forEach((elemen) => {
        if (elemen.dataset.tabindexAsli === undefined) {
          elemen.dataset.tabindexAsli = elemen.getAttribute("tabindex") ?? "";
        }
        elemen.setAttribute("tabindex", "-1");
      });
      slide.inert = true;
      slide.setAttribute("aria-hidden", "true");
    });
  }, [emblaApi]);

  const perbaruiPanah = useCallback(() => {
    if (!emblaApi) return;
    setBisaKiri(emblaApi.canScrollPrev());
    setBisaKanan(emblaApi.canScrollNext());
    sinkronkanSlideTerlihat();
  }, [emblaApi, sinkronkanSlideTerlihat]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on("init", perbaruiPanah);
    emblaApi.on("select", perbaruiPanah);
    emblaApi.on("reInit", perbaruiPanah);
    emblaApi.on("scroll", perbaruiPanah);
    emblaApi.on("settle", perbaruiPanah);
    return () => {
      emblaApi.off("init", perbaruiPanah);
      emblaApi.off("select", perbaruiPanah);
      emblaApi.off("reInit", perbaruiPanah);
      emblaApi.off("scroll", perbaruiPanah);
      emblaApi.off("settle", perbaruiPanah);
    };
  }, [emblaApi, perbaruiPanah]);

  useEffect(() => {
    sinkronkanSlideTerlihat();
  }, [children, sinkronkanSlideTerlihat]);

  const sinkronkanPanahFallback = useCallback(() => {
    const wadah = refViewport.current;
    if (!wadah) return;
    setBisaKiri(wadah.scrollLeft > 1);
    setBisaKanan(wadah.scrollLeft + wadah.clientWidth < wadah.scrollWidth - 1);
  }, []);

  useEffect(() => {
    if (emblaApi) return;
    sinkronkanPanahFallback();
    window.addEventListener("resize", sinkronkanPanahFallback);
    return () => window.removeEventListener("resize", sinkronkanPanahFallback);
  }, [emblaApi, children, sinkronkanPanahFallback]);

  function geser(arah: -1 | 1) {
    if (!emblaApi) {
      if ((arah === -1 && !bisaKiri) || (arah === 1 && !bisaKanan)) return;
      const wadah = refViewport.current;
      if (wadah && typeof wadah.scrollBy === "function") {
        const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        wadah.scrollBy({
          left: arah * wadah.clientWidth * 0.8,
          behavior: kurangiGerak ? "auto" : "smooth",
        });
      }
      return;
    }
    if ((arah === -1 && !bisaKiri) || (arah === 1 && !bisaKanan)) return;
    const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (arah === -1) emblaApi.scrollPrev(kurangiGerak);
    else emblaApi.scrollNext(kurangiGerak);
  }

  function tanganiTombol(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (!emblaApi) {
      const wadah = refViewport.current;
      if (!wadah || typeof wadah.scrollBy !== "function") return;
      const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const perilaku = kurangiGerak ? "auto" : "smooth";
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        wadah.scrollBy({
          left: (event.key === "ArrowLeft" ? -1 : 1) * wadah.clientWidth * 0.8,
          behavior: perilaku,
        });
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        wadah.scrollTo({
          left: event.key === "Home" ? 0 : wadah.scrollWidth,
          behavior: perilaku,
        });
      }
      return;
    }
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
        aria-disabled={!bisaKiri || undefined}
        onClick={() => geser(-1)}
        className={`${KELAS_PANAH} left-0`}
      >
        <ChevronLeft size={18} aria-hidden="true" />
      </button>
      <div className="sm:px-14">
        <div
          ref={pasangRefViewport}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label={label}
          aria-keyshortcuts="ArrowLeft ArrowRight Home End"
          onKeyDown={tanganiTombol}
          onScroll={emblaApi ? undefined : sinkronkanPanahFallback}
          className={`max-w-full py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light ${emblaApi ? "overflow-hidden" : "snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"}`}
        >
          <div
            ref={refWadahSlide}
            className={`flex gap-4 ${emblaApi ? "[touch-action:pan-y_pinch-zoom]" : "[touch-action:pan-x_pan-y_pinch-zoom] [&>*]:snap-start"}`}
          >
            {children}
          </div>
        </div>
      </div>
      <button
        type="button"
        aria-label={labelKanan}
        aria-disabled={!bisaKanan || undefined}
        onClick={() => geser(1)}
        className={`${KELAS_PANAH} right-0`}
      >
        <ChevronRight size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
