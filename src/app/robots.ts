import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const situsUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.myrepublic.co.id";

  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${situsUrl}/sitemap.xml`,
  };
}
