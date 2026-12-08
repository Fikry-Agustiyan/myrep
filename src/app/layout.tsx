import type { Metadata } from "next";
import { inter, sora } from "@/styles/fonts";
import "./globals.css";

const situsUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.myrepublic.co.id";

export const metadata: Metadata = {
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
    <html lang="id" className={`${sora.variable} ${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
