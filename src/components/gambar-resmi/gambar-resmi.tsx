"use client";

import { useState } from "react";
import { GAMBAR_CADANGAN_RESMI, sumberGambarLangsung } from "@/lib/katalog/gambar-resmi";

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
  const [sumber, setSumber] = useState(() => sumberGambarLangsung(src) ?? src);
  const [rusak, setRusak] = useState(false);
  const tanganiGagal = () => {
    const cadangan = GAMBAR_CADANGAN_RESMI[src];
    if (cadangan && sumber !== cadangan) {
      setSumber(cadangan);
    } else {
      setRusak(true);
      onGagal?.();
    }
  };
  if (rusak) return null;
  return (
    <img
      src={sumber}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      className={className}
      ref={(elemen) => {
        if (elemen?.complete && elemen.naturalWidth === 0) {
          tanganiGagal();
        }
      }}
      onError={tanganiGagal}
    />
  );
}
