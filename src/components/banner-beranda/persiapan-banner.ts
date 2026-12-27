import { isBannerBerandaDicabut } from "@/lib/katalog/gambar-resmi";

export interface BannerBeranda {
  slug: string;
  judul: string;
  alt: string;
  gambar_url: string;
  tautan_tujuan: string;
  urutan: number;
  sudah_terbit: boolean;
}

export interface PropsCarouselBannerBeranda {
  daftarBanner: BannerBeranda[];
  indeksAwal?: number;
  dijedaAwal?: boolean;
}

export function siapkanBannerBeranda(daftarBanner: BannerBeranda[]): BannerBeranda[] {
  return daftarBanner
    .filter(
      (banner) =>
        banner.sudah_terbit &&
        !isBannerBerandaDicabut({
          slug: banner.slug,
          judul: banner.judul,
          alt: banner.alt,
          gambarUrl: banner.gambar_url,
          tautanTujuan: banner.tautan_tujuan,
        })
    )
    .slice()
    .sort((a, b) => a.urutan - b.urutan || a.slug.localeCompare(b.slug));
}
