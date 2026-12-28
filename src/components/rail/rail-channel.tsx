import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GeserRail } from "./geser-rail";
import { GambarLogo } from "@/components/gambar-konten/gambar-logo";
import type { ChannelTvPublik } from "@/lib/katalog/tipe-katalog";

export const MAKS_CHANNEL_SLIDE_BERANDA = 18;

export function RailChannel({ daftarChannel }: { daftarChannel: ChannelTvPublik[] }) {
  if (daftarChannel.length === 0) {
    return null;
  }
  const channelTampil = daftarChannel.slice(0, MAKS_CHANNEL_SLIDE_BERANDA);
  const ringkas = channelTampil.length < daftarChannel.length;

  return (
    <section aria-labelledby="judul-channel-beranda" className="bg-base-white pb-12 lg:pb-16">
      <div className="mx-auto flex max-w-[var(--container-max-width)] flex-col gap-6 px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="judul-channel-beranda" className="text-xl font-bold text-base-ink sm:text-2xl">
              {daftarChannel.length} Channel TV
            </h2>
            <p className="mt-1 text-sm text-placeholder">
              {ringkas
                ? `Sebagian channel pilihan dari film, olahraga, hiburan, sampai anak, tersedia pada paket Internet + TV. Lihat detail untuk seluruh ${daftarChannel.length} channel.`
                : "Seluruh channel TV MyRepublic, tersedia pada paket Internet + TV, dari film, olahraga, hiburan, sampai anak."}
            </p>
          </div>
          <Link
            href="/channel-ott"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-rds-primary-200 px-4 py-2 text-sm font-semibold text-rds-primary-200 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
          >
            <span>Lihat Detail Channel & OTT</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <GeserRail
          label="Daftar channel TV pilihan"
          labelKiri="Geser daftar channel TV ke kiri"
          labelKanan="Geser daftar channel TV ke kanan"
        >
          {channelTampil.map((item) => (
            <article
              key={item.id}
              className="flex shrink-0 basis-[42%] snap-start flex-col gap-2.5 rounded-2xl border border-border-light bg-surface-light-muted p-3 sm:basis-[calc((100%-64px)/5.2)] lg:basis-[calc((100%-80px)/6)]"
            >
              <GambarLogo
                gambarUrl={item.gambarUrl}
                alt={`Channel ${item.nomor} ${item.nama}`}
                judul={item.nama}
                labelKategori="Channel TV"
                nomorChannel={item.nomor}
                rasio="kartu"
              />
              <div>
                <span className="text-xs font-semibold text-rds-primary-200">Ch. {item.nomor}</span>
                <h3 className="line-clamp-2 min-h-10 text-sm font-semibold leading-snug text-base-ink">
                  {item.nama}
                </h3>
              </div>
            </article>
          ))}
        </GeserRail>
      </div>
    </section>
  );
}
