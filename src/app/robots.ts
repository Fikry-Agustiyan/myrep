import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const situsUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.myrepublic.co.id";
  const resmi = process.env.SITE_ENV === "official-prod";

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api"],
    },
    ...(resmi ? { sitemap: `${situsUrl}/sitemap.xml` } : {}),
  };
}
