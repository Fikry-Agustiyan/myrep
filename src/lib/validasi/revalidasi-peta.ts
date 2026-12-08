export type TagRevalidasi =
  | "paket"
  | "promo"
  | "channel"
  | "area"
  | "faq"
  | "cabang"
  | "artikel"
  | "testimoni"
  | "addon"
  | "kontak-sales";

export interface TargetRevalidasiPath {
  readonly path: string;
  readonly type?: "page" | "layout";
}

export const PETA_REVALIDASI_TAG: Readonly<Record<TagRevalidasi, readonly TargetRevalidasiPath[]>> =
  {
    paket: [
      { path: "/paket" },
      { path: "/paket/[slug]", type: "page" },
      { path: "/" },
      { path: "/air" },
      { path: "/mygamer" },
      { path: "/bisnis" },
      { path: "/channel-ott" },
      { path: "/cek-lokasi" },
      { path: "/daftar" },
      { path: "/sitemap.xml" },
    ],
    promo: [
      { path: "/promo" },
      { path: "/promo/[slug]", type: "page" },
      { path: "/" },
      { path: "/sitemap.xml" },
    ],
    channel: [{ path: "/channel-ott" }, { path: "/" }],
    area: [{ path: "/cek-lokasi" }, { path: "/" }, { path: "/cabang" }, { path: "/tentang-kami" }],
    faq: [{ path: "/faq" }, { path: "/" }, { path: "/bantuan" }],
    cabang: [{ path: "/cabang" }],
    artikel: [{ path: "/berita" }],
    testimoni: [{ path: "/mygamer" }],
    addon: [
      { path: "/addon" },
      { path: "/paket" },
      { path: "/paket/[slug]", type: "page" },
      { path: "/daftar" },
    ],
    "kontak-sales": [{ path: "/", type: "layout" }],
  };

export function ambilTargetRevalidasi(tag: TagRevalidasi): readonly TargetRevalidasiPath[] {
  return PETA_REVALIDASI_TAG[tag];
}
