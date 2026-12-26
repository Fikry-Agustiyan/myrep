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
  experimental: { optimizePackageImports: ["lucide-react"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    formats: ["image/webp"],
    qualities: [50, 75],
    deviceSizes: [640, 720, 828, 1080, 1200, 1600, 2048],
    minimumCacheTTL: 86400,
    remotePatterns: [
      ...supabaseRemotePattern,
      { protocol: "https", hostname: "sapi.myrepublic.net.id", pathname: "/uploads/**" },
      { protocol: "https", hostname: "www.myrepublic.co.id", pathname: "/**" },
    ],
    dangerouslyAllowLocalIP: ["127.0.0.1", "localhost", "::1"].includes(hostnameSupabase),
  },
  async redirects() {
    return [
      { source: "/cek-lokasi", destination: "/paket", statusCode: 301 },
      { source: "/comparison", destination: "/paket", statusCode: 301 },
      { source: "/speed-test", destination: "/bantuan", statusCode: 301 },
      { source: "/berita", destination: "/", statusCode: 301 },
      { source: "/berita/:path*", destination: "/", statusCode: 301 },
      { source: "/cabang", destination: "/bantuan", statusCode: 301 },
      { source: "/provinsi", destination: "/paket", statusCode: 301 },
      { source: "/provinsi/:path*", destination: "/paket", statusCode: 301 },
      { source: "/daftar", destination: "/paket", statusCode: 301 },
      { source: "/pengaduan", destination: "/bantuan", statusCode: 301 },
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
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'; img-src 'self' https: data:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com; connect-src 'self' https://*.supabase.co",
          },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store, max-age=0" },
        ],
      },
      {
        source: "/admin",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store, max-age=0" },
        ],
      },
      {
        source: "/api/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
