"use client";

import { useState } from "react";
import { GambarResmi } from "@/components/gambar-resmi/gambar-resmi";
import { DAFTAR_PENGHARGAAN } from "@/lib/katalog/gambar-resmi";
import styles from "./strip-penghargaan.module.css";

const LOGO_PUTIH_KOSONG = new Set([
  "/images/penghargaan/excellent-service-experience-award-2024.webp",
  "/images/penghargaan/indonesia-brand-champion-2024.webp",
  "/images/penghargaan/indonesia-digital-popular-brand-award.webp",
  "/images/penghargaan/digital-user-experience-award.webp",
  "/images/bantuan/morarepublic.webp",
]);

export function StripPenghargaan() {
  const [tanpaLogo, setTanpaLogo] = useState<ReadonlySet<string>>(new Set());
  const daftarBerlogo = DAFTAR_PENGHARGAAN.filter(
    (item) => !LOGO_PUTIH_KOSONG.has(item.gambar) && !tanpaLogo.has(item.gambar)
  );

  if (daftarBerlogo.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="judul-penghargaan" className={styles["section-penghargaan"]}>
      <div className={styles["wadah"]}>
        <h2 id="judul-penghargaan" className={styles["judul"]}>
          Penghargaan & Sertifikasi
        </h2>
        <ul className={styles["grid"]}>
          {daftarBerlogo.map((item) => (
            <li key={item.gambar} className={styles["kartu"]}>
              <GambarResmi
                src={item.gambar}
                alt={item.nama}
                width={180}
                height={120}
                loading="eager"
                className={styles["gambar"]}
                onGagal={() => setTanpaLogo((sebelum) => new Set(sebelum).add(item.gambar))}
              />
              <span className={styles["nama"]}>{item.nama}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
