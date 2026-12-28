import {
  formatKecepatan,
  formatRupiah,
  hitungDiskonPersen,
  hitungEstimasiTagihan,
  hitungHargaDenganPpn,
  type HasilEstimasiTagihan,
  type KomponenTagihanAddon,
} from "@/lib/validasi/harga-dan-ppn";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";

export type KategoriPaket =
  | "internet_only"
  | "internet_streaming"
  | "internet_tv"
  | "mygamer"
  | "myrepublic_air"
  | "business";

export interface PaketPublik {
  id: string;
  slug: string;
  nama: string;
  kategori: KategoriPaket;
  subTab: string | null;
  kecepatanMbps: number;
  kecepatanBoosterMbps: number | null;
  hargaBulananIdr: number | null;
  hargaTermasukPpn: boolean;
  hargaCoretIdr: number | null;
  idealPerangkat: string | null;
  maksPerangkat: number | null;
  addonGratis: string[];
  labelUnggulan: string | null;
  benefit: string[];
  catatanPublik: string | null;
  sudahTerbit: boolean;
  sumberSekunder: boolean;
}

export function ambilKecepatanBoosterTampil(
  paket: Pick<PaketPublik, "kecepatanMbps" | "kecepatanBoosterMbps">
): number | null {
  return paket.kecepatanBoosterMbps !== null && paket.kecepatanBoosterMbps > paket.kecepatanMbps
    ? paket.kecepatanBoosterMbps
    : null;
}

export const LABEL_KATEGORI_PAKET: Record<KategoriPaket, string> = {
  internet_only: "Internet Only",
  internet_streaming: "Internet + Streaming",
  internet_tv: "Internet + TV",
  mygamer: "MyGamer",
  myrepublic_air: "MyRepublic Air",
  business: "Business",
};

export const URUTAN_KATEGORI_PAKET: KategoriPaket[] = [
  "internet_only",
  "internet_streaming",
  "internet_tv",
  "mygamer",
  "myrepublic_air",
  "business",
];

function bandingkanHargaPaket(kiri: PaketPublik, kanan: PaketPublik): number {
  if (kiri.hargaBulananIdr === null && kanan.hargaBulananIdr === null) {
    return kiri.kecepatanMbps - kanan.kecepatanMbps || kiri.nama.localeCompare(kanan.nama);
  }
  if (kiri.hargaBulananIdr === null) {
    return 1;
  }
  if (kanan.hargaBulananIdr === null) {
    return -1;
  }
  return (
    kiri.hargaBulananIdr - kanan.hargaBulananIdr ||
    kiri.kecepatanMbps - kanan.kecepatanMbps ||
    kiri.nama.localeCompare(kanan.nama)
  );
}

export function bandingkanPaketKatalog(kiri: PaketPublik, kanan: PaketPublik): number {
  const selisihKategori =
    URUTAN_KATEGORI_PAKET.indexOf(kiri.kategori) - URUTAN_KATEGORI_PAKET.indexOf(kanan.kategori);
  if (selisihKategori !== 0) {
    return selisihKategori;
  }
  return kiri.kecepatanMbps - kanan.kecepatanMbps || bandingkanHargaPaket(kiri, kanan);
}

export function pilihPaketUnggulanBeranda(daftarPaket: PaketPublik[], jumlah = 3): PaketPublik[] {
  const berlabel = daftarPaket
    .filter((paket) => paket.labelUnggulan?.trim())
    .sort(bandingkanHargaPaket);
  const tanpaLabel = daftarPaket
    .filter((paket) => !paket.labelUnggulan?.trim())
    .sort(bandingkanHargaPaket);
  return [...berlabel, ...tanpaLabel].slice(0, jumlah);
}

export function formatNamaPaketLengkap(
  paket: Pick<PaketPublik, "nama" | "kategori" | "subTab">
): string {
  const labelKategori = LABEL_KATEGORI_PAKET[paket.kategori];
  if (paket.subTab) {
    return `${paket.nama} · ${labelKategori} · ${paket.subTab}`;
  }
  return `${paket.nama} · ${labelKategori}`;
}

export type ModePpn = "sebelum" | "termasuk" | boolean;

export interface RincianHargaTampil {
  hargaTampil: number | null;
  hargaCoretTampil: number | null;
  diskonPersen: number | null;
  akhiranPeriode: "/30 hari" | "/bulan";
  labelPpn: string;
  hargaDasarIdr: number | null;
  nominalPpnIdr: number | null;
  totalTermasukPpnIdr: number | null;
}

