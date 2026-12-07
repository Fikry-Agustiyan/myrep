"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "./gambar-konten.module.css";

export interface PropsGambarKonten {
  gambarUrl: string | null;
  alt: string;
  judul: string;
  kategori: "ott" | "channel" | "artikel" | "promo" | "testimoni";
  labelKategori: string;
  sublabel?: string;
  nomorChannel?: number;
  rasio?: "poster" | "kartu" | "persegi";
}

function cekUrlSupabaseMedia(rawUrl: string): boolean {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    return false;
  }
  try {
    const target = new URL(rawUrl);
    const sumber = new URL(supabaseUrl);
    return (
      target.protocol === "https:" &&
      target.hostname === sumber.hostname &&
      target.pathname.startsWith("/storage/v1/object/public/media/")
    );
  } catch {
    return false;
  }
}

function cekUrlHttps(rawUrl: string): boolean {
  try {
    const target = new URL(rawUrl);
    return target.protocol === "https:";
  } catch {
    return false;
  }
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
}: PropsGambarKonten) {
  const [urlGagal, setUrlGagal] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const gagalMuat = gambarUrl !== null && urlGagal === gambarUrl;
  const pakaiSupabaseImage =
    gambarUrl !== null && !gagalMuat && cekUrlSupabaseMedia(gambarUrl);
  const pakaiGambarEksternal =
    gambarUrl !== null && !gagalMuat && !pakaiSupabaseImage && cekUrlHttps(gambarUrl);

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
        : styles["rasio-kartu"];

  const kelasKategori = styles[`kategori-${kategori}`];

  return (
    <div className={`${styles["wadah"]} ${kelasRasio}`}>
      {pakaiSupabaseImage && gambarUrl ? (
        <Image
          src={gambarUrl}
          alt={alt}
          fill
          sizes="(max-width: 640px) 50vw, 240px"
          className={styles["media-gambar"]}
          onError={() => setUrlGagal(gambarUrl)}
        />
      ) : pakaiGambarEksternal && gambarUrl ? (
        <img
          ref={imgRef}
          src={gambarUrl}
          alt={alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className={styles["media-gambar"]}
          onError={() => setUrlGagal(gambarUrl)}
        />
      ) : (
        <div
          className={`${styles["poster"]} ${kelasKategori}`}
          role="img"
          aria-label={alt}
        >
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
            {sublabel ? (
              <span className={styles["sublabel-poster"]}>{sublabel}</span>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
