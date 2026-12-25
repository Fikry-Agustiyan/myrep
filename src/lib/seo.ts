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

export const MAKS_PANJANG_DESKRIPSI_METADATA = 155;

export function potongDeskripsiMetadata(teks: string): string {
  const bersih = teks.replace(/\s+/g, " ").trim();
  if (bersih.length <= MAKS_PANJANG_DESKRIPSI_METADATA) {
    return bersih;
  }
  const batas = bersih.slice(0, MAKS_PANJANG_DESKRIPSI_METADATA - 1);
  const spasiTerakhir = batas.lastIndexOf(" ");
  const potongan = (spasiTerakhir > 0 ? batas.slice(0, spasiTerakhir) : batas).replace(
    /[\s,;:.-]+$/,
    ""
  );
  return `${potongan}…`;
}

interface OpsiMetadataSeo {
  title?: string;
  description?: string;
  noindex?: boolean;
  images?: Array<{ url: string; alt?: string; width?: number; height?: number }>;
}

export function metadataSeo(path: string, opsi: OpsiMetadataSeo = {}): Metadata {
  const resmi = process.env.SITE_ENV === "official-prod";
  const images = opsi.images?.length
    ? opsi.images.map((gambar) => ({ ...gambar, url: gambar.url.replaceAll(" ", "%20") }))
    : GAMBAR_OPEN_GRAPH;
  const description = opsi.description ? potongDeskripsiMetadata(opsi.description) : undefined;
  return {
    ...(opsi.title ? { title: opsi.title } : {}),
    ...(description ? { description } : {}),
    alternates: { canonical: path },
    robots: opsi.noindex
      ? { index: false, follow: resmi }
      : resmi
        ? { index: true, follow: true }
        : { index: false, follow: false },
    openGraph: {
      url: path,
      siteName: "MyRepublic Indonesia",
      locale: "id_ID",
      type: "website",
      ...(opsi.title ? { title: opsi.title } : {}),
      ...(description ? { description } : {}),
      images,
    },
    twitter: {
      card: "summary_large_image",
      ...(opsi.title ? { title: opsi.title } : {}),
      ...(description ? { description } : {}),
      images: images.map((gambar) => gambar.url),
    },
  };
}
