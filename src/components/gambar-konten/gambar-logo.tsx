import Image from "next/image";
import { isUrlGambarLangsungValid, isUrlStorageMediaProyek } from "@/lib/validasi/url-dan-formulir";
import { sumberGambarLangsung } from "@/lib/katalog/gambar-resmi";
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
  nomorChannel,
  rasio = "kartu",
}: PropsGambarLogo) {
  const gambarUrl = sumberGambarLangsung(awal);
  const lokal =
    gambarUrl !== null && /^\/images\/[a-z0-9/_-]+\.(webp|png|jpg|jpeg|svg)$/.test(gambarUrl);
  const supabase = gambarUrl !== null && isUrlStorageMediaProyek(gambarUrl);
  const valid = gambarUrl !== null && (lokal || supabase || isUrlGambarLangsungValid(gambarUrl));
  const kelasRasio = rasio === "poster" ? styles["rasio-poster"] : styles["rasio-kartu"];
  const kelasMedia = `${styles["media-gambar"]} ${styles["media-logo"]} ${styles["media-logo-tumpuk"]}`;
  return (
    <div className={`${styles["wadah"]} ${kelasRasio}`}>
      <div className={styles["poster"]} aria-hidden="true">
        {nomorChannel !== undefined ? (
          <div className={styles["kepala-poster"]}>
            <span className={styles["nomor-channel"]}>{String(nomorChannel).padStart(2, "0")}</span>
          </div>
        ) : null}
        <div className={styles["konten-bawah"]}>
          <span className={styles["label-kategori"]}>{labelKategori}</span>
          <span className={styles["judul-poster"]}>{judul}</span>
        </div>
      </div>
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
          />
        )
      ) : null}
    </div>
  );
}
