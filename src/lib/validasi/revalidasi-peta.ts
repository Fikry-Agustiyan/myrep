export type TagRevalidasi =
  "paket" | "promo" | "banner" | "channel" | "faq" | "testimoni" | "addon" | "kontak-sales";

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
      { path: "/sitemap.xml" },
    ],
    promo: [
      { path: "/promo" },
      { path: "/promo/[slug]", type: "page" },
      { path: "/" },
      { path: "/sitemap.xml" },
    ],
    banner: [{ path: "/" }],
    channel: [{ path: "/channel-ott" }, { path: "/" }],
    faq: [{ path: "/faq" }, { path: "/" }, { path: "/bantuan" }],
    testimoni: [{ path: "/mygamer" }],
    addon: [{ path: "/addon" }, { path: "/paket" }, { path: "/paket/[slug]", type: "page" }],
    "kontak-sales": [
      { path: "/", type: "layout" },
      { path: "/paket" },
      { path: "/paket/[slug]", type: "page" },
      { path: "/promo" },
      { path: "/promo/[slug]", type: "page" },
      { path: "/bisnis" },
      { path: "/bantuan" },
      { path: "/faq" },
      { path: "/addon" },
      { path: "/air" },
      { path: "/mygamer" },
      { path: "/channel-ott" },
      { path: "/tentang-kami" },
      { path: "/kebijakan-privasi" },
    ],
  };

export function ambilTargetRevalidasi(tag: TagRevalidasi): readonly TargetRevalidasiPath[] {
  return PETA_REVALIDASI_TAG[tag];
}

const TAG_TERKAIT: Partial<Record<TagRevalidasi, readonly TagRevalidasi[]>> = {
  promo: ["promo", "banner"],
  paket: ["paket", "banner"],
  banner: ["banner"],
};

export function ambilTagTerkait(tag: TagRevalidasi): readonly TagRevalidasi[] {
  return TAG_TERKAIT[tag] ?? [tag];
}
