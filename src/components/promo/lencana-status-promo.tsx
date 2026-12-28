"use client";

import { useSyncExternalStore } from "react";
import {
  ambilStatusPromo,
  ambilTanggalHariIniJakarta,
  formatSisaHariPromo,
} from "@/lib/validasi/promo";

export interface PropsLencanaStatusPromo {
  periodeMulai: string | null;
  periodeSelesai: string | null;
}

const langgananKosong = () => () => {};
const LABEL_STATUS_PROMO = {
  aktif: "Aktif",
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
  const sisaHari = status === "aktif" ? formatSisaHariPromo(periodeSelesai, tanggalKlien) : null;
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-xs font-semibold ${status === "aktif" ? "bg-rds-primary-200 text-base-white" : status === "berakhir" ? "bg-surface-light-muted text-placeholder" : "bg-rds-primary-25 text-base-white"}`}
    >
      {sisaHari ? `${LABEL_STATUS_PROMO[status]} · ${sisaHari}` : LABEL_STATUS_PROMO[status]}
    </span>
  );
}
