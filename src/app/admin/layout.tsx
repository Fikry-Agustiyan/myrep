import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Admin CMS | MyRepublic Indonesia",
  alternates: { canonical: null },
  openGraph: { url: null },
  robots: {
    index: false,
    follow: false,
  },
};

export default function LayoutAdmin({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <>{children}</>;
}
