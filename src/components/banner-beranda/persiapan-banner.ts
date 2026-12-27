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

export const UKURAN_GAMBAR_BANNER =
  "(max-width: 767px) 100vw, (max-width: 1211px) calc(100vw - 112px), (max-width: 1599px) 1100px, 1328px";

const gambarBannerLokal: Record<string, string> = {
  "promo-12-12-bonus-1-bulan": "/images/banner/promo-12-12-bonus-1-bulan.webp",
  "promo-12-12-rp121226": "/images/banner/promo-12-12-rp121226.webp",
  "promo-desember-bayar-3-dapat-4": "/images/banner/promo-desember-bayar-3-dapat-4.webp",
  "promo-desember-bayar-12-dapat-24": "/images/banner/promo-desember-bayar-12-dapat-24.webp",
  "myrepublic-air": "/images/banner/myrepublic-air.webp",
  "my-gamer": "/images/banner/my-gamer.webp",
};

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
    .map((banner) => {
      const lokal = gambarBannerLokal[banner.slug];
      return lokal && banner.gambar_url.includes("sapi.myrepublic.net.id")
        ? { ...banner, gambar_url: lokal }
        : banner;
    })
    .sort((a, b) => a.urutan - b.urutan || a.slug.localeCompare(b.slug));
}
