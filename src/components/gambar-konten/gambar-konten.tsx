"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { isUrlGambarLangsungValid, isUrlStorageMediaProyek } from "@/lib/validasi/url-gambar";
import {
  GAMBAR_CADANGAN_RESMI,
  gambarLokalCadangan,
  sumberGambarLangsung,
} from "@/lib/katalog/gambar-resmi";
import styles from "./gambar-konten.module.css";

export interface PropsGambarKonten {
  gambarUrl: string | null;
  alt: string;
  judul: string;
  kategori: "ott" | "channel" | "promo" | "testimoni" | "banner";
  labelKategori: string;
  sublabel?: string;
  nomorChannel?: number;
  rasio?: "poster" | "kartu" | "persegi" | "banner";
  prioritas?: boolean;
  muatSegera?: boolean;
  sizes?: string;
  kualitas?: number;
}

export function useDekatViewport<T extends HTMLElement = HTMLDivElement>(aktif: boolean) {
  const wadahRef = useRef<T | null>(null);
  const [dekat, setDekat] = useState(!aktif);
  useEffect(() => {
    if (!aktif || dekat) return;
    const wadah = wadahRef.current;
    if (!wadah || typeof IntersectionObserver !== "function") {
      setDekat(true);
      return;
    }
    const pengamat = new IntersectionObserver(
      (entri) => {
        if (entri.some((item) => item.isIntersecting)) setDekat(true);
      },
      { rootMargin: "800px" }
    );
    pengamat.observe(wadah);
    return () => pengamat.disconnect();
  }, [aktif, dekat]);
  return { wadahRef, dekat };
}

export function dekodeLaluTandai(elemen: HTMLImageElement, selesai: () => void) {
  if (typeof elemen.decode === "function") {
    elemen.decode().then(selesai).catch(selesai);
  } else {
    selesai();
  }
}

