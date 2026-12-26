"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, type ReactNode } from "react";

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

  useEffect(() => {
    const pewaktu = window.setTimeout(() => setPenuh(true), 3000);
    return () => window.clearTimeout(pewaktu);
  }, []);

  if (penuh) {
    return (
      <GeserRailPenuh label={label} labelKiri={labelKiri} labelKanan={labelKanan}>
        {children}
      </GeserRailPenuh>
    );
  }

  return (
    <div className="relative min-w-0 max-w-full overflow-x-clip">
      <div className="sm:px-14">
        <div
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label={label}
          className="max-w-full overflow-x-auto py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
        >
          <div className="flex touch-pan-y gap-4">{children}</div>
        </div>
      </div>
    </div>
  );
}
