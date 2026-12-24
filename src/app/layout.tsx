import type { Metadata } from "next";
import { metadataSeo, situsUrl } from "@/lib/seo";
import { sora } from "@/styles/fonts";
import "./globals.css";

export const metadata: Metadata = {
  ...metadataSeo("/"),
  metadataBase: new URL(situsUrl),
  title: "MyRepublic Indonesia — Internet Fiber Ultra Cepat & Unlimited",
  description:
    "Layanan internet fiber ultra cepat, 1:1 simetris, dan 100% unlimited dari MyRepublic Indonesia.",
  openGraph: {
    title: "MyRepublic Indonesia — Internet Fiber Ultra Cepat & Unlimited",
    description:
      "Layanan internet fiber ultra cepat, 1:1 simetris, dan 100% unlimited dari MyRepublic Indonesia.",
    siteName: "MyRepublic Indonesia",
    locale: "id_ID",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${sora.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
