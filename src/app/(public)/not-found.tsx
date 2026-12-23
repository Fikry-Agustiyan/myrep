import type { Metadata } from "next";
import { KontenTidakDitemukan } from "@/components/tidak-ditemukan/konten-tidak-ditemukan";

export const metadata: Metadata = {
  title: "Halaman Tidak Ditemukan | MyRepublic Indonesia",
};

export default function HalamanTidakDitemukanPublik() {
  return <KontenTidakDitemukan />;
}
