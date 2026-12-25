import {
  formatKecepatan,
  formatRupiah,
  hitungHargaDasar,
  hitungHargaDenganPpn,
} from "./harga-dan-ppn";

export type AktivitasKuis = "wfh" | "streaming" | "gaming" | "keluarga";

export const KATEGORI_AKTIVITAS: Record<AktivitasKuis, readonly string[]> = {
  wfh: ["internet_only", "business"],
  streaming: ["internet_streaming", "internet_tv"],
  gaming: ["mygamer"],
  keluarga: ["internet_tv", "internet_only", "myrepublic_air"],
};

export interface PaketKuisMasukan {
  slug: string;
  nama: string;
  kategori: string;
  subTab: string | null;
  kecepatanMbps: number;
  hargaBulananIdr: number | null;
  hargaTermasukPpn: boolean;
  maksPerangkat: number | null;
  sudahTerbit: boolean;
  sumberSekunder: boolean;
}

export interface JawabanKuisPaket {
  jumlahPerangkat: number;
  aktivitas: AktivitasKuis;
  anggaranMaksIdr: number;
}

export interface RekomendasiPaketKuis<T extends PaketKuisMasukan = PaketKuisMasukan> {
  paket: T;
  estimasiDenganPpnIdr: number;
  alasan: string;
}

export function rekomendasiPaketKuis<T extends PaketKuisMasukan>(
  daftarPaket: readonly T[],
  jawaban: JawabanKuisPaket
): RekomendasiPaketKuis<T>[] {
  const kategoriCocok = KATEGORI_AKTIVITAS[jawaban.aktivitas];

  const kandidat = daftarPaket.filter((paket) => {
    if (!paket.sudahTerbit || paket.sumberSekunder || paket.kategori === "business") {
      return false;
    }
    if (paket.hargaBulananIdr === null) {
      return false;
    }
    if (!kategoriCocok.includes(paket.kategori)) {
      return false;
    }
    if (paket.maksPerangkat !== null && paket.maksPerangkat < jawaban.jumlahPerangkat) {
      return false;
    }
    return (
      hitungHargaDasar(paket.hargaBulananIdr, paket.hargaTermasukPpn) <= jawaban.anggaranMaksIdr
    );
  });

  kandidat.sort((kiri, kanan) => {
    if (kanan.kecepatanMbps !== kiri.kecepatanMbps) {
      return kanan.kecepatanMbps - kiri.kecepatanMbps;
    }
    const hargaKiri =
      kiri.hargaBulananIdr === null
        ? Number.MAX_SAFE_INTEGER
        : hitungHargaDenganPpn(kiri.hargaBulananIdr, kiri.hargaTermasukPpn);
    const hargaKanan =
      kanan.hargaBulananIdr === null
        ? Number.MAX_SAFE_INTEGER
        : hitungHargaDenganPpn(kanan.hargaBulananIdr, kanan.hargaTermasukPpn);
    if (hargaKiri !== hargaKanan) {
      return hargaKiri - hargaKanan;
    }
    return kiri.slug.localeCompare(kanan.slug);
  });

  return kandidat.slice(0, 3).map((paket) => {
    const hargaDasar = paket.hargaBulananIdr as number;
    const estimasiDenganPpnIdr = hitungHargaDenganPpn(hargaDasar, paket.hargaTermasukPpn);
    const kecepatanTeks = formatKecepatan(paket.kecepatanMbps);
    const hargaTeks = formatRupiah(hargaDasar);

    return {
      paket,
      estimasiDenganPpnIdr,
      alasan: `Kecepatan ${kecepatanTeks} dengan harga ${hargaTeks}${paket.kategori === "myrepublic_air" ? "/30 hari" : "/bulan"} ${paket.hargaTermasukPpn ? "sudah termasuk PPN 11%" : "sebelum PPN 11%"} sesuai kebutuhan aktivitas dan anggaran Anda.`,
    };
  });
}
