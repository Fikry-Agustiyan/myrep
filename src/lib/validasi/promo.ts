export function ambilTanggalHariIniJakarta(tanggal: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(tanggal);
}

export function isPromoAktif(periodeSelesai: string | null, hariIniJakarta: string): boolean {
  return periodeSelesai === null || periodeSelesai >= hariIniJakarta;
}
