"use client";

import { useState } from "react";
import {
  GAMBAR_CADANGAN_RESMI,
  gambarLokalCadangan,
  sumberGambarLangsung,
} from "@/lib/katalog/gambar-resmi";
import { useDekatViewport } from "@/components/gambar-konten/gambar-konten";

interface PropsGambarResmi {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
  loading?: "lazy" | "eager";
  onGagal?: () => void;
}

export function GambarResmi({
  src,
  alt,
  width,
  height,
  className,
  loading = "lazy",
  onGagal,
}: PropsGambarResmi) {
  const [sumber, setSumber] = useState(() =>
    src.startsWith("/images/") ? src : (sumberGambarLangsung(src) ?? src)
  );
  const [rusak, setRusak] = useState(false);
  const { wadahRef, dekat } = useDekatViewport<HTMLImageElement>(loading !== "eager");
  const tanganiGagal = () => {
    const lokal = gambarLokalCadangan(src);
    const cadangan = GAMBAR_CADANGAN_RESMI[src];
    if (lokal && sumber !== lokal) {
      setSumber(lokal);
    } else if (cadangan && sumber !== cadangan) {
      setSumber(cadangan);
    } else {
      setRusak(true);
      onGagal?.();
    }
  };
  if (rusak) return null;
  return (
    <img
      ref={wadahRef}
      src={dekat ? sumber : undefined}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      className={className}
      onError={tanganiGagal}
    />
  );
}
