"use server";

import { eq } from "drizzle-orm";
import { paket } from "@/db/schema";
import { verifikasiAksesAdmin } from "@/lib/admin/rbac";
import { revalidasiEntitas } from "@/lib/admin/revalidasi";
import {
  tanganiErrorDatabaseAdmin,
  type ResponsAksiAdmin,
} from "@/lib/admin/util-aksi";
import { getDb } from "@/lib/drizzle";
import type { KategoriPaket } from "@/lib/katalog/cakupan-lokasi";
import { KODE_ERROR, buatResponsError } from "@/lib/validasi/kode-error";
import {
  buatResponsErrorValidasi,
  skemaIdUuidAdmin,
  skemaPaketAdmin,
  skemaToggleTerbitAdmin,
  type MasukanPaketAdmin,
} from "@/lib/validasi/skema-admin";

export interface BarisPaketAdmin {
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
  sumber: string;
  catatan: string | null;
  catatanPublik: string | null;
  sudahTerbit: boolean;
  sumberSekunder: boolean;
}

const KOLOM_PAKET_ADMIN = {
  id: paket.id,
  slug: paket.slug,
  nama: paket.nama,
  kategori: paket.kategori,
  subTab: paket.subTab,
  kecepatanMbps: paket.kecepatanMbps,
  kecepatanBoosterMbps: paket.kecepatanBoosterMbps,
  hargaBulananIdr: paket.hargaBulananIdr,
  hargaTermasukPpn: paket.hargaTermasukPpn,
  hargaCoretIdr: paket.hargaCoretIdr,
  idealPerangkat: paket.idealPerangkat,
  maksPerangkat: paket.maksPerangkat,
  addonGratis: paket.addonGratis,
  labelUnggulan: paket.labelUnggulan,
  benefit: paket.benefit,
  sumber: paket.sumber,
  catatan: paket.catatan,
  catatanPublik: paket.catatanPublik,
  sudahTerbit: paket.sudahTerbit,
  sumberSekunder: paket.sumberSekunder,
};

export async function simpanPaketAdmin(
  masukan: MasukanPaketAdmin
): Promise<ResponsAksiAdmin<BarisPaketAdmin>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaPaketAdmin.safeParse(masukan);
  if (!hasilValidasi.success) {
    const issuePertama = hasilValidasi.error.issues[0];
    return {
      sukses: false,
      error: buatResponsErrorValidasi(issuePertama?.message),
    };
  }

  const data = hasilValidasi.data;

  try {
    const db = getDb();
    let barisTersimpan: BarisPaketAdmin | undefined;

    if (data.id) {
      const [diperbarui] = await db
        .update(paket)
        .set({
          slug: data.slug,
          nama: data.nama,
          kategori: data.kategori,
          subTab: data.subTab,
          kecepatanMbps: data.kecepatanMbps,
          kecepatanBoosterMbps: data.kecepatanBoosterMbps,
          hargaBulananIdr: data.hargaBulananIdr,
          hargaTermasukPpn: data.hargaTermasukPpn,
          hargaCoretIdr: data.hargaCoretIdr,
          idealPerangkat: data.idealPerangkat,
          maksPerangkat: data.maksPerangkat,
          addonGratis: data.addonGratis,
          labelUnggulan: data.labelUnggulan,
          benefit: data.benefit,
          sumber: data.sumber,
          catatan: data.catatan,
          catatanPublik: data.catatanPublik,
          sudahTerbit: data.sudahTerbit,
          sumberSekunder: data.sumberSekunder,
          updatedAt: new Date(),
        })
        .where(eq(paket.id, data.id))
        .returning(KOLOM_PAKET_ADMIN);

      if (!diperbarui) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
        };
      }

      barisTersimpan = diperbarui;
    } else {
      const [dibuat] = await db
        .insert(paket)
        .values({
          slug: data.slug,
          nama: data.nama,
          kategori: data.kategori,
          subTab: data.subTab,
          kecepatanMbps: data.kecepatanMbps,
          kecepatanBoosterMbps: data.kecepatanBoosterMbps,
          hargaBulananIdr: data.hargaBulananIdr,
          hargaTermasukPpn: data.hargaTermasukPpn,
          hargaCoretIdr: data.hargaCoretIdr,
          idealPerangkat: data.idealPerangkat,
          maksPerangkat: data.maksPerangkat,
          addonGratis: data.addonGratis,
          labelUnggulan: data.labelUnggulan,
          benefit: data.benefit,
          sumber: data.sumber,
          catatan: data.catatan,
          catatanPublik: data.catatanPublik,
          sudahTerbit: data.sudahTerbit,
          sumberSekunder: data.sumberSekunder,
        })
        .returning(KOLOM_PAKET_ADMIN);

      if (!dibuat) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
        };
      }

      barisTersimpan = dibuat;
    }

    revalidasiEntitas("paket");

    return {
      sukses: true,
      data: barisTersimpan,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "simpanPaketAdmin"),
    };
  }
}

export async function ubahTerbitPaketAdmin(
  id: string,
  sudahTerbit: boolean
): Promise<ResponsAksiAdmin<BarisPaketAdmin>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaToggleTerbitAdmin.safeParse({ id, sudahTerbit });
  if (!hasilValidasi.success) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.DATA_TIDAK_VALID),
    };
  }

  try {
    const [diperbarui] = await getDb()
      .update(paket)
      .set({
        sudahTerbit: hasilValidasi.data.sudahTerbit,
        updatedAt: new Date(),
      })
      .where(eq(paket.id, hasilValidasi.data.id))
      .returning(KOLOM_PAKET_ADMIN);

    if (!diperbarui) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    revalidasiEntitas("paket");

    return {
      sukses: true,
      data: diperbarui,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "ubahTerbitPaketAdmin"),
    };
  }
}

export async function hapusPaketAdmin(
  id: string
): Promise<ResponsAksiAdmin<{ id: string; nama: string }>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaIdUuidAdmin.safeParse(id);
  if (!hasilValidasi.success) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.DATA_TIDAK_VALID),
    };
  }

  try {
    const [terhapus] = await getDb()
      .delete(paket)
      .where(eq(paket.id, hasilValidasi.data))
      .returning({ id: paket.id, nama: paket.nama });

    if (!terhapus) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    revalidasiEntitas("paket");

    return {
      sukses: true,
      data: terhapus,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "hapusPaketAdmin"),
    };
  }
}
