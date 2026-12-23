import type { NextConfig } from "next";

const urlSupabase = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
  : null;
const hostnameSupabase = urlSupabase?.hostname.replace(/^\[|\]$/g, "").toLowerCase() ?? "";

const supabaseRemotePattern: NonNullable<NextConfig["images"]>["remotePatterns"] = urlSupabase
  ? [
      {
        protocol: urlSupabase.protocol.replace(":", "") as "http" | "https",
        hostname: hostnameSupabase,
        port: urlSupabase.port,
        pathname: "/storage/v1/object/public/media/**",
      },
    ]
  : [];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [...supabaseRemotePattern],
    dangerouslyAllowLocalIP: ["127.0.0.1", "localhost", "::1"].includes(hostnameSupabase),
  },
  async redirects() {
    return [
      { source: "/cek-lokasi", destination: "/paket", permanent: true },
      { source: "/comparison", destination: "/paket", permanent: true },
      { source: "/speed-test", destination: "/bantuan", permanent: true },
      { source: "/berita", destination: "/", permanent: true },
      { source: "/berita/:path*", destination: "/", permanent: true },
      { source: "/cabang", destination: "/bantuan", permanent: true },
      { source: "/provinsi", destination: "/paket", permanent: true },
      { source: "/provinsi/:path*", destination: "/paket", permanent: true },
      { source: "/daftar", destination: "/paket", permanent: true },
      { source: "/pengaduan", destination: "/bantuan", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          ...(process.env.SITE_ENV !== "official-prod"
            ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
            : []),
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Content-Security-Policy-Report-Only",
            value:
              "default-src 'self'; img-src 'self' https: data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://*.supabase.co",
          },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
