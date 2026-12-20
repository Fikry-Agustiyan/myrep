import { z } from "zod";
import { PESAN_ERROR } from "./kode-error";
import { isTeksPublikPromoAman } from "./promo";
import { PANJANG_MAKSIMAL_SLUG, REGEX_SLUG } from "./slug";
import {
  isTautanTujuanBannerValid,
  isUrlArtikelResmiValid,
  isUrlGambarLangsungValid,
  isUrlStorageMediaProyek,
} from "./url-dan-formulir";

const REGEX_TANGGAL_ISO = /^\d{4}-\d{2}-\d{2}$/;

export const DAFTAR_KATEGORI_PAKET_ADMIN = [
  "internet_only",
  "internet_streaming",
  "internet_tv",
  "mygamer",
  "myrepublic_air",
  "business",
] as const;

export function parseDaftarBaris(teks: string): string[] {
  return teks
    .split(/\r?\n/)
    .map((baris) => baris.trim())
    .filter((baris) => baris.length > 0);
}

function isTanggalIsoValid(nilai: string): boolean {
  if (!REGEX_TANGGAL_ISO.test(nilai)) {
    return false;
  }
  const [tahun, bulan, hari] = nilai.split("-").map(Number);
  const tanggal = new Date(Date.UTC(tahun, bulan - 1, hari));
  return (
    tanggal.getUTCFullYear() === tahun &&
    tanggal.getUTCMonth() === bulan - 1 &&
    tanggal.getUTCDate() === hari
  );
}

function buatSkemaSlug(pesanWajib: string) {
  return z
    .string()
    .trim()
    .min(1, pesanWajib)
    .max(PANJANG_MAKSIMAL_SLUG, PESAN_ERROR.TEKS_TERLALU_PANJANG)
    .regex(REGEX_SLUG, "Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung");
}

function buatSkemaTeksWajib(maks: number, pesanWajib: string) {
  return z.string().trim().min(1, pesanWajib).max(maks, PESAN_ERROR.TEKS_TERLALU_PANJANG);
}

function buatSkemaTeksNullable(maks: number) {
  return z
    .string()
    .trim()
    .max(maks, PESAN_ERROR.TEKS_TERLALU_PANJANG)
    .nullish()
    .transform((nilai) => (nilai && nilai.length > 0 ? nilai : null));
}

const skemaSumberAdmin = z
  .string()
  .trim()
  .max(300, PESAN_ERROR.TEKS_TERLALU_PANJANG)
  .optional()
  .transform((nilai) => (nilai && nilai.length > 0 ? nilai : "Admin CMS"));

const skemaUrlGambarNullable = z
  .string()
  .trim()
  .max(1000, PESAN_ERROR.TEKS_TERLALU_PANJANG)
  .nullish()
  .transform((nilai) => (nilai && nilai.length > 0 ? nilai : null))
  .refine(
    (nilai) => nilai === null || isUrlGambarLangsungValid(nilai) || isUrlStorageMediaProyek(nilai),
    PESAN_ERROR.URL_GAMBAR_TIDAK_VALID
  );

const skemaTanggalNullable = z
  .string()
  .trim()
  .max(20, PESAN_ERROR.TEKS_TERLALU_PANJANG)
  .nullish()
  .transform((nilai) => (nilai && nilai.length > 0 ? nilai : null))
  .refine(
    (nilai) => nilai === null || isTanggalIsoValid(nilai),
    "Format tanggal harus YYYY-MM-DD yang valid"
  );

export const skemaIdUuidAdmin = z.uuid(PESAN_ERROR.DATA_TIDAK_VALID);

export const skemaToggleTerbitAdmin = z.object({
  id: skemaIdUuidAdmin,
  sudahTerbit: z.boolean(),
});