const NAMA_ADDON_BAWAAN: Record<string, string> = {
  "vidio-platinum": "Vidio Platinum",
  "vidio-platinum-extra": "Vidio Platinum Extra",
  "vidio-ultimate": "Vidio Ultimate",
  "vision-plus-premium-movies": "Vision+ Premium Movies",
  "vision-plus-premium-sports": "Vision+ Premium Sports",
  "vision-plus-premium-ultimate": "Vision+ Premium Ultimate",
  "wetv-vip": "WeTV VIP",
  "bstation-bilibili": "Bstation / Bilibili",
  genflix: "Genflix",
  myplay: "Myplay",
  "ip-public-static": "IP Public Static V4",
  "android-entertainment-box": "Android Entertainment Box",
  "router-plus": "Router Plus Wi-Fi",
  "router-pro": "Router Pro Wi-Fi",
  "wifi-mesh": "Wifi Mesh",
};

export function buatPetaNamaAddon(
  daftarPerangkat: ReadonlyArray<Pick<AddonPerangkatPublik, "slug" | "nama">>,
  daftarOtt: ReadonlyArray<Pick<AddonOttPublik, "slug" | "nama">>
): Record<string, string> {
  const peta: Record<string, string> = {};
  for (const item of daftarPerangkat) {
    peta[item.slug] = item.nama;
  }
  for (const item of daftarOtt) {
    peta[item.slug] = item.nama;
  }
  return peta;
}

export function formatNamaAddonDariSlug(
  slug: string,
  petaNamaAddon?: Record<string, string>
): string {
  const dariPeta = petaNamaAddon?.[slug];
  if (dariPeta) {
    return dariPeta;
  }
  const dikenal = NAMA_ADDON_BAWAAN[slug];
  if (dikenal) {
    return dikenal;
  }
  return slug
    .split("-")
    .filter(Boolean)
    .map((bagian) => bagian.charAt(0).toUpperCase() + bagian.slice(1))
    .join(" ");
}

export function ambilRincianHargaTampil(
  paket: Pick<
    PaketPublik,
    "kategori" | "hargaBulananIdr" | "hargaTermasukPpn" | "hargaCoretIdr" | "sumberSekunder"
  >,
  modePpn: ModePpn
): RincianHargaTampil {
  const akhiranPeriode: "/30 hari" | "/bulan" =
    paket.kategori === "myrepublic_air" ? "/30 hari" : "/bulan";

  if (paket.hargaBulananIdr === null) {
    return {
      hargaTampil: null,
      hargaCoretTampil: null,
      diskonPersen: null,
      akhiranPeriode,
      labelPpn: "Hubungi Sales untuk harga",
      hargaDasarIdr: null,
      nominalPpnIdr: null,
      totalTermasukPpnIdr: null,
    };
  }

  const termasukPpn = modePpn === true || modePpn === "termasuk";
  const totalTermasukPpnIdr = hitungHargaDenganPpn(paket.hargaBulananIdr, paket.hargaTermasukPpn);
  const hargaTampil = termasukPpn ? totalTermasukPpnIdr : paket.hargaBulananIdr;
  const hargaCoretTampil =
    paket.hargaCoretIdr !== null
      ? termasukPpn
        ? hitungHargaDenganPpn(paket.hargaCoretIdr, paket.hargaTermasukPpn)
        : paket.hargaCoretIdr
      : null;

  return {
    hargaTampil,
    hargaCoretTampil,
    diskonPersen: hitungDiskonPersen(paket.hargaBulananIdr, paket.hargaCoretIdr),
    akhiranPeriode,
    labelPpn: paket.sumberSekunder
      ? termasukPpn || paket.hargaTermasukPpn
        ? "Harga termasuk PPN 11% · Konfirmasi penawaran resmi melalui Sales Business"
        : "Belum termasuk PPN 11% · Konfirmasi penawaran resmi melalui Sales Business"
      : termasukPpn || paket.hargaTermasukPpn
        ? "Termasuk PPN 11%"
        : "Belum termasuk PPN 11%",
    hargaDasarIdr: paket.hargaTermasukPpn ? null : paket.hargaBulananIdr,
    nominalPpnIdr: paket.hargaTermasukPpn ? null : totalTermasukPpnIdr - paket.hargaBulananIdr,
    totalTermasukPpnIdr,
  };
}

