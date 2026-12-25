import type { MetadataRoute } from "next";
import { ambilEntriSitemapTerbit } from "@/lib/katalog/ambil-konten-terbit";

const RUTE_STATIS_PUBLIK = [
  "/",
  "/paket",
  "/promo",
  "/tentang-kami",
  "/addon",
  "/faq",
  "/channel-ott",
  "/mygamer",
  "/air",
  "/bisnis",
  "/bantuan",
  "/kebijakan-privasi",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (process.env.SITE_ENV !== "official-prod") return [];
  const situsUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.myrepublic.co.id";

  let entriPaket: MetadataRoute.Sitemap = [];
  let entriPromo: MetadataRoute.Sitemap = [];
  try {
    const entri = await ambilEntriSitemapTerbit();
    entriPaket = entri.paket.map((item) => ({
      url: `${situsUrl}/paket/${item.slug}`,
      lastModified: item.updatedAt,
    }));
    entriPromo = entri.promo.map((item) => ({
      url: `${situsUrl}/promo/${item.slug}`,
      lastModified: item.updatedAt,
    }));
  } catch {
    entriPaket = [];
    entriPromo = [];
  }

  const entriStatis: MetadataRoute.Sitemap = RUTE_STATIS_PUBLIK.map((rute) => ({
    url: rute === "/" ? situsUrl : `${situsUrl}${rute}`,
  }));

  return [...entriStatis, ...entriPaket, ...entriPromo];
}
