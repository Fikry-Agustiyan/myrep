import { normalisasiSlugLokasi } from "@/lib/validasi/url-dan-formulir";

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
  | "terjangkau"
  | "belum_terjangkau_air"
  | "belum_terjangkau"
  | "tidak_ditemukan";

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
