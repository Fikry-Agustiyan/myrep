export const TARIF_PPN = 0.11;

export interface KomponenTagihanPaket {
  kategori: string;
  hargaBulananIdr: number | null;
  hargaTermasukPpn: boolean;
  addonGratis: string[];
}

export interface KomponenTagihanAddon {
  slug: string;
  hargaBulananIdr: number;
  hargaTermasukPpn: boolean;
}

export interface HasilEstimasiTagihan {
  subtotal: number;
  ppn: number;
  total: number;
  labelPeriode: "Total/30 hari" | "Total/bulan";
  addonBerbayar: KomponenTagihanAddon[];
  slugAddonGratisTerdeteksi: string[];
}

export function formatRupiah(nominal: number): string {
  const bulat = Math.round(nominal);
  const tanda = bulat < 0 ? "-" : "";
  const angka = Math.abs(bulat)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${tanda}Rp${angka}`;
}

export function formatKecepatan(kecepatanMbps: number): string {
  if (kecepatanMbps === 1000) {
    return "1 Gbps";
  }
  return `${kecepatanMbps} Mbps`;
}

export function hitungHargaDenganPpn(hargaBulananIdr: number, hargaTermasukPpn: boolean): number {
  if (hargaTermasukPpn) {
    return hargaBulananIdr;
  }
  return Math.round(hargaBulananIdr * (1 + TARIF_PPN));
}

export function hitungDiskonPersen(
  hargaBulananIdr: number,
  hargaCoretIdr: number | null
): number | null {
  if (hargaCoretIdr === null || hargaCoretIdr <= hargaBulananIdr) {
    return null;
  }
  return Math.round(((hargaCoretIdr - hargaBulananIdr) / hargaCoretIdr) * 100);
}

export function hitungEstimasiTagihan(
  paket: KomponenTagihanPaket,
  daftarAddon: KomponenTagihanAddon[]
): HasilEstimasiTagihan {
  const hargaPaket = paket.hargaBulananIdr ?? 0;
  const setGratis = new Set(paket.addonGratis);
  const addonBerbayar = daftarAddon.filter((addon) => !setGratis.has(addon.slug));
  const slugAddonGratisTerdeteksi = daftarAddon
    .filter((addon) => setGratis.has(addon.slug))
    .map((addon) => addon.slug);

  const subtotalAddon = addonBerbayar.reduce(
    (akumulasi, addon) => akumulasi + addon.hargaBulananIdr,
    0
  );
  const subtotal = hargaPaket + subtotalAddon;

  const dasarPpnPaket = paket.hargaTermasukPpn ? 0 : hargaPaket;
  const dasarPpnAddon = addonBerbayar.reduce(
    (akumulasi, addon) => akumulasi + (addon.hargaTermasukPpn ? 0 : addon.hargaBulananIdr),
    0
  );

  const ppn = Math.round((dasarPpnPaket + dasarPpnAddon) * TARIF_PPN);
  const total = subtotal + ppn;
  const labelPeriode = paket.kategori === "myrepublic_air" ? "Total/30 hari" : "Total/bulan";

  return {
    subtotal,
    ppn,
    total,
    labelPeriode,
    addonBerbayar,
    slugAddonGratisTerdeteksi,
  };
}
