import type { Metadata } from "next";

export const situsUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.myrepublic.co.id";

export function metadataSeo(path: string): Metadata {
  const resmi = process.env.SITE_ENV === "official-prod";
  return {
    alternates: { canonical: path },
    robots: resmi ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: { url: path },
  };
}
