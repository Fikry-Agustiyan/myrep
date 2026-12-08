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
      { path: "/sitemap.xml" },
    ],
    promo: [
      { path: "/promo" },
      { path: "/promo/[slug]", type: "page" },
      { path: "/" },
      { path: "/sitemap.xml" },
    ],
    channel: [{ path: "/channel-ott" }],
    area: [{ path: "/cek-lokasi" }, { path: "/" }],
    faq: [{ path: "/faq" }, { path: "/" }],
    cabang: [{ path: "/cabang" }],
    artikel: [{ path: "/berita" }],
    testimoni: [{ path: "/mygamer" }],
    addon: [{ path: "/addon" }, { path: "/paket" }],
    "kontak-sales": [{ path: "/", type: "layout" }],
  };

export function ambilTargetRevalidasi(tag: TagRevalidasi): readonly TargetRevalidasiPath[] {
  return PETA_REVALIDASI_TAG[tag];
}
