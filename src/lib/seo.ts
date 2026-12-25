import type { Metadata } from "next";

export const situsUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.myrepublic.co.id";

export const GAMBAR_OPEN_GRAPH = [
  {
    url: "/opengraph-image",
    width: 1200,
    height: 630,
    alt: "MyRepublic Indonesia — Internet Fiber Ultra Cepat & Unlimited",
  },
];

interface OpsiOpenGraph {
  title?: string;
  description?: string;
  images?: Array<{ url: string; alt?: string; width?: number; height?: number }>;
}

export function metadataSeo(path: string, openGraph: OpsiOpenGraph = {}): Metadata {
  const resmi = process.env.SITE_ENV === "official-prod";
  const images = openGraph.images?.length
    ? openGraph.images.map((gambar) => ({ ...gambar, url: gambar.url.replaceAll(" ", "%20") }))
    : GAMBAR_OPEN_GRAPH;
  return {
    alternates: { canonical: path },
    robots: resmi ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      url: path,
      siteName: "MyRepublic Indonesia",
      locale: "id_ID",
      type: "website",
      ...(openGraph.title ? { title: openGraph.title } : {}),
      ...(openGraph.description ? { description: openGraph.description } : {}),
      images,
    },
  };
}
