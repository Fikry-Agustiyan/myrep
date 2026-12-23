"use client";

import { useRef, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import styles from "./rail-ott.module.css";

export function GeserRail({ children }: { children: ReactNode }) {
  const railRef = useRef<HTMLDivElement | null>(null);
  function geserRail(arah: -1 | 1) {
    const kontainer = railRef.current;
    if (!kontainer) return;
    const jarak = Math.round(kontainer.clientWidth * 0.8) * arah;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    kontainer.scrollBy({ left: jarak, behavior: prefersReduced ? "auto" : "smooth" });
  }
  return (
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
        {children}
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
  );
}