export function GambarKonten({
  gambarUrl: gambarUrlAwal,
  kategori,
  alt,
  judul,
  labelKategori,
  sublabel,
  nomorChannel,
  rasio = "kartu",
  prioritas = false,
  muatSegera = false,
  sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 480px",
  kualitas,
}: PropsGambarKonten) {
  const gambarUrl = sumberGambarLangsung(gambarUrlAwal);
  const instan = kategori === "banner";
  const [urlGagal, setUrlGagal] = useState<string | null>(null);
  const [urlMuat, setUrlMuat] = useState<string | null>(null);
  const [urlCadangan, setUrlCadangan] = useState<string | null>(null);
  const [gambarUrlSebelumnya, setGambarUrlSebelumnya] = useState(gambarUrl);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const { wadahRef, dekat } = useDekatViewport(!prioritas && !muatSegera && kategori !== "banner");

  if (gambarUrl !== gambarUrlSebelumnya) {
    setGambarUrlSebelumnya(gambarUrl);
    setUrlGagal(null);
    setUrlMuat(null);
    setUrlCadangan(null);
  }

  const gagalMuat = gambarUrl !== null && urlGagal === gambarUrl;
  const urlLokal = gambarLokalCadangan(gambarUrlAwal) ?? gambarLokalCadangan(gambarUrl);
  const cadanganLokal = urlLokal && urlLokal !== gambarUrl ? urlLokal : null;
  const pakaiGambarLokal =
    gambarUrl !== null &&
    !gagalMuat &&
    /^\/images\/[a-z0-9/_-]+\.(webp|png|jpg|jpeg|svg)$/.test(gambarUrl);
  const pakaiSupabaseImage = gambarUrl !== null && !gagalMuat && isUrlStorageMediaProyek(gambarUrl);
  const pakaiGambarSapi =
    gambarUrl !== null &&
    !gagalMuat &&
    gambarUrl.startsWith("https://sapi.myrepublic.net.id/uploads/");
  const pakaiGambarEksternal =
    gambarUrl !== null &&
    !gagalMuat &&
    !pakaiSupabaseImage &&
    !pakaiGambarLokal &&
    isUrlGambarLangsungValid(gambarUrl);

  useEffect(() => {
    const elemen = imgRef.current;
    if (!dekat || !elemen || !gambarUrl) {
      return;
    }
    const tandaiGagal = () => {
      if (cadanganLokal && urlCadangan !== cadanganLokal) {
        setUrlCadangan(cadanganLokal);
      } else {
        setUrlGagal(gambarUrl);
      }
    };
    if (elemen.complete && elemen.naturalWidth === 0) {
      queueMicrotask(tandaiGagal);
      return;
    }
    if (elemen.complete) {
      queueMicrotask(() => dekodeLaluTandai(elemen, () => setUrlMuat(gambarUrl)));
      return;
    }
    elemen.addEventListener("error", tandaiGagal);
    return () => elemen.removeEventListener("error", tandaiGagal);
  }, [dekat, gambarUrl, cadanganLokal, urlCadangan]);

  const kelasRasio =
    rasio === "poster"
      ? styles["rasio-poster"]
      : rasio === "persegi"
        ? styles["rasio-persegi"]
        : rasio === "banner"
          ? styles["rasio-banner"]
          : styles["rasio-kartu"];
  const kelasMedia = `${styles["media-gambar"]} ${rasio === "banner" ? styles["media-banner"] : ""} ${
    kategori === "ott" || kategori === "channel" ? styles["media-logo"] : ""
  } ${kategori === "promo" ? styles["media-promo"] : ""}`;
  const judulTampil = judul.trim() || alt.trim() || labelKategori.trim() || "MyRepublic";
  const labelTampil =
    labelKategori.trim() && labelKategori.trim().toLowerCase() !== judulTampil.toLowerCase()
      ? labelKategori.trim()
      : null;
  const sublabelTampil =
    sublabel?.trim() &&
    sublabel.trim().toLowerCase() !== judulTampil.toLowerCase() &&
    sublabel.trim().toLowerCase() !== labelTampil?.toLowerCase()
      ? sublabel.trim()
      : null;
  const altTampil = alt.trim() || judulTampil;

  return (
    <div
      ref={wadahRef}
      className={`${styles["wadah"]} ${kelasRasio} ${kategori === "promo" ? styles["wadah-promo"] : ""}`}
    >
      {!instan &&
      (pakaiSupabaseImage || pakaiGambarLokal || pakaiGambarEksternal) &&
      urlMuat !== gambarUrl ? (
        <div className={styles["poster-latar"]} aria-hidden="true">
          {labelTampil ? <span className={styles["label-poster"]}>{labelTampil}</span> : null}
          <span className={styles["judul-poster"]}>{judulTampil}</span>
        </div>
      ) : null}
      {dekat &&
      (pakaiSupabaseImage || pakaiGambarSapi || (pakaiGambarLokal && kategori === "banner")) &&
      gambarUrl ? (
        <Image
          src={urlCadangan ?? gambarUrl}
          alt={alt}
          fill
          sizes={sizes}
          quality={kualitas}
          className={kelasMedia}
          style={instan ? undefined : { opacity: prioritas || urlMuat === gambarUrl ? 1 : 0 }}
          draggable={false}
          priority={prioritas}
          fetchPriority={prioritas ? "high" : "low"}
          decoding={prioritas ? "sync" : "async"}
          loading={prioritas || muatSegera ? "eager" : "lazy"}
          onLoad={(event) => dekodeLaluTandai(event.currentTarget, () => setUrlMuat(gambarUrl))}
          onError={() => {
            if (cadanganLokal && urlCadangan !== cadanganLokal) {
              setUrlCadangan(cadanganLokal);
            } else {
              setUrlGagal(gambarUrl);
            }
          }}
        />
      ) : pakaiGambarLokal && gambarUrl ? (
        <img
          ref={imgRef}
          src={dekat ? (urlCadangan ?? gambarUrl) : undefined}
          alt={alt}
          loading={prioritas || muatSegera ? "eager" : "lazy"}
          fetchPriority={prioritas ? "high" : "low"}
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          style={instan ? undefined : { opacity: prioritas || urlMuat === gambarUrl ? 1 : 0 }}
          onLoad={(event) => dekodeLaluTandai(event.currentTarget, () => setUrlMuat(gambarUrl))}
          className={kelasMedia}
          onError={() => {
            const cadangan = GAMBAR_CADANGAN_RESMI[gambarUrl];
            if (cadangan && urlCadangan !== cadangan) {
              setUrlCadangan(cadangan);
            } else {
              setUrlGagal(gambarUrl);
            }
          }}
        />
      ) : pakaiGambarEksternal && gambarUrl ? (
        <img
          ref={imgRef}
          src={dekat ? (urlCadangan ?? gambarUrl) : undefined}
          alt={alt}
          loading={prioritas || muatSegera ? "eager" : "lazy"}
          fetchPriority={prioritas ? "high" : "low"}
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          style={instan ? undefined : { opacity: prioritas || urlMuat === gambarUrl ? 1 : 0 }}
          onLoad={(event) => dekodeLaluTandai(event.currentTarget, () => setUrlMuat(gambarUrl))}
          className={kelasMedia}
          onError={() => {
            if (cadanganLokal && urlCadangan !== cadanganLokal) {
              setUrlCadangan(cadanganLokal);
            } else {
              setUrlGagal(gambarUrl);
            }
          }}
        />
      ) : (
        <div className={styles["poster"]} role="img" aria-label={altTampil}>
          {nomorChannel !== undefined ? (
            <div className={styles["kepala-poster"]} aria-hidden="true">
              <span className={styles["nomor-channel"]} aria-hidden="true">
                {String(nomorChannel).padStart(2, "0")}
              </span>
            </div>
          ) : null}
          <div className={styles["konten-bawah"]} aria-hidden="true">
            {labelTampil ? <span className={styles["label-kategori"]}>{labelTampil}</span> : null}
            <span className={styles["judul-poster"]}>{judulTampil}</span>
            {sublabelTampil ? (
              <span className={styles["sublabel-poster"]}>{sublabelTampil}</span>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
