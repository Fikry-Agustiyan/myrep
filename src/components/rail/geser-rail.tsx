"use client";

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";

export interface PropsGeserRail {
  children: ReactNode;
  label?: string;
  labelKiri?: string;
  labelKanan?: string;
}

export function GeserRail({
  children,
  label = "Daftar platform streaming OTT",
  labelKiri,
  labelKanan,
}: PropsGeserRail) {
  const [GeserRailPenuh, setGeserRailPenuh] = useState<ComponentType<PropsGeserRail> | null>(null);
  const wadahRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let aktif = true;
    const muatPenuh = () => {
      import("./geser-rail-penuh").then((modul) => {
        if (aktif) setGeserRailPenuh(() => modul.GeserRailPenuh);
      });
    };
    const pewaktu = window.setTimeout(muatPenuh, 8000);
    const wadah = wadahRef.current;
    if (!wadah || typeof IntersectionObserver !== "function") {
      return () => {
        aktif = false;
        window.clearTimeout(pewaktu);
      };
    }
    const pengamat = new IntersectionObserver(
      (entri) => {
        if (entri.some((item) => item.isIntersecting)) muatPenuh();
      },
      { rootMargin: "200px" }
    );
    pengamat.observe(wadah);
    return () => {
      aktif = false;
      window.clearTimeout(pewaktu);
      pengamat.disconnect();
    };
  }, []);

  if (GeserRailPenuh) {
    return (
      <GeserRailPenuh label={label} labelKiri={labelKiri} labelKanan={labelKanan}>
        {children}
      </GeserRailPenuh>
    );
  }

  return (
    <div ref={wadahRef} className="relative min-w-0 max-w-full overflow-x-clip">
      <span
        aria-hidden="true"
        className="absolute top-1/2 left-0 z-10 hidden size-11 -translate-y-1/2 sm:inline-flex"
      />
      <div className="sm:px-14">
        <div
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label={label}
          className="max-w-full overflow-hidden py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
        >
          <div className="flex touch-pan-y gap-4">{children}</div>
        </div>
      </div>
      <span
        aria-hidden="true"
        className="absolute top-1/2 right-0 z-10 hidden size-11 -translate-y-1/2 sm:inline-flex"
      />
    </div>
  );
}
