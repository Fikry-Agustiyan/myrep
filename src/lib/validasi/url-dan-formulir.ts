import { z } from "zod";
import { normalisasiNomorWa } from "@/lib/whatsapp/buat-tautan-wa";
import { PESAN_ERROR } from "./kode-error";

export * from "./url-gambar";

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

export { petakanErrorZod } from "./kode-error";
