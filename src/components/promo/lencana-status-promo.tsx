"use client";

import { useSyncExternalStore } from "react";
import {
  ambilTanggalHariIniJakarta,
  isPromoAktif,
} from "@/lib/validasi/promo";

export interface PropsLencanaStatusPromo {
  periodeSelesai: string | null;
}

const langgananKosong = () => () => {};

export function LencanaStatusPromo({ periodeSelesai }: PropsLencanaStatusPromo) {
  const tanggalKlien = useSyncExternalStore(
    langgananKosong,
    () => ambilTanggalHariIniJakarta(),
    () => null
  );

  if (!tanggalKlien || isPromoAktif(periodeSelesai, tanggalKlien)) {
    return null;
  }

  return (
    <span className="inline-flex items-center rounded-full bg-rds-teal-100 px-3 py-1 text-xs font-semibold text-rds-ocean-700">
      Berakhir
    </span>
  );
}