export const skemaPaketAdmin = z.object({
  id: skemaIdUuidAdmin.optional(),
  slug: buatSkemaSlug("Slug paket wajib diisi"),
  nama: buatSkemaTeksWajib(120, "Nama paket wajib diisi"),
  kategori: z.enum(DAFTAR_KATEGORI_PAKET_ADMIN, "Kategori paket tidak valid"),
  subTab: buatSkemaTeksNullable(80),
  kecepatanMbps: z
    .number({ error: "Kecepatan harus berupa angka" })
    .int("Kecepatan harus berupa bilangan bulat")
    .positive("Kecepatan harus lebih dari 0 Mbps")
    .max(100000, "Kecepatan melebihi batas maksimal"),
  kecepatanBoosterMbps: z
    .number({ error: "Kecepatan booster harus berupa angka" })
    .int("Kecepatan booster harus berupa bilangan bulat")
    .positive("Kecepatan booster harus lebih dari 0 Mbps")
    .max(100000, "Kecepatan booster melebihi batas maksimal")
    .nullable(),
  hargaBulananIdr: z
    .number({ error: "Harga bulanan harus berupa angka" })
    .int("Harga bulanan harus berupa bilangan bulat")
    .positive("Harga bulanan harus lebih dari Rp0")
    .max(100000000, "Harga bulanan melebihi batas maksimal")
    .nullable(),
  hargaTermasukPpn: z.boolean().default(false),
  hargaCoretIdr: z
    .number({ error: "Harga coret harus berupa angka" })
    .int("Harga coret harus berupa bilangan bulat")
    .positive("Harga coret harus lebih dari Rp0")
    .max(100000000, "Harga coret melebihi batas maksimal")
    .nullable(),
  idealPerangkat: buatSkemaTeksNullable(100),
  maksPerangkat: z
    .number({ error: "Maksimal perangkat harus berupa angka" })
    .int("Maksimal perangkat harus berupa bilangan bulat")
    .positive("Maksimal perangkat harus lebih dari 0")
    .max(10000, "Maksimal perangkat melebihi batas maksimal")
    .nullable(),
  addonGratis: z
    .array(buatSkemaTeksWajib(120, "Slug add-on tidak boleh kosong"))
    .max(30, "Jumlah add-on gratis melebihi batas maksimal")
    .default([]),
  labelUnggulan: buatSkemaTeksNullable(80),
  benefit: z
    .array(buatSkemaTeksWajib(200, "Poin benefit tidak boleh kosong"))
    .max(30, "Jumlah benefit melebihi batas maksimal")
    .default([]),
  catatan: buatSkemaTeksNullable(2000),
  catatanPublik: buatSkemaTeksNullable(500),
  sumber: skemaSumberAdmin,
  sudahTerbit: z.boolean().default(false),
  sumberSekunder: z.boolean().default(false),
});

export const skemaPromoAdmin = z
  .object({
    id: skemaIdUuidAdmin.optional(),
    slug: buatSkemaSlug("Slug promo wajib diisi"),
    nama: buatSkemaTeksWajib(160, "Nama promo wajib diisi"),
    periode: buatSkemaTeksWajib(200, "Periode promo wajib diisi"),
    periodeMulai: skemaTanggalNullable,
    periodeSelesai: skemaTanggalNullable,
    deskripsi: buatSkemaTeksWajib(2000, "Deskripsi promo wajib diisi"),
    gambarUrl: skemaUrlGambarNullable,
    catatan: buatSkemaTeksNullable(2000),
    catatanPublik: buatSkemaTeksNullable(500),
    sumber: skemaSumberAdmin,
    sudahTerbit: z.boolean().default(false),
  })
  .refine(
    (data) =>
      data.periodeMulai === null ||
      data.periodeSelesai === null ||
      data.periodeSelesai >= data.periodeMulai,
    {
      path: ["periodeSelesai"],
      message: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai",
    }
  )
  .superRefine((data, konteks) => {
    for (const field of ["nama", "periode", "deskripsi", "catatanPublik"] as const) {
      if (!isTeksPublikPromoAman(data[field])) {
        konteks.addIssue({
          code: "custom",
          path: [field],
          message: "Teks publik promo tidak boleh memuat catatan internal",
        });
      }
    }
  });

