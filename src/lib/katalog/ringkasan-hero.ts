import type { PaketPublik } from "./cakupan-lokasi";

export interface RingkasanHero {
  kecepatanTertinggiMbps: number | null;
  kecepatanTertinggiAreaTertentu: boolean;
  hargaMulaiIdr: number | null;
  hargaMulaiTermasukPpn: boolean | null;
  totalKotaKabupaten: number | null;
  klaim: string[];
  instalasiGratis: boolean;
}

type PaketRingkasanHero = Pick<
  PaketPublik,
  "kecepatanMbps" | "kecepatanBoosterMbps" | "hargaBulananIdr" | "hargaTermasukPpn" | "benefit"
> & { catatanPublik?: string | null };

const nilaiPositif = (nilai: number | null | undefined): nilai is number =>
  typeof nilai === "number" && Number.isFinite(nilai) && nilai > 0;

const BENEFIT_UNLIMITED = new Set([
  "unlimited",
  "internet unlimited",
  "unlimited tanpa fup",
  "internet unlimited tanpa fup",
]);
const BENEFIT_TANPA_FUP = new Set([
  "tanpa fup",
  "unlimited tanpa fup",
  "internet unlimited tanpa fup",
]);
const POLA_KECEPATAN_SIMITRIS =
  /^(?:dl & ul|download & upload|kecepatan simetris|simetris) 1:1(?: up to (\d+(?:[.,]\d+)?) (mbps|gbps))?$/;
const CATATAN_AREA_TERTENTU = new Set([
  "hanya tersedia di area tertentu",
  "hanya di area tertentu",
]);
const POLA_GRATIS_INSTALASI = /^gratis instalasi(?: rp ?\d{1,3}(?:\.\d{3})*)?$/;

function normalisasiBenefit(benefit: string): string {
  return benefit
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\s*&\s*/g, " & ")
    .replace(/[.!]+$/, "")
    .trim();
}

function paketSimetrisValid(paket: PaketRingkasanHero): boolean {
  if (!nilaiPositif(paket.kecepatanMbps)) {
    return false;
  }
  return paket.benefit.some((benefit) => {
    const cocok = POLA_KECEPATAN_SIMITRIS.exec(normalisasiBenefit(benefit));
    if (!cocok) {
      return false;
    }
    if (!cocok[1]) {
      return true;
    }
    const batasMbps = Number(cocok[1].replace(",", ".")) * (cocok[2] === "gbps" ? 1000 : 1);
    return batasMbps >= paket.kecepatanMbps;
  });
}

export function hitungRingkasanHero(
  daftarPaket: PaketRingkasanHero[],
  totalKotaKabupaten: number | null
): RingkasanHero {
  const kecepatan = daftarPaket.map((paket) => paket.kecepatanMbps).filter(nilaiPositif);
  const kecepatanMaksimumMbps = kecepatan.length > 0 ? Math.max(...kecepatan) : null;
  const paketTercepat =
    kecepatanMaksimumMbps === null
      ? []
      : daftarPaket.filter((paket) => paket.kecepatanMbps === kecepatanMaksimumMbps);
  const catatanTercepat = paketTercepat.map((paket) =>
    normalisasiBenefit(paket.catatanPublik ?? "")
  );
  const kecepatanTertinggiMbps = catatanTercepat.every(
    (catatan) => catatan === "" || CATATAN_AREA_TERTENTU.has(catatan)
  )
    ? kecepatanMaksimumMbps
    : null;
  const semuaHargaValid =
    daftarPaket.length > 0 && daftarPaket.every((paket) => nilaiPositif(paket.hargaBulananIdr));
  const harga = semuaHargaValid ? daftarPaket.map((paket) => paket.hargaBulananIdr as number) : [];
  const hargaTermurahIdr = harga.length > 0 ? Math.min(...harga) : null;
  const statusPpnSemuaPaket = new Set(daftarPaket.map((paket) => paket.hargaTermasukPpn));
  const hargaMulaiIdr =
    hargaTermurahIdr !== null && statusPpnSemuaPaket.size === 1 ? hargaTermurahIdr : null;
  const semuaBenefit = (cocok: (benefitTernormalisasi: string) => boolean) =>
    daftarPaket.length > 0 &&
    daftarPaket.every((paket) =>
      paket.benefit.some((benefit) => cocok(normalisasiBenefit(benefit)))
    );
  const klaim: string[] = [];
  if (
    semuaBenefit((benefit) => BENEFIT_UNLIMITED.has(benefit)) &&
    semuaBenefit((benefit) => BENEFIT_TANPA_FUP.has(benefit))
  ) {
    klaim.push("Internet Only unlimited tanpa FUP");
  }
  if (daftarPaket.length > 0 && daftarPaket.every(paketSimetrisValid)) {
    klaim.push("Internet Only kecepatan simetris 1:1");
  }

  return {
    kecepatanTertinggiMbps,
    kecepatanTertinggiAreaTertentu:
      kecepatanTertinggiMbps !== null &&
      catatanTercepat.length > 0 &&
      catatanTercepat.every((catatan) => CATATAN_AREA_TERTENTU.has(catatan)),
    hargaMulaiIdr,
    hargaMulaiTermasukPpn:
      hargaMulaiIdr !== null && statusPpnSemuaPaket.size === 1 ? [...statusPpnSemuaPaket][0] : null,
    totalKotaKabupaten: nilaiPositif(totalKotaKabupaten) ? totalKotaKabupaten : null,
    klaim,
    instalasiGratis: semuaBenefit((benefit) => POLA_GRATIS_INSTALASI.test(benefit)),
  };
}

export function formatKecepatanHero(kecepatanMbps: number): string {
  if (kecepatanMbps >= 1000) {
    const gbps = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 3 }).format(
      kecepatanMbps / 1000
    );
    return `${gbps} Gbps`;
  }
  return `${new Intl.NumberFormat("id-ID").format(kecepatanMbps)} Mbps`;
}