export function buatTautanWaPaket(
  paket: Pick<
    PaketPublik,
    | "nama"
    | "kategori"
    | "subTab"
    | "kecepatanMbps"
    | "hargaBulananIdr"
    | "hargaTermasukPpn"
    | "hargaCoretIdr"
    | "sumberSekunder"
  >,
  modePpn: ModePpn,
  nomorWaSales: string | null
): string | null {
  const namaLengkap = formatNamaPaketLengkap(paket);
  const kecepatan = formatKecepatan(paket.kecepatanMbps);
  const { hargaTampil, akhiranPeriode } = ambilRincianHargaTampil(paket, modePpn);

  if (hargaTampil === null) {
    return buatTautanWa(
      nomorWaSales,
      `Halo Sales MyRepublic, saya ingin bertanya tentang paket ${namaLengkap} (${kecepatan}).`
    );
  }

  if (paket.sumberSekunder) {
    const keteranganPpn =
      modePpn === true || modePpn === "termasuk" || paket.hargaTermasukPpn
        ? "termasuk PPN 11%"
        : "belum termasuk PPN 11%";
    return buatTautanWa(
      nomorWaSales,
      `Halo Sales Business MyRepublic, saya ingin konfirmasi penawaran paket ${paket.nama} (${kecepatan}, ${formatRupiah(hargaTampil)}/bulan ${keteranganPpn}).`
    );
  }

  const keteranganTotal =
    modePpn === true || modePpn === "termasuk" || paket.hargaTermasukPpn
      ? " total termasuk PPN 11%"
      : " belum termasuk PPN 11%";
  return buatTautanWa(
    nomorWaSales,
    `Halo Sales MyRepublic, saya ingin bertanya tentang paket ${namaLengkap} (${kecepatan}, ${formatRupiah(hargaTampil)}${akhiranPeriode}${keteranganTotal}).`
  );
}

export interface PromoPublik {
  id: string;
  slug: string;
  nama: string;
  periode: string;
  periodeMulai: string | null;
  periodeSelesai: string | null;
  catatanPublik: string | null;
  deskripsi: string;
  gambarUrl: string | null;
}

export function buatTautanWaPromo(
  promo: Pick<PromoPublik, "nama" | "periode">,
  nomorWaSales: string | null
): string | null {
  return buatTautanWa(
    nomorWaSales,
    `Halo Sales MyRepublic, saya ingin mengambil promo "${promo.nama}" (periode: ${promo.periode}). Mohon info cara klaimnya.`
  );
}

export interface BannerBerandaPublik {
  id: string;
  slug: string;
  judul: string;
  alt: string;
  gambarUrl: string;
  tautanTujuan: string;
  urutan: number;
  tampilMulai: string | null;
  tampilSelesai: string | null;
}

export function isBannerBerandaTayang(
  tampilMulai: string | null,
  tampilSelesai: string | null,
  hariIniJakarta: string
): boolean {
  if (tampilMulai && tampilMulai > hariIniJakarta) {
    return false;
  }
  if (tampilSelesai && tampilSelesai < hariIniJakarta) {
    return false;
  }
  return true;
}

export interface ChannelOttPublik {
  id: string;
  slug: string;
  nama: string;
  tipe: "ott";
  gambarUrl: string | null;
}

export interface ChannelTvPublik {
  id: string;
  nomor: number;
  nama: string;
  gambarUrl: string | null;
}

export const DAFTAR_TOPIK_BANTUAN = [
  "Berlangganan",
  "Instalasi",
  "Tentang MyRepublic",
  "TV Kabel",
  "Layanan IP Publik",
  "Lain-lain",
] as const;

export type TopikBantuan = (typeof DAFTAR_TOPIK_BANTUAN)[number];

export interface FaqPublik {
  id: string;
  slug: string;
  topik: string;
  pertanyaan: string;
  jawaban: string;
  urutan: number;
}

export interface TestimoniPublik {
  id: string;
  slug: string;
  nama: string;
  segmen: string;
  kategori: string;
  teks: string;
  gambarUrl: string | null;
}

export interface AddonPerangkatPublik {
  id: string;
  slug: string;
  nama: string;
  hargaBulananIdr: number;
  hargaCoretIdr: number | null;
  benefit: string[];
  hargaTermasukPpn: boolean;
}

export interface AddonOttPublik {
  id: string;
  slug: string;
  nama: string;
  hargaBulananIdr: number;
  hargaCoretIdr: number | null;
  hargaTermasukPpn: boolean;
}