export const skemaBannerBerandaAdmin = z.object({
  id: skemaIdUuidAdmin.optional(),
  slug: buatSkemaSlug("Slug banner wajib diisi"),
  judul: buatSkemaTeksWajib(160, "Judul banner wajib diisi"),
  alt: buatSkemaTeksWajib(300, "Teks alternatif banner wajib diisi"),
  gambarUrl: z
    .string()
    .trim()
    .min(1, "Gambar banner wajib diisi")
    .max(1000, PESAN_ERROR.TEKS_TERLALU_PANJANG)
    .refine(
      (nilai) => isUrlGambarLangsungValid(nilai) || isUrlStorageMediaProyek(nilai),
      PESAN_ERROR.URL_GAMBAR_TIDAK_VALID
    ),
  tautanTujuan: z
    .string()
    .trim()
    .min(1, "Tautan tujuan banner wajib diisi")
    .max(1000, PESAN_ERROR.TEKS_TERLALU_PANJANG)
    .refine(
      isTautanTujuanBannerValid,
      "Tautan tujuan harus berupa rute internal yang tersedia atau URL HTTPS publik yang valid"
    ),
  urutan: z
    .number({ error: "Urutan banner harus berupa angka" })
    .int("Urutan banner harus berupa bilangan bulat")
    .min(1, "Urutan banner minimal 1")
    .max(9999, "Urutan banner melebihi batas maksimal"),
  sudahTerbit: z.boolean().default(false),
});

export const skemaPindahBannerBerandaAdmin = z.object({
  id: skemaIdUuidAdmin,
  arah: z.enum(["naik", "turun"], "Arah perpindahan banner tidak valid"),
});

export const skemaChannelTvAdmin = z.object({
  id: skemaIdUuidAdmin.optional(),
  nomor: z
    .number({ error: "Nomor channel harus berupa angka" })
    .int("Nomor channel harus berupa bilangan bulat")
    .min(1, "Nomor channel minimal 1")
    .max(9999, "Nomor channel maksimal 9999"),
  nama: buatSkemaTeksWajib(120, "Nama channel TV wajib diisi"),
  gambarUrl: skemaUrlGambarNullable,
  sudahTerbit: z.boolean().default(false),
  sumber: skemaSumberAdmin,
});

export const skemaChannelOttAdmin = z.object({
  id: skemaIdUuidAdmin.optional(),
  slug: buatSkemaSlug("Slug channel OTT wajib diisi"),
  nama: buatSkemaTeksWajib(120, "Nama channel OTT wajib diisi"),
  gambarUrl: skemaUrlGambarNullable,
  sudahTerbit: z.boolean().default(false),
  sumber: skemaSumberAdmin,
});

export const skemaAreaKotaAdmin = z.object({
  id: skemaIdUuidAdmin.optional(),
  slug: buatSkemaSlug("Slug kota wajib diisi"),
  nama: buatSkemaTeksWajib(120, "Nama kota atau kabupaten wajib diisi"),
  jenis: z.enum(["kota", "kabupaten"], "Jenis wilayah harus kota atau kabupaten"),
  provinsiId: z.uuid(PESAN_ERROR.PROVINSI_WAJIB_DIPILIH),
  terjangkau: z.boolean().default(false),
  sudahTerbit: z.boolean().default(false),
  sumber: skemaSumberAdmin,
});

export const skemaAreaKecamatanAdmin = z.object({
  id: skemaIdUuidAdmin.optional(),
  slug: buatSkemaSlug("Slug kecamatan wajib diisi"),
  nama: buatSkemaTeksWajib(120, "Nama kecamatan wajib diisi"),
  kotaId: z.uuid(PESAN_ERROR.KOTA_WAJIB_DIPILIH),
  sudahTerbit: z.boolean().default(false),
  catatan: buatSkemaTeksNullable(1000),
});

export const skemaProvinsiAdmin = z.object({
  id: skemaIdUuidAdmin.optional(),
  slug: buatSkemaSlug("Slug provinsi wajib diisi"),
  nama: buatSkemaTeksWajib(120, "Nama provinsi wajib diisi"),
  urutan: z
    .number({ error: "Urutan provinsi harus berupa angka" })
    .int("Urutan provinsi harus berupa bilangan bulat")
    .min(1, "Urutan provinsi minimal 1")
    .max(999, "Urutan provinsi maksimal 999"),
  wilayahAir: z.boolean().default(false),
  sumber: skemaSumberAdmin,
});

