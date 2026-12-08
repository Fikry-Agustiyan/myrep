"use client";

import Link from "next/link";
import { useEffect } from "react";
import { LogoMyRepublic } from "@/components/header-publik/logo-myrepublic";
import { KODE_ERROR, buatResponsError } from "@/lib/validasi/kode-error";
import { inter, sora } from "@/styles/fonts";
import "./globals.css";

export default function GlobalError({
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
    <html lang="id" className={`${sora.variable} ${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-base-white text-base-ink">
        <header className="sticky top-0 z-50 border-b border-border-dark bg-rds-teal-100 text-base-white">
          <div className="mx-auto flex max-w-[var(--container-max-width)] items-center justify-between px-4 py-3 sm:px-6">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-dark"
            >
              <LogoMyRepublic />
            </Link>
            <a
              href="tel:1500818"
              className="inline-flex min-h-[44px] items-center rounded-md text-sm font-semibold text-rds-ocean-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-dark"
            >
              Call Center 1500-818
            </a>
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 py-16 sm:px-6">
          <div className="flex max-w-lg flex-col items-center gap-4 rounded-2xl border border-border-light bg-base-white p-8 text-center">
            <span className="rounded-full bg-error-700 px-3 py-1 text-xs font-bold tracking-wide text-base-white">
              {respons.kode}
            </span>
            <h1 className="font-display text-2xl font-bold leading-tight text-base-ink">
              Terjadi Kesalahan Sistem
            </h1>
            <p className="text-base leading-relaxed text-placeholder">{respons.pesan}</p>
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-md bg-rds-primary-200 px-6 py-2 text-sm font-semibold text-base-white hover:bg-rds-primary-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
            >
              Muat Ulang
            </button>
          </div>
        </main>

        <footer className="border-t border-border-dark bg-rds-teal-100 text-base-white">
          <div className="mx-auto flex max-w-[var(--container-max-width)] flex-col gap-3 px-4 py-8 sm:px-6">
            <LogoMyRepublic />
            <p className="text-sm font-semibold">PT Eka Mas Republik</p>
            <p className="text-sm text-rds-ocean-700">
              Call Center 1500-818 · info@myrepublic.co.id
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
