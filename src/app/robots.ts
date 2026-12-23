import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const situsUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.myrepublic.co.id";
  const preview = process.env.SITE_ENV !== "official-prod";

  if (preview) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api"],
    },
    sitemap: `${situsUrl}/sitemap.xml`,
  };
}
