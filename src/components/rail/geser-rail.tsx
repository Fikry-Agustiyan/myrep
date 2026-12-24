"use client";

import { useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PropsGeserRail {
  children: ReactNode;
  label?: string;
  labelKiri?: string;
  labelKanan?: string;
}

const KELAS_PANAH =
  "absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border border-border-light bg-base-white/90 text-rds-primary-200 shadow-sm backdrop-blur-sm transition hover:bg-rds-primary-200 hover:text-base-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light active:scale-95 motion-reduce:transition-none sm:inline-flex";

export function GeserRail({
  children,
  label = "Daftar platform streaming OTT",
  labelKiri = "Geser daftar OTT ke kiri",
  labelKanan = "Geser daftar OTT ke kanan",
}: PropsGeserRail) {
  const railRef = useRef<HTMLDivElement | null>(null);
  function geserRail(arah: -1 | 1) {
    const kontainer = railRef.current;
    if (!kontainer) return;
    const jarak = Math.round(kontainer.clientWidth * 0.8) * arah;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    kontainer.scrollBy({ left: jarak, behavior: prefersReduced ? "auto" : "smooth" });
  }
  return (
    <div className="relative min-w-0 max-w-full overflow-x-clip">
      <button
        type="button"
        aria-label={labelKiri}
        onClick={() => geserRail(-1)}
        className={`${KELAS_PANAH} left-0`}
      >
        <ChevronLeft size={18} aria-hidden="true" />
      </button>
      <div
        ref={railRef}
        tabIndex={0}
        role="region"
        aria-label={label}
        className="flex max-w-full snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth py-1 [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light motion-reduce:scroll-auto sm:snap-none sm:px-14 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
      <button
        type="button"
        aria-label={labelKanan}
        onClick={() => geserRail(1)}
        className={`${KELAS_PANAH} right-0`}
      >
        <ChevronRight size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
