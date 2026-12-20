"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { isUrlGambarLangsungValid, isUrlStorageMediaProyek } from "@/lib/validasi/url-dan-formulir";
import styles from "./gambar-konten.module.css";

export interface PropsGambarKonten {
  gambarUrl: string | null;
  alt: string;
  judul: string;
  kategori: "ott" | "channel" | "artikel" | "promo" | "testimoni" | "banner";
  labelKategori: string;
  sublabel?: string;
  nomorChannel?: number;
  rasio?: "poster" | "kartu" | "persegi" | "banner";
  prioritas?: boolean;
  sizes?: string;
}

function buatInisial(judul: string): string {
  const kata = judul.trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) {
    return "MR";
  }
  if (kata.length === 1) {
    return kata[0].slice(0, 2).toUpperCase();
  }
  return `${kata[0][0] ?? ""}${kata[1][0] ?? ""}`.toUpperCase();
}

export function GambarKonten({
  gambarUrl,
  alt,
  judul,
  kategori,
  labelKategori,
  sublabel,
  nomorChannel,
  rasio = "kartu",
  prioritas = false,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 480px",
}: PropsGambarKonten) {
  const [urlGagal, setUrlGagal] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const gagalMuat = gambarUrl !== null && urlGagal === gambarUrl;
  const pakaiSupabaseImage = gambarUrl !== null && !gagalMuat && isUrlStorageMediaProyek(gambarUrl);
  const pakaiGambarEksternal =
    gambarUrl !== null && !gagalMuat && !pakaiSupabaseImage && isUrlGambarLangsungValid(gambarUrl);

  useEffect(() => {
    const elemen = imgRef.current;
    if (elemen && elemen.complete && elemen.naturalWidth === 0 && gambarUrl) {
      queueMicrotask(() => {
        setUrlGagal(gambarUrl);
      });
    }
  }, [gambarUrl]);

  const kelasRasio =
    rasio === "poster"
      ? styles["rasio-poster"]
      : rasio === "persegi"
        ? styles["rasio-persegi"]
        : rasio === "banner"
          ? styles["rasio-banner"]
          : styles["rasio-kartu"];
  const kelasMedia = `${styles["media-gambar"]} ${rasio === "banner" ? styles["media-banner"] : ""}`;

  const kelasKategori = styles[`kategori-${kategori}`];

  return (
    <div className={`${styles["wadah"]} ${kelasRasio}`}>
      {pakaiSupabaseImage && gambarUrl ? (
        <Image
          src={gambarUrl}
          alt={alt}
          fill
          sizes={sizes}
          className={kelasMedia}
          draggable={false}
          priority={prioritas}
          onError={() => setUrlGagal(gambarUrl)}
        />
      ) : pakaiGambarEksternal && gambarUrl ? (
        <img
          ref={imgRef}
          src={gambarUrl}
          alt={alt}
          loading={prioritas ? "eager" : "lazy"}
          fetchPriority={prioritas ? "high" : "auto"}
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          className={kelasMedia}
          onError={() => setUrlGagal(gambarUrl)}
        />
      ) : (
        <div className={`${styles["poster"]} ${kelasKategori}`} role="img" aria-label={alt}>
          <div className={styles["kepala-poster"]}>
            {nomorChannel !== undefined ? (
              <span className={styles["nomor-channel"]} aria-hidden="true">
                {String(nomorChannel).padStart(2, "0")}
              </span>
            ) : (
              <span className={styles["inisial-besar"]} aria-hidden="true">
                {buatInisial(judul)}
              </span>
            )}
          </div>
          <div className={styles["konten-bawah"]}>
            <span className={styles["label-kategori"]}>{labelKategori}</span>
            <span className={styles["judul-poster"]}>{judul}</span>
            {sublabel ? <span className={styles["sublabel-poster"]}>{sublabel}</span> : null}
          </div>
        </div>
      )}
    </div>
  );
}