export interface KontakSalesPublik {
  kode: string;
  namaKontak: string;
  nomorWa: string | null;
  pesanPembukaUmum: string;
}

export interface RingkasanAddonDanTagihan {
  hasilEstimasi: HasilEstimasiTagihan | null;
  setAddonGratisPaket: Set<string>;
  setAddonGratisTerdeteksi: Set<string>;
  setAddonGratis: Set<string>;
  petaDurasiAddonGratis: Map<string, string>;
  setAddonDipilihManual: Set<string>;
  addonDipilihEfektif: string[];
  addonBerbayarSlugs: string[];
}

const ALIAS_ADDON_GRATIS: Record<string, string> = {
  wetv: "wetv-vip",
  bilibili: "bstation-bilibili",
};

function normalisasiNamaAddon(teks: string): string {
  return teks
    .toLowerCase()
    .replace("v+", "vision+")
    .replace(/[^a-z0-9+]+/g, " ")
    .trim();
}

function deteksiAddonGratisDariBenefit(
  benefit: ReadonlyArray<string>,
  daftarSlugAddon: ReadonlyArray<string>
): Map<string, string | null> {
  const petaNamaKeSlug = new Map<string, string>();
  for (const slug of daftarSlugAddon) {
    petaNamaKeSlug.set(normalisasiNamaAddon(slug.replace(/-/g, " ")), slug);
    const namaBawaan = NAMA_ADDON_BAWAAN[slug];
    if (namaBawaan) {
      petaNamaKeSlug.set(normalisasiNamaAddon(namaBawaan), slug);
    }
  }
  const hasil = new Map<string, string | null>();
  for (const item of benefit) {
    const durasi = item.match(/(\d+)\s*(bulan|bln|hari|tahun)\b/i);
    const bersih = item
      .replace(/^\s*(free|gratis)\s+/i, "")
      .replace(/\b(selama\s+)?\d+\s*(bulan|bln|hari|tahun)\b/gi, " ")
      .replace(/\s+(free|gratis)\s*$/i, "")
      .trim();
    if (bersih === item.trim()) {
      continue;
    }
    const kunci = normalisasiNamaAddon(bersih);
    const slug = petaNamaKeSlug.get(kunci) ?? ALIAS_ADDON_GRATIS[kunci.replace(/ /g, "")];
    if (slug && daftarSlugAddon.includes(slug)) {
      const labelDurasi = durasi
        ? `${durasi[1]} ${durasi[2].toLowerCase() === "bln" ? "bulan" : durasi[2].toLowerCase()}`
        : null;
      if (!hasil.has(slug) || labelDurasi) {
        hasil.set(slug, labelDurasi);
      }
    }
  }
  return hasil;
}

export function deteksiSlugAddonGratisDariBenefit(
  benefit: ReadonlyArray<string>,
  daftarSlugAddon: ReadonlyArray<string>
): string[] {
  return [...deteksiAddonGratisDariBenefit(benefit, daftarSlugAddon).keys()];
}

export function deteksiDurasiAddonGratisDariBenefit(
  benefit: ReadonlyArray<string>,
  daftarSlugAddon: ReadonlyArray<string>
): Map<string, string> {
  return new Map(
    [...deteksiAddonGratisDariBenefit(benefit, daftarSlugAddon)].filter(
      (item): item is [string, string] => item[1] !== null
    )
  );
}

