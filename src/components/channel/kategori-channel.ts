export interface KategoriChannel {
  id: string;
  label: string;
  min: number;
  max: number;
}

export const DAFTAR_KATEGORI_CHANNEL: ReadonlyArray<KategoriChannel> = [
  { id: "semua", label: "Semua Kategori", min: 0, max: Number.POSITIVE_INFINITY },
  { id: "film", label: "Film", min: 1, max: 49 },
  { id: "anak", label: "Anak", min: 50, max: 99 },
  { id: "dokumenter", label: "Dokumenter", min: 100, max: 149 },
  { id: "gaya-hidup", label: "Gaya Hidup", min: 150, max: 199 },
  { id: "hiburan", label: "Hiburan", min: 200, max: 299 },
  { id: "berita-internasional", label: "Berita & Internasional", min: 300, max: 499 },
  { id: "religi", label: "Religi", min: 500, max: 549 },
  { id: "nasional-lokal", label: "Nasional & Lokal", min: 550, max: 599 },
  { id: "lainnya", label: "Lainnya", min: 600, max: Number.POSITIVE_INFINITY },
];

export function kategoriChannelDariNomor(nomor: number): KategoriChannel {
  return (
    DAFTAR_KATEGORI_CHANNEL.find(
      (kategori) => kategori.id !== "semua" && nomor >= kategori.min && nomor <= kategori.max
    ) ?? DAFTAR_KATEGORI_CHANNEL[DAFTAR_KATEGORI_CHANNEL.length - 1]
  );
}
