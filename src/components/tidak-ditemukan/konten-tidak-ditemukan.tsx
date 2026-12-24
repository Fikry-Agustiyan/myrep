import Link from "next/link";

export function KontenTidakDitemukan() {
  return (
    <section
      aria-labelledby="judul-tidak-ditemukan"
      className="flex min-h-[60vh] w-full items-center justify-center bg-base-white px-4 py-16 text-base-ink sm:px-6"
    >
      <div className="flex max-w-lg flex-col items-center gap-4 text-center">
        <p className="font-display text-sm font-bold tracking-[0.2em] text-rds-primary-200">404</p>
        <h1
          id="judul-tidak-ditemukan"
          className="font-display text-3xl font-bold leading-tight text-base-ink"
        >
          Halaman Tidak Ditemukan
        </h1>
        <p className="text-base leading-relaxed text-placeholder">
          Maaf, halaman yang Anda cari tidak tersedia atau telah dipindahkan.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-rds-primary-200 px-6 py-2 text-sm font-semibold text-base-white hover:bg-rds-primary-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
          >
            Kembali ke Beranda
          </Link>
          <Link
            href="/paket"
            className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-rds-primary-200 px-6 py-2 text-sm font-semibold text-rds-primary-200 hover:bg-primary hover:text-base-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
          >
            Lihat Paket
          </Link>
        </div>
      </div>
    </section>
  );
}
