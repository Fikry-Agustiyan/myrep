import Link from "next/link";
import { FooterPublik } from "@/components/footer-publik/footer-publik";
import { HeaderPublik } from "@/components/header-publik/header-publik";
import { StickyCtaMobile } from "@/components/sticky-cta-mobile/sticky-cta-mobile";

export default function HalamanTidakDitemukan() {
  return (
    <>
      <a
        href="#konten-utama"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-md focus:bg-rds-primary-200 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-base-white"
      >
        Lewati ke konten utama
      </a>
      <HeaderPublik />
      <main
        id="konten-utama"
        className="flex flex-1 items-center justify-center bg-base-white px-4 py-16 text-base-ink sm:px-6"
      >
        <div className="flex max-w-lg flex-col items-center gap-4 text-center">
          <h1 className="font-display text-3xl font-bold leading-tight text-base-ink">
            Halaman Tidak Ditemukan
          </h1>
          <p className="text-base leading-relaxed text-placeholder">
            Maaf, halaman yang Anda cari tidak tersedia atau telah dipindahkan.
          </p>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-rds-primary-200 px-6 py-2 text-sm font-semibold text-base-white hover:bg-rds-primary-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </main>
      <FooterPublik />
      <StickyCtaMobile />
    </>
  );
}
