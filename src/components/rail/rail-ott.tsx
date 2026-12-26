import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GeserRail } from "./geser-rail";
import { GambarLogo } from "@/components/gambar-konten/gambar-logo";
import type { ChannelOttPublik } from "@/lib/katalog/tipe-katalog";

export interface PropsRailOtt {
  daftarOtt: ChannelOttPublik[];
  tampilkanTautanLihatSemua?: boolean;
}

export function RailOtt({ daftarOtt, tampilkanTautanLihatSemua = true }: PropsRailOtt) {
  return (
    <section aria-labelledby="judul-rail-ott" className="bg-base-white py-6 lg:py-16">
      <div className="mx-auto flex max-w-[var(--container-max-width)] flex-col gap-4 px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="judul-rail-ott" className="text-xl font-bold text-base-ink sm:text-2xl">
            {daftarOtt.length} Platform Streaming
          </h2>
          {tampilkanTautanLihatSemua ? (
            <Link
              href="/channel-ott"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-rds-primary-200 px-4 py-2 text-sm font-semibold text-rds-primary-200 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
            >
              <span>Lihat Semua Channel TV & OTT</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : null}
        </div>
        {daftarOtt.length === 0 ? (
          <p
            role="status"
            className="rounded-2xl border border-border-light bg-surface-light-muted p-6 text-sm text-placeholder"
          >
            Belum ada platform streaming yang diterbitkan saat ini.
          </p>
        ) : (
          <GeserRail>
            {daftarOtt.map((item) => (
              <article
                key={item.id}
                className="flex shrink-0 basis-[58%] snap-start flex-col gap-2.5 rounded-2xl border border-border-light bg-surface-light-muted p-3 sm:basis-[calc((100%-48px)/3.4)] lg:basis-[calc((100%-112px)/4)]"
              >
                <div className="relative flex items-end">
                  <GambarLogo
                    gambarUrl={item.gambarUrl}
                    alt={item.nama}
                    judul={item.nama}
                    labelKategori="Platform OTT"
                    rasio="poster"
                  />
                </div>
                <h3 className="text-base font-semibold leading-snug text-base-ink">{item.nama}</h3>
              </article>
            ))}
          </GeserRail>
        )}
      </div>
    </section>
  );
}
