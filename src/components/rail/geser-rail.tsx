"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";

const GeserRailPenuh = dynamic(
  () => import("./geser-rail-penuh").then((modul) => modul.GeserRailPenuh),
  { ssr: false }
);

export interface PropsGeserRail {
  children: ReactNode;
  label?: string;
  labelKiri?: string;
  labelKanan?: string;
}

export function GeserRail({ children, label, labelKiri, labelKanan }: PropsGeserRail) {
  const [penuh, setPenuh] = useState(false);
  const wadahRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const pewaktu = window.setTimeout(() => setPenuh(true), 8000);
    const wadah = wadahRef.current;
    if (!wadah || typeof IntersectionObserver !== "function") {
      return () => window.clearTimeout(pewaktu);
    }
    const pengamat = new IntersectionObserver(
      (entri) => {
        if (entri.some((item) => item.isIntersecting)) setPenuh(true);
      },
      { rootMargin: "200px" }
    );
    pengamat.observe(wadah);
    return () => {
      window.clearTimeout(pewaktu);
      pengamat.disconnect();
    };
  }, []);

  if (penuh) {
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
