import {
  formatKecepatan,
  formatRupiah,
  hitungDiskonPersen,
  hitungEstimasiTagihan,
  hitungHargaDenganPpn,
  type HasilEstimasiTagihan,
  type KomponenTagihanAddon,
} from "@/lib/validasi/harga-dan-ppn";
import { normalisasiSlugLokasi } from "@/lib/validasi/url-dan-formulir";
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

export const LABEL_KATEGORI_PAKET: Record<KategoriPaket, string> = {
  internet_only: "Internet Only",
  internet_streaming: "Internet + Streaming",
  internet_tv: "Internet + TV",
  mygamer: "MyGamer",
  myrepublic_air: "MyRepublic Air",
  business: "Business",
};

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
    };
  }

  if (paket.sumberSekunder || paket.kategori === "business") {
    return {
      hargaTampil: paket.hargaBulananIdr,
      hargaCoretTampil: paket.hargaCoretIdr,
      diskonPersen: hitungDiskonPersen(paket.hargaBulananIdr, paket.hargaCoretIdr),
      akhiranPeriode,
      labelPpn: "Estimasi harga termasuk PPN · Konfirmasi penawaran resmi melalui Sales Business",
    };
  }

  const termasukPpn = modePpn === true || modePpn === "termasuk";
  const hargaTampil = termasukPpn
    ? hitungHargaDenganPpn(paket.hargaBulananIdr, paket.hargaTermasukPpn)
    : paket.hargaBulananIdr;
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
    labelPpn: termasukPpn || paket.hargaTermasukPpn ? "Termasuk PPN 11%" : "Belum termasuk PPN 11%",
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
  nomorWaSales: string
): string {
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
    return buatTautanWa(
      nomorWaSales,
      `Halo Sales Business MyRepublic, saya ingin konfirmasi penawaran paket ${paket.nama} (${kecepatan}, estimasi ${formatRupiah(hargaTampil)}/bulan).`
    );
  }

  return buatTautanWa(
    nomorWaSales,
    `Halo Sales MyRepublic, saya ingin bertanya tentang paket ${namaLengkap} (${kecepatan}, ${formatRupiah(hargaTampil)}${akhiranPeriode}).`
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

export interface BannerBerandaPublik {
  id: string;
  slug: string;
  judul: string;
  alt: string;
  gambarUrl: string;
  tautanTujuan: string;
  urutan: number;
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

export interface CabangPublik {
  id: string;
  slug: string;
  nama: string;
  alamat: string;
}

export interface ArtikelPublik {
  id: string;
  slug: string;
  judul: string;
  url: string;
  gambarUrl: string | null;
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

export interface ProvinsiPublik {
  id: string;
  slug: string;
  nama: string;
  urutan: number;
  wilayahAir: boolean;
}

export interface KotaPublik {
  id: string;
  slug: string;
  nama: string;
  jenis: string;
  provinsiId: string;
  terjangkau: boolean;
}

export interface KecamatanPublik {
  id: string;
  slug: string;
  nama: string;
  kotaId: string;
}

export interface StatistikAreaPublik {
  kode: string;
  kota: number;
  kabupaten: number;
  totalKotaKabupaten: number;
}

export interface KontakSalesPublik {
  kode: string;
  namaKontak: string;
  nomorWa: string;
  pesanPembukaUmum: string;
}

export type StatusCakupan =
  "terjangkau" | "belum_terjangkau_air" | "belum_terjangkau" | "tidak_ditemukan";

export interface HasilCakupanLokasi {
  status: StatusCakupan;
  kueri: string;
  pesan: string;
  kotaCocok: KotaPublik | null;
  provinsiCocok: ProvinsiPublik | null;
  daftarPaket: PaketPublik[];
}

function cocokkanEntitas<T extends { slug: string; nama: string }>(
  daftar: T[],
  kueriSlug: string,
  kueriKecil: string
): T | null {
  const persisSlug = daftar.find((item) => item.slug === kueriSlug);
  if (persisSlug) {
    return persisSlug;
  }

  const muatSlug = daftar.find((item) => item.slug.includes(kueriSlug));
  if (muatSlug) {
    return muatSlug;
  }

  return daftar.find((item) => item.nama.toLowerCase().includes(kueriKecil)) ?? null;
}

export function evaluasiCakupanLokasi(
  kueri: string,
  daftarKota: KotaPublik[],
  daftarProvinsi: ProvinsiPublik[],
  daftarKecamatan: KecamatanPublik[],
  daftarPaket: PaketPublik[]
): HasilCakupanLokasi {
  const kueriSlug = normalisasiSlugLokasi(kueri);
  const kueriKecil = kueri.trim().toLowerCase();

  if (!kueriSlug || !kueriKecil) {
    return {
      status: "tidak_ditemukan",
      kueri,
      pesan: "Lokasi tidak ditemukan / belum terdaftar",
      kotaCocok: null,
      provinsiCocok: null,
      daftarPaket: [],
    };
  }

  let kotaCocok = cocokkanEntitas(daftarKota, kueriSlug, kueriKecil);

  if (!kotaCocok) {
    const kecamatanCocok = cocokkanEntitas(daftarKecamatan, kueriSlug, kueriKecil);
    if (kecamatanCocok) {
      kotaCocok = daftarKota.find((kota) => kota.id === kecamatanCocok.kotaId) ?? null;
    }
  }

  if (!kotaCocok) {
    return {
      status: "tidak_ditemukan",
      kueri,
      pesan: "Lokasi tidak ditemukan / belum terdaftar",
      kotaCocok: null,
      provinsiCocok: null,
      daftarPaket: [],
    };
  }

  const provinsiCocok =
    daftarProvinsi.find((provinsi) => provinsi.id === kotaCocok.provinsiId) ?? null;
  const wilayahAir = provinsiCocok?.wilayahAir ?? false;
  const paketResidensial = daftarPaket.filter(
    (item) => item.sudahTerbit === true && item.kategori !== "business"
  );

  if (kotaCocok.terjangkau) {
    return {
      status: "terjangkau",
      kueri,
      pesan: "Lokasi Anda terjangkau jaringan MyRepublic.",
      kotaCocok,
      provinsiCocok,
      daftarPaket: wilayahAir
        ? paketResidensial
        : paketResidensial.filter((item) => item.kategori !== "myrepublic_air"),
    };
  }

  if (wilayahAir) {
    return {
      status: "belum_terjangkau_air",
      kueri,
      pesan: "Lokasi belum terjangkau jaringan Fiber",
      kotaCocok,
      provinsiCocok,
      daftarPaket: paketResidensial.filter((item) => item.kategori === "myrepublic_air"),
    };
  }

  return {
    status: "belum_terjangkau",
    kueri,
    pesan: "Lokasi belum terjangkau jaringan Fiber",
    kotaCocok,
    provinsiCocok,
    daftarPaket: [],
  };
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
  const setAddonGratisPaket = new Set(paketTerpilih?.addonGratis ?? []);
  const setAddonDipilihManual = new Set(addonManualSlugs);
  const semuaAddonKomponen: KomponenTagihanAddon[] = [
    ...daftarAddonPerangkat,
    ...daftarAddonOtt,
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
        { ...paketTerpilih, addonGratis: [...setAddonGratisPaketEfektif] },
        daftarAddonUntukHitung
      )
    : null;

  const setAddonGratisTerdeteksi = new Set(hasilEstimasi?.slugAddonGratisTerdeteksi ?? []);
  const setAddonGratis = new Set([...setAddonGratisPaket, ...setAddonGratisTerdeteksi]);
  const addonDipilihEfektif = Array.from(
    new Set([...(paketTerpilih?.addonGratis ?? []), ...addonManualSlugs])
  );
  const addonBerbayarSlugs = addonManualSlugs.filter((slug) => !setAddonGratis.has(slug));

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