export const skemaStatistikAreaAdmin = z.object({
  id: skemaIdUuidAdmin.optional(),
  kode: z
    .string()
    .trim()
    .min(1, "Kode statistik wajib diisi")
    .max(60, PESAN_ERROR.TEKS_TERLALU_PANJANG)
    .default("nasional"),
  kota: z
    .number({ error: "Jumlah kota harus berupa angka" })
    .int("Jumlah kota harus berupa bilangan bulat")
    .nonnegative("Jumlah kota tidak boleh negatif")
    .max(10000, "Jumlah kota melebihi batas maksimal"),
  kabupaten: z
    .number({ error: "Jumlah kabupaten harus berupa angka" })
    .int("Jumlah kabupaten harus berupa bilangan bulat")
    .nonnegative("Jumlah kabupaten tidak boleh negatif")
    .max(10000, "Jumlah kabupaten melebihi batas maksimal"),
  totalKotaKabupaten: z
    .number({ error: "Total kota dan kabupaten harus berupa angka" })
    .int("Total kota dan kabupaten harus berupa bilangan bulat")
    .nonnegative("Total kota dan kabupaten tidak boleh negatif")
    .max(20000, "Total kota dan kabupaten melebihi batas maksimal"),
  sumber: skemaSumberAdmin,
});

export const skemaFaqAdmin = z.object({
  id: skemaIdUuidAdmin.optional(),
  slug: buatSkemaSlug("Slug FAQ wajib diisi"),
  topik: buatSkemaTeksWajib(100, "Topik FAQ wajib diisi"),
  pertanyaan: buatSkemaTeksWajib(500, "Pertanyaan FAQ wajib diisi"),
  jawaban: buatSkemaTeksWajib(4000, "Jawaban FAQ wajib diisi"),
  urutan: z
    .number({ error: "Urutan FAQ harus berupa angka" })
    .int("Urutan FAQ harus berupa bilangan bulat")
    .min(1, "Urutan FAQ minimal 1")
    .max(9999, "Urutan FAQ melebihi batas maksimal"),
  sudahTerbit: z.boolean().default(false),
  sumber: skemaSumberAdmin,
});

export const skemaCabangAdmin = z.object({
  id: skemaIdUuidAdmin.optional(),
  slug: buatSkemaSlug("Slug cabang wajib diisi"),
  nama: buatSkemaTeksWajib(150, "Nama cabang wajib diisi"),
  alamat: buatSkemaTeksWajib(500, "Alamat cabang wajib diisi"),
  sudahTerbit: z.boolean().default(false),
  sumber: skemaSumberAdmin,
});

export const skemaArtikelAdmin = z.object({
  id: skemaIdUuidAdmin.optional(),
  slug: buatSkemaSlug("Slug artikel wajib diisi"),
  judul: buatSkemaTeksWajib(300, "Judul artikel wajib diisi"),
  url: z
    .string()
    .trim()
    .min(1, "URL artikel wajib diisi")
    .max(1000, PESAN_ERROR.TEKS_TERLALU_PANJANG)
    .refine(isUrlArtikelResmiValid, PESAN_ERROR.URL_ARTIKEL_TIDAK_VALID),
  gambarUrl: skemaUrlGambarNullable,
  sudahTerbit: z.boolean().default(false),
  sumber: skemaSumberAdmin,
});

export const skemaTestimoniAdmin = z.object({
  id: skemaIdUuidAdmin.optional(),
  slug: buatSkemaSlug("Slug testimoni wajib diisi"),
  nama: buatSkemaTeksWajib(120, "Nama pelanggan wajib diisi"),
  segmen: buatSkemaTeksWajib(100, "Segmen testimoni wajib diisi"),
  kategori: buatSkemaTeksWajib(100, "Kategori testimoni wajib diisi"),
  teks: buatSkemaTeksWajib(1500, "Isi testimoni wajib diisi"),
  gambarUrl: skemaUrlGambarNullable,
  sudahTerbit: z.boolean().default(false),
  sumber: skemaSumberAdmin,
});

