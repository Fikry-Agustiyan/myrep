"use client";

import Image from "next/image";
import { useState } from "react";
import { isUrlGambarLangsungValid, isUrlStorageMediaProyek } from "@/lib/validasi/url-dan-formulir";
import { sumberGambarLangsung } from "@/lib/katalog/gambar-resmi";
import { dekodeLaluTandai } from "./gambar-konten";
import styles from "./gambar-konten.module.css";

interface PropsGambarLogo {
  gambarUrl: string | null;
  alt: string;
  judul: string;
  labelKategori: string;
  nomorChannel?: number;
  rasio?: "poster" | "kartu";
}

export function GambarLogo({
  gambarUrl: awal,
  alt,
  judul,
  labelKategori,
  rasio = "kartu",
}: PropsGambarLogo) {
  const gambarUrl = sumberGambarLangsung(awal);
  const [urlMuat, setUrlMuat] = useState<string | null>(null);
  const lokal =
    gambarUrl !== null && /^\/images\/[a-z0-9/_-]+\.(webp|png|jpg|jpeg|svg)$/.test(gambarUrl);
  const supabase = gambarUrl !== null && isUrlStorageMediaProyek(gambarUrl);
  const valid = gambarUrl !== null && (lokal || supabase || isUrlGambarLangsungValid(gambarUrl));
  const kelasRasio = rasio === "poster" ? styles["rasio-poster"] : styles["rasio-kartu"];
  const kelasMedia = `${styles["media-gambar"]} ${styles["media-logo"]} ${styles["media-logo-tumpuk"]}`;
  const gaya = { opacity: urlMuat === gambarUrl ? 1 : 0 };
  return (
    <div
      className={`${styles["wadah"]} ${kelasRasio}`}
      {...(!valid ? { role: "img", "aria-label": alt } : {})}
    >
      {urlMuat !== gambarUrl ? (
        <div className={styles["poster-latar"]} aria-hidden="true">
          <span className={styles["label-poster"]}>{labelKategori}</span>
          <span className={styles["judul-poster"]}>{judul}</span>
        </div>
      ) : null}
      {valid && gambarUrl ? (
        supabase ? (
          <Image
            src={gambarUrl}
            alt={alt}
            fill
            sizes="(max-width: 640px) 40vw, 200px"
            loading="lazy"
            fetchPriority="low"
            draggable={false}
            className={kelasMedia}
            style={gaya}
            onLoad={(event) => dekodeLaluTandai(event.currentTarget, () => setUrlMuat(gambarUrl))}
          />
        ) : (
          <img
            src={gambarUrl}
            alt={alt}
            loading="lazy"
            fetchPriority="low"
            decoding="async"
            referrerPolicy="no-referrer"
            draggable={false}
            className={kelasMedia}
            style={gaya}
            ref={(elemen) => {
              if (elemen?.complete && elemen.naturalWidth > 0 && urlMuat !== gambarUrl) {
                dekodeLaluTandai(elemen, () => setUrlMuat(gambarUrl));
              }
            }}
            onLoad={(event) => dekodeLaluTandai(event.currentTarget, () => setUrlMuat(gambarUrl))}
          />
        )
      ) : null}
    </div>
  );
}
