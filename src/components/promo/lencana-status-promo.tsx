"use client";

import { useSyncExternalStore } from "react";
import { ambilStatusPromo, ambilTanggalHariIniJakarta } from "@/lib/validasi/promo";

export interface PropsLencanaStatusPromo {
  periodeMulai: string | null;
  periodeSelesai: string | null;
}

const langgananKosong = () => () => {};
const LABEL_STATUS_PROMO = {
  berakhir: "Berakhir",
  belum_dimulai: "Belum Dimulai",
  periode_belum_tercantum: "Cek Periode",
} as const;

export function LencanaStatusPromo({ periodeMulai, periodeSelesai }: PropsLencanaStatusPromo) {
  const tanggalKlien = useSyncExternalStore(
    langgananKosong,
    () => ambilTanggalHariIniJakarta(),
    () => null
  );

  if (!tanggalKlien) {
    return null;
  }
  const status = ambilStatusPromo(periodeMulai, periodeSelesai, tanggalKlien);
  if (status === "aktif") {
    return null;
  }

  return (
    <span className="inline-flex items-center rounded-full bg-rds-teal-100 px-3 py-1 text-xs font-semibold text-rds-ocean-700">
      {LABEL_STATUS_PROMO[status]}
    </span>
  );
}
