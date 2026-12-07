import type { MetadataRoute } from "next";
import seedData from "../../data/seed-data.json";
import {
  ambilPaketTerbit,
  ambilPromoTerbit,
} from "@/lib/katalog/ambil-konten-terbit";

const RUTE_STATIS_PUBLIK = [
  "/",
  "/paket",
  "/promo",
  "/tentang-kami",
  "/addon",
  "/speed-test",
  "/pengaduan",
  "/cabang",
  "/cek-lokasi",
  "/daftar",
  "/faq",
  "/berita",
  "/channel-ott",
  "/mygamer",
  "/air",
  "/bisnis",
  "/bantuan",
  "/kebijakan-privasi",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const situsUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.myrepublic.co.id";
  const tanggalReferensi = new Date("2026-12-07T00:00:00.000Z");

  let slugPaketTerbit: string[];
  let slugPromoTerbit: string[];

  try {
    const [daftarPaket, daftarPromo] = await Promise.all([
      ambilPaketTerbit(),
      ambilPromoTerbit(),
    ]);
    slugPaketTerbit = daftarPaket.map((item) => item.slug);
    slugPromoTerbit = daftarPromo.map((item) => item.slug);
  } catch {
    slugPaketTerbit = seedData.paket
      .filter((item) => item.sudah_terbit === true)
      .map((item) => item.slug);
    slugPromoTerbit = seedData.promo
      .filter((item) => item.sudah_terbit === true)
      .map((item) => item.slug);
  }

  const entriStatis: MetadataRoute.Sitemap = RUTE_STATIS_PUBLIK.map((rute) => ({
    url: rute === "/" ? situsUrl : `${situsUrl}${rute}`,
    lastModified: tanggalReferensi,
  }));

  const entriPaket: MetadataRoute.Sitemap = slugPaketTerbit.map((slug) => ({
    url: `${situsUrl}/paket/${slug}`,
    lastModified: tanggalReferensi,
  }));

  const entriPromo: MetadataRoute.Sitemap = slugPromoTerbit.map((slug) => ({
    url: `${situsUrl}/promo/${slug}`,
    lastModified: tanggalReferensi,
  }));

  return [...entriStatis, ...entriPaket, ...entriPromo];
}
