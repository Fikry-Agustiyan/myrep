import { z } from "zod";
import { normalisasiNomorWa } from "@/lib/whatsapp/buat-tautan-wa";
import {
  KODE_ERROR,
  PESAN_ERROR,
  buatResponsError,
  type KodeError,
  type ResponsError,
} from "./kode-error";

export const REGEX_TELEPON_ID = /^(\+62|62|0)8[1-9][0-9]{7,11}$/;
export const REGEX_NEXT_ADMIN = /^\/admin(\/[a-z0-9-]*)*$/;

const REGEX_IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;
const REGEX_IP_NUMERIK = /^\d+(\.\d+)+$/;

export function validasiNextAdmin(nilai: string | null | undefined): string {
  if (!nilai) {
    return "/admin";
  }
  return REGEX_NEXT_ADMIN.test(nilai) ? nilai : "/admin";
}

export function isUrlGambarLangsungValid(rawUrl: string): boolean {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return false;
  }

  if (url.protocol !== "https:") {
    return false;
  }

  const hostname = url.hostname.toLowerCase();
  if (!hostname || hostname === "localhost" || hostname.endsWith(".localhost")) {
    return false;
  }
  if (!hostname.includes(".")) {
    return false;
  }
  if (REGEX_IPV4.test(hostname) || REGEX_IP_NUMERIK.test(hostname)) {
    return false;
  }
  if (hostname.startsWith("[") || hostname.includes(":")) {
    return false;
  }
  if (url.pathname.toLowerCase().includes("images/image-x.png")) {
    return false;
  }

  return true;
}

export function isUrlStorageMediaProyek(rawUrl: string): boolean {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    return false;
  }
  try {
    const target = new URL(rawUrl);
    const sumber = new URL(supabaseUrl);
    return (
      target.protocol === "https:" &&
      target.hostname === sumber.hostname &&
      target.pathname.startsWith("/storage/v1/object/public/media/")
    );
  } catch {
    return false;
  }
}

export function isUrlArtikelResmiValid(rawUrl: string): boolean {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return false;
  }

  const hostname = url.hostname.toLowerCase();
  return (
    url.protocol === "https:" &&
    (hostname === "www.myrepublic.co.id" || hostname === "myrepublic.co.id")
  );
}

export function escapePolaLike(teks: string): string {
  return teks.replace(/[\\%_]/g, (karakter) => `\\${karakter}`);
}

export function normalisasiSlugLokasi(teks: string): string {
  return teks
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const skemaKontakSales = z.object({
  nama_kontak: z
    .string()
    .trim()
    .min(1, PESAN_ERROR.NAMA_WAJIB_DIISI)
    .max(100, PESAN_ERROR.TEKS_TERLALU_PANJANG),
  nomor_wa: z
    .string()
    .trim()
    .min(1, PESAN_ERROR.NOMOR_WA_TIDAK_VALID)
    .max(25, PESAN_ERROR.TEKS_TERLALU_PANJANG)
    .transform((nilai, ctx) => {
      const ternormalisasi = normalisasiNomorWa(nilai);
      if (!ternormalisasi) {
        ctx.addIssue({
          code: "custom",
          message: PESAN_ERROR.NOMOR_WA_TIDAK_VALID,
          params: { kode: "NOMOR_WA_TIDAK_VALID" },
        });
        return z.NEVER;
      }
      return ternormalisasi;
    }),
  pesan_pembuka_umum: z
    .string()
    .trim()
    .min(1, PESAN_ERROR.DATA_TIDAK_VALID)
    .max(500, PESAN_ERROR.TEKS_TERLALU_PANJANG),
});

export const skemaPendaftaran = z.object({
  nama: z
    .string()
    .trim()
    .min(1, PESAN_ERROR.NAMA_WAJIB_DIISI)
    .max(100, PESAN_ERROR.TEKS_TERLALU_PANJANG),
  telepon: z
    .string()
    .trim()
    .max(25, PESAN_ERROR.TEKS_TERLALU_PANJANG)
    .regex(REGEX_TELEPON_ID, PESAN_ERROR.TELEPON_TIDAK_VALID),
  email: z
    .string()
    .trim()
    .max(254, PESAN_ERROR.TEKS_TERLALU_PANJANG)
    .pipe(z.email(PESAN_ERROR.EMAIL_TIDAK_VALID)),
  alamat: z
    .string()
    .trim()
    .min(1, PESAN_ERROR.ALAMAT_WAJIB_DIISI)
    .max(500, PESAN_ERROR.TEKS_TERLALU_PANJANG),
  paketSlug: z
    .string()
    .trim()
    .max(120, PESAN_ERROR.TEKS_TERLALU_PANJANG)
    .optional()
    .default(""),
  addonSlugs: z
    .array(z.string().trim().max(120, PESAN_ERROR.TEKS_TERLALU_PANJANG))
    .max(20, PESAN_ERROR.DATA_TIDAK_VALID)
    .optional()
    .default([]),
  catatan: z
    .string()
    .trim()
    .max(500, PESAN_ERROR.TEKS_TERLALU_PANJANG)
    .optional()
    .default(""),
  persetujuanPrivasi: z.literal(true, PESAN_ERROR.PERSETUJUAN_PRIVASI_WAJIB),
});

export const skemaPengaduan = z.object({
  nama: z
    .string()
    .trim()
    .min(1, PESAN_ERROR.NAMA_WAJIB_DIISI)
    .max(100, PESAN_ERROR.TEKS_TERLALU_PANJANG),
  telepon: z
    .string()
    .trim()
    .max(25, PESAN_ERROR.TEKS_TERLALU_PANJANG)
    .regex(REGEX_TELEPON_ID, PESAN_ERROR.TELEPON_TIDAK_VALID),
  idPelanggan: z
    .string()
    .trim()
    .max(50, PESAN_ERROR.TEKS_TERLALU_PANJANG)
    .optional()
    .default(""),
  kategoriKeluhan: z
    .string()
    .trim()
    .min(1, PESAN_ERROR.KATEGORI_KELUHAN_WAJIB)
    .max(100, PESAN_ERROR.TEKS_TERLALU_PANJANG),
  detailKeluhan: z
    .string()
    .trim()
    .min(1, PESAN_ERROR.DETAIL_KELUHAN_WAJIB)
    .max(1000, PESAN_ERROR.TEKS_TERLALU_PANJANG),
  persetujuanPrivasi: z.literal(true, PESAN_ERROR.PERSETUJUAN_PRIVASI_WAJIB),
});

export const skemaQueryCekLokasi = z
  .string()
  .trim()
  .min(1, PESAN_ERROR.LOKASI_WAJIB_DIISI)
  .max(100, PESAN_ERROR.LOKASI_TERLALU_PANJANG);

const PETA_PESAN_KE_KODE: ReadonlyMap<string, KodeError> = new Map(
  (Object.entries(PESAN_ERROR) as Array<[KodeError, string]>).map(
    ([kode, pesan]) => [pesan, kode]
  )
);

export function petakanErrorZod<K extends string>(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>
): Partial<Record<K, ResponsError>> {
  const hasil: Partial<Record<K, ResponsError>> = {};
  for (const issue of issues) {
    const kunci = String(issue.path[0] ?? "") as K;
    if (kunci && !hasil[kunci]) {
      const kode =
        PETA_PESAN_KE_KODE.get(issue.message) ?? KODE_ERROR.DATA_TIDAK_VALID;
      hasil[kunci] = buatResponsError(kode);
    }
  }
  return hasil;
}