export function hitungRingkasanAddonDanTagihan(
  paketTerpilih: PaketPublik | null,
  daftarAddonPerangkat: ReadonlyArray<KomponenTagihanAddon>,
  daftarAddonOtt: ReadonlyArray<KomponenTagihanAddon>,
  addonManualSlugs: ReadonlyArray<string>
): RingkasanAddonDanTagihan {
  const paketBusiness = paketTerpilih?.kategori === "business";
  const daftarAddonOttEfektif = paketBusiness ? [] : daftarAddonOtt;
  const setSlugAddonOtt = new Set(daftarAddonOtt.map((addon) => addon.slug));
  const addonManualEfektif = paketBusiness
    ? addonManualSlugs.filter((slug) => !setSlugAddonOtt.has(slug))
    : addonManualSlugs;
  const addonGratisPaketEfektif = paketBusiness
    ? (paketTerpilih?.addonGratis ?? []).filter((slug) => !setSlugAddonOtt.has(slug))
    : (paketTerpilih?.addonGratis ?? []);
  const setAddonGratisPaket = new Set(addonGratisPaketEfektif);
  const setAddonDipilihManual = new Set(addonManualEfektif);
  const semuaAddonKomponen: KomponenTagihanAddon[] = [
    ...daftarAddonPerangkat,
    ...daftarAddonOttEfektif,
  ].map((item) => ({
    slug: item.slug,
    hargaBulananIdr: item.hargaBulananIdr,
    hargaTermasukPpn: item.hargaTermasukPpn,
  }));

  const slugGratisDariBenefit = paketTerpilih
    ? deteksiSlugAddonGratisDariBenefit(
        paketTerpilih.benefit,
        semuaAddonKomponen.map((addon) => addon.slug)
      )
    : [];
  const petaDurasiAddonGratis = paketTerpilih
    ? deteksiDurasiAddonGratisDariBenefit(
        paketTerpilih.benefit,
        semuaAddonKomponen.map((addon) => addon.slug)
      )
    : new Map<string, string>();
  const setAddonGratisPaketEfektif = new Set([...setAddonGratisPaket, ...slugGratisDariBenefit]);

  const daftarAddonUntukHitung = semuaAddonKomponen.filter(
    (addon) => setAddonDipilihManual.has(addon.slug) || setAddonGratisPaketEfektif.has(addon.slug)
  );

  const hasilEstimasi = paketTerpilih
    ? hitungEstimasiTagihan(
        {
          ...paketTerpilih,
          hargaTermasukPpn: paketTerpilih.hargaTermasukPpn,
          addonGratis: [...setAddonGratisPaketEfektif],
        },
        daftarAddonUntukHitung
      )
    : null;

  const setAddonGratisTerdeteksi = new Set(hasilEstimasi?.slugAddonGratisTerdeteksi ?? []);
  const setAddonGratis = new Set([...setAddonGratisPaket, ...setAddonGratisTerdeteksi]);
  const addonDipilihEfektif = Array.from(
    new Set([...addonGratisPaketEfektif, ...addonManualEfektif])
  );
  const addonBerbayarSlugs = addonManualEfektif.filter((slug) => !setAddonGratis.has(slug));

  return {
    hasilEstimasi,
    setAddonGratisPaket,
    setAddonGratisTerdeteksi,
    setAddonGratis,
    petaDurasiAddonGratis,
    setAddonDipilihManual,
    addonDipilihEfektif,
    addonBerbayarSlugs,
  };
}

export function formatBenefitPublik(benefit: string): string {
  const teks = benefit.trim();
  const instalasiGratisSenilai = teks.match(/^gratis instalasi\s+(Rp[\d.]+)$/i);
  if (instalasiGratisSenilai) {
    return `Instalasi gratis (senilai ${instalasiGratisSenilai[1]})`;
  }
  if (/^include ont\/modem$/i.test(teks)) {
    return "ONT/modem termasuk paket";
  }
  return teks;
}

export function rapikanJawabanFaqPublik(jawaban: string): string {
  return jawaban.replace(
    /^Biaya berlangganan paket utama dan pajak 11%\./,
    "Harga besar pada kartu paket sudah termasuk PPN 11%, jadi tidak ditambah pajak lagi. Rincian harga dasar + PPN tercantum di bawah harga besar tiap kartu."
  );
}

export function ambilBiayaInstalasiIdr(paket: Pick<PaketPublik, "benefit">): number | null {
  for (const item of paket.benefit) {
    const teks = item.trim();
    if (/^gratis instalasi/i.test(teks) || /^instalasi gratis$/i.test(teks)) {
      return 0;
    }
    const berbayar = teks.match(/^biaya instalasi\s+Rp([\d.]+)$/i);
    if (berbayar) {
      return Number(berbayar[1].replace(/\./g, ""));
    }
  }
  return null;
}

export function ambilLabelBiayaInstalasi(paket: Pick<PaketPublik, "benefit">): string | null {
  for (const item of paket.benefit) {
    const teks = item.trim();
    const gratisSenilai = teks.match(/^gratis instalasi\s+(Rp[\d.]+)$/i);
    if (gratisSenilai) {
      return `Gratis (senilai ${gratisSenilai[1]})`;
    }
    const berbayar = teks.match(/^biaya instalasi\s+(Rp[\d.]+)$/i);
    if (berbayar) {
      return berbayar[1];
    }
    if (/^instalasi gratis$/i.test(teks)) {
      return "Gratis";
    }
  }
  return null;
}
