"use client";

import { useEffect } from "react";
import { KODE_ERROR, buatResponsError } from "@/lib/validasi/kode-error";

export default function HalamanError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const respons = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);

  useEffect(() => {
    console.error(
      JSON.stringify({
        waktu: new Date().toISOString(),
        kode: KODE_ERROR.KESALAHAN_SERVER,
        digest: error.digest ?? null,
      })
    );
  }, [error]);

  return (
    <section
      aria-label="Informasi gangguan sementara"
      className="flex flex-1 items-center justify-center bg-base-white px-4 py-16 text-base-ink sm:px-6"
    >
      <div className="flex max-w-lg flex-col items-center gap-4 rounded-2xl border border-border-light bg-base-white p-8 text-center">
        <span className="rounded-full bg-error-700 px-3 py-1 text-xs font-bold tracking-wide text-base-white">
          {respons.kode}
        </span>
        <h1 className="font-display text-2xl font-bold leading-tight text-base-ink">
          Terjadi Gangguan Sementara
        </h1>
        <p className="text-base leading-relaxed text-placeholder">{respons.pesan}</p>
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-md bg-rds-primary-200 px-6 py-2 text-sm font-semibold text-base-white hover:bg-rds-primary-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
        >
          Coba Lagi
        </button>
      </div>
    </section>
  );
}
