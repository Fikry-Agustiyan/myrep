"use client";

import { useState } from "react";
import { GAMBAR_CADANGAN_RESMI, sumberGambarLangsung } from "@/lib/katalog/gambar-resmi";

interface PropsGambarResmi {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
}

export function GambarResmi({ src, alt, width, height, className }: PropsGambarResmi) {
  const [sumber, setSumber] = useState(() => sumberGambarLangsung(src) ?? src);
  return (
    <img
      src={sumber}
      alt={alt}
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className={className}
      onError={() => {
        const cadangan = GAMBAR_CADANGAN_RESMI[src];
        if (cadangan && sumber !== cadangan) {
          setSumber(cadangan);
        }
      }}
    />
  );
}