export const skemaAddonPerangkatAdmin = z.object({
  id: skemaIdUuidAdmin.optional(),
  slug: buatSkemaSlug("Slug add-on perangkat wajib diisi"),
  nama: buatSkemaTeksWajib(150, "Nama add-on perangkat wajib diisi"),
  hargaBulananIdr: z
    .number({ error: "Harga bulanan harus berupa angka" })
    .int("Harga bulanan harus berupa bilangan bulat")
    .positive("Harga bulanan harus lebih dari Rp0")
    .max(100000000, "Harga bulanan melebihi batas maksimal"),
  hargaCoretIdr: z
    .number({ error: "Harga coret harus berupa angka" })
    .int("Harga coret harus berupa bilangan bulat")
    .positive("Harga coret harus lebih dari Rp0")
    .max(100000000, "Harga coret melebihi batas maksimal")
    .nullable(),
  benefit: z
    .array(buatSkemaTeksWajib(200, "Poin benefit tidak boleh kosong"))
    .max(30, "Jumlah benefit melebihi batas maksimal")
    .default([]),
  hargaTermasukPpn: z.boolean().default(false),
  catatan: buatSkemaTeksNullable(1000),
  sumber: skemaSumberAdmin,
  sudahTerbit: z.boolean().default(false),
});

export const skemaAddonOttAdmin = z.object({
  id: skemaIdUuidAdmin.optional(),
  slug: buatSkemaSlug("Slug add-on OTT wajib diisi"),
  nama: buatSkemaTeksWajib(150, "Nama add-on OTT wajib diisi"),
  hargaBulananIdr: z
    .number({ error: "Harga bulanan harus berupa angka" })
    .int("Harga bulanan harus berupa bilangan bulat")
    .positive("Harga bulanan harus lebih dari Rp0")
    .max(100000000, "Harga bulanan melebihi batas maksimal"),
  hargaCoretIdr: z
    .number({ error: "Harga coret harus berupa angka" })
    .int("Harga coret harus berupa bilangan bulat")
    .positive("Harga coret harus lebih dari Rp0")
    .max(100000000, "Harga coret melebihi batas maksimal")
    .nullable(),
  catatan: buatSkemaTeksNullable(1000),
  hargaTermasukPpn: z.boolean().default(false),
  sumber: skemaSumberAdmin,
  sudahTerbit: z.boolean().default(false),
});

export const skemaTambahPenggunaAdmin = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email pengguna wajib diisi")
    .max(254, PESAN_ERROR.TEKS_TERLALU_PANJANG)
    .pipe(z.email(PESAN_ERROR.EMAIL_TIDAK_VALID))
    .transform((nilai) => nilai.toLowerCase()),
  kataSandi: z
    .string()
    .min(8, "Kata sandi minimal 8 karakter")
    .max(128, PESAN_ERROR.TEKS_TERLALU_PANJANG),
  peran: z.enum(["admin", "editor", "viewer"], "Peran pengguna tidak valid"),
});

export const skemaUbahPeranPenggunaAdmin = z.object({
  id: skemaIdUuidAdmin,
  peran: z.enum(["admin", "editor", "viewer"], "Peran pengguna tidak valid"),
});

export const skemaResetSandiPenggunaAdmin = z.object({
  id: skemaIdUuidAdmin,
});

export type MasukanPaketAdmin = z.input<typeof skemaPaketAdmin>;
export type DataPaketTervalidasi = z.output<typeof skemaPaketAdmin>;
export type MasukanPromoAdmin = z.input<typeof skemaPromoAdmin>;
export type DataPromoTervalidasi = z.output<typeof skemaPromoAdmin>;
export type MasukanBannerBerandaAdmin = z.input<typeof skemaBannerBerandaAdmin>;
export type DataBannerBerandaTervalidasi = z.output<typeof skemaBannerBerandaAdmin>;
export type MasukanTambahPenggunaAdmin = z.input<typeof skemaTambahPenggunaAdmin>;
export type DataTambahPenggunaAdmin = z.output<typeof skemaTambahPenggunaAdmin>;
export type MasukanUbahPeranPenggunaAdmin = z.input<typeof skemaUbahPeranPenggunaAdmin>;
export type MasukanResetSandiPenggunaAdmin = z.input<typeof skemaResetSandiPenggunaAdmin>;

export {
  buatResponsErrorDariPesan as buatResponsErrorValidasi,
  petakanErrorZod as petakanErrorSkemaAdmin,
} from "./kode-error";
