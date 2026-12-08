"use server";

import { eq } from "drizzle-orm";
import type { z } from "zod";
import { kontakSales } from "@/db/schema";
import { verifikasiAksesAdmin } from "@/lib/admin/rbac";
import { revalidasiEntitas } from "@/lib/admin/revalidasi";
import {
  tanganiErrorDatabaseAdmin,
  type ResponsAksiAdmin,
} from "@/lib/admin/util-aksi";
import { getDb } from "@/lib/drizzle";
import { KODE_ERROR, buatResponsError } from "@/lib/validasi/kode-error";
import { buatResponsErrorValidasi } from "@/lib/validasi/skema-admin";
import { skemaKontakSales } from "@/lib/validasi/url-dan-formulir";

export interface BarisKontakSalesAdmin {
  id: string;
  kode: string;
  namaKontak: string;
  nomorWa: string;
  pesanPembukaUmum: string;
  diubahOleh: string | null;
  updatedAtIso: string;
}

export type MasukanKontakSalesAdmin = z.input<typeof skemaKontakSales>;

export async function simpanKontakSalesAdmin(
  masukan: MasukanKontakSalesAdmin
): Promise<ResponsAksiAdmin<BarisKontakSalesAdmin>> {
  const akses = await verifikasiAksesAdmin(["admin"], { wajibMfaAal2: true });
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaKontakSales.safeParse(masukan);
  if (!hasilValidasi.success) {
    const issuePertama = hasilValidasi.error.issues[0];
    return {
      sukses: false,
      error: buatResponsErrorValidasi(issuePertama?.message),
    };
  }

  const data = hasilValidasi.data;

  try {
    const [diperbarui] = await getDb()
      .update(kontakSales)
      .set({
        namaKontak: data.nama_kontak,
        nomorWa: data.nomor_wa,
        pesanPembukaUmum: data.pesan_pembuka_umum,
        diubahOleh: akses.sesi.email,
        updatedAt: new Date(),
      })
      .where(eq(kontakSales.kode, "utama"))
      .returning({
        id: kontakSales.id,
        kode: kontakSales.kode,
        namaKontak: kontakSales.namaKontak,
        nomorWa: kontakSales.nomorWa,
        pesanPembukaUmum: kontakSales.pesanPembukaUmum,
        diubahOleh: kontakSales.diubahOleh,
        updatedAt: kontakSales.updatedAt,
      });

    if (!diperbarui) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    revalidasiEntitas("kontak-sales");

    return {
      sukses: true,
      data: {
        id: diperbarui.id,
        kode: diperbarui.kode,
        namaKontak: diperbarui.namaKontak,
        nomorWa: diperbarui.nomorWa,
        pesanPembukaUmum: diperbarui.pesanPembukaUmum,
        diubahOleh: diperbarui.diubahOleh,
        updatedAtIso: diperbarui.updatedAt.toISOString(),
      },
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "simpanKontakSalesAdmin"),
    };
  }
}
