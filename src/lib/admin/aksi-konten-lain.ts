"use server";

import { eq } from "drizzle-orm";
import type { z } from "zod";
import {
  addonOtt,
  addonPerangkat,
  artikel,
  cabang,
  faq,
  testimoni,
} from "@/db/schema";
import { verifikasiAksesAdmin } from "@/lib/admin/rbac";
import { revalidasiEntitas, type TagRevalidasi } from "@/lib/admin/revalidasi";
import {
  tanganiErrorDatabaseAdmin,
  type ResponsAksiAdmin,
} from "@/lib/admin/util-aksi";
import { getDb } from "@/lib/drizzle";
import { KODE_ERROR, buatResponsError } from "@/lib/validasi/kode-error";
import {
  buatResponsErrorValidasi,
  skemaAddonOttAdmin,
  skemaAddonPerangkatAdmin,
  skemaArtikelAdmin,
  skemaCabangAdmin,
  skemaFaqAdmin,
  skemaIdUuidAdmin,
  skemaTestimoniAdmin,
  skemaToggleTerbitAdmin,
} from "@/lib/validasi/skema-admin";

export interface BarisFaqAdmin {
  id: string;
  slug: string;
  topik: string;
  pertanyaan: string;
  jawaban: string;
  urutan: number;
  sudahTerbit: boolean;
  sumber: string;
}

export interface BarisCabangAdmin {
  id: string;
  slug: string;
  nama: string;
  alamat: string;
  sudahTerbit: boolean;
  sumber: string;
}

export interface BarisArtikelAdmin {
  id: string;
  slug: string;
  judul: string;
  url: string;
  gambarUrl: string | null;
  sudahTerbit: boolean;
  sumber: string;
}

export interface BarisTestimoniAdmin {
  id: string;
  slug: string;
  nama: string;
  segmen: string;
  kategori: string;
  teks: string;
  gambarUrl: string | null;
  sudahTerbit: boolean;
  sumber: string;
}

export interface BarisAddonPerangkatAdmin {
  id: string;
  slug: string;
  nama: string;
  hargaBulananIdr: number;
  hargaCoretIdr: number | null;
  benefit: string[];
  hargaTermasukPpn: boolean;
  catatan: string | null;
  sumber: string;
  sudahTerbit: boolean;
}

export interface BarisAddonOttAdmin {
  id: string;
  slug: string;
  nama: string;
  hargaBulananIdr: number;
  hargaCoretIdr: number | null;
  catatan: string | null;
  hargaTermasukPpn: boolean;
  sumber: string;
  sudahTerbit: boolean;
}

export type MasukanFaqAdmin = z.input<typeof skemaFaqAdmin>;
export type MasukanCabangAdmin = z.input<typeof skemaCabangAdmin>;
export type MasukanArtikelAdmin = z.input<typeof skemaArtikelAdmin>;
export type MasukanTestimoniAdmin = z.input<typeof skemaTestimoniAdmin>;
export type MasukanAddonPerangkatAdmin = z.input<typeof skemaAddonPerangkatAdmin>;
export type MasukanAddonOttAdmin = z.input<typeof skemaAddonOttAdmin>;

interface SkemaSafeParse<T> {
  safeParse(nilai: unknown):
    | { success: true; data: T }
    | {
        success: false;
        error: { issues: ReadonlyArray<{ message: string }> };
      };
}

const KOLOM_FAQ_ADMIN = {
  id: faq.id,
  slug: faq.slug,
  topik: faq.topik,
  pertanyaan: faq.pertanyaan,
  jawaban: faq.jawaban,
  urutan: faq.urutan,
  sudahTerbit: faq.sudahTerbit,
  sumber: faq.sumber,
};

const KOLOM_CABANG_ADMIN = {
  id: cabang.id,
  slug: cabang.slug,
  nama: cabang.nama,
  alamat: cabang.alamat,
  sudahTerbit: cabang.sudahTerbit,
  sumber: cabang.sumber,
};

const KOLOM_ARTIKEL_ADMIN = {
  id: artikel.id,
  slug: artikel.slug,
  judul: artikel.judul,
  url: artikel.url,
  gambarUrl: artikel.gambarUrl,
  sudahTerbit: artikel.sudahTerbit,
  sumber: artikel.sumber,
};

const KOLOM_TESTIMONI_ADMIN = {
  id: testimoni.id,
  slug: testimoni.slug,
  nama: testimoni.nama,
  segmen: testimoni.segmen,
  kategori: testimoni.kategori,
  teks: testimoni.teks,
  gambarUrl: testimoni.gambarUrl,
  sudahTerbit: testimoni.sudahTerbit,
  sumber: testimoni.sumber,
};

const KOLOM_ADDON_PERANGKAT_ADMIN = {
  id: addonPerangkat.id,
  slug: addonPerangkat.slug,
  nama: addonPerangkat.nama,
  hargaBulananIdr: addonPerangkat.hargaBulananIdr,
  hargaCoretIdr: addonPerangkat.hargaCoretIdr,
  benefit: addonPerangkat.benefit,
  hargaTermasukPpn: addonPerangkat.hargaTermasukPpn,
  catatan: addonPerangkat.catatan,
  sumber: addonPerangkat.sumber,
  sudahTerbit: addonPerangkat.sudahTerbit,
};

const KOLOM_ADDON_OTT_ADMIN = {
  id: addonOtt.id,
  slug: addonOtt.slug,
  nama: addonOtt.nama,
  hargaBulananIdr: addonOtt.hargaBulananIdr,
  hargaCoretIdr: addonOtt.hargaCoretIdr,
  catatan: addonOtt.catatan,
  hargaTermasukPpn: addonOtt.hargaTermasukPpn,
  sumber: addonOtt.sumber,
  sudahTerbit: addonOtt.sudahTerbit,
};

async function validasiMutasi<T>(
  skema: SkemaSafeParse<T>,
  masukan: unknown
): Promise<ResponsAksiAdmin<T>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skema.safeParse(masukan);
  if (!hasilValidasi.success) {
    const issuePertama = hasilValidasi.error.issues[0];
    return {
      sukses: false,
      error: buatResponsErrorValidasi(issuePertama?.message),
    };
  }

  return { sukses: true, data: hasilValidasi.data };
}

async function eksekusiMutasiDb<T>(
  konteks: string,
  tag: TagRevalidasi,
  jalankan: () => Promise<ResponsAksiAdmin<T>>
): Promise<ResponsAksiAdmin<T>> {
  try {
    const hasil = await jalankan();
    if (hasil.sukses) {
      revalidasiEntitas(tag);
    }
    return hasil;
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, konteks),
    };
  }
}

async function simpanGenerik<TData extends { id?: string }, THasil>(
  skema: SkemaSafeParse<TData>,
  masukan: unknown,
  konteks: string,
  tag: TagRevalidasi,
  perbarui: (id: string, data: TData) => Promise<THasil | undefined>,
  buat: (data: TData) => Promise<THasil | undefined>
): Promise<ResponsAksiAdmin<THasil>> {
  const validasi = await validasiMutasi(skema, masukan);
  if (!validasi.sukses) {
    return validasi;
  }

  const data = validasi.data;

  return eksekusiMutasiDb(konteks, tag, async () => {
    if (data.id) {
      const diperbarui = await perbarui(data.id, data);
      if (!diperbarui) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
        };
      }
      return { sukses: true, data: diperbarui };
    }

    const dibuat = await buat(data);
    if (!dibuat) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
      };
    }
    return { sukses: true, data: dibuat };
  });
}

async function toggleTerbitGenerik<THasil>(
  id: string,
  sudahTerbit: boolean,
  konteks: string,
  tag: TagRevalidasi,
  perbarui: (
    idValid: string,
    sudahTerbitValid: boolean
  ) => Promise<THasil | undefined>
): Promise<ResponsAksiAdmin<THasil>> {
  const validasi = await validasiMutasi(skemaToggleTerbitAdmin, {
    id,
    sudahTerbit,
  });
  if (!validasi.sukses) {
    return validasi;
  }

  return eksekusiMutasiDb(konteks, tag, async () => {
    const diperbarui = await perbarui(
      validasi.data.id,
      validasi.data.sudahTerbit
    );
    if (!diperbarui) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }
    return { sukses: true, data: diperbarui };
  });
}

async function hapusGenerik<THasil>(
  id: string,
  konteks: string,
  tag: TagRevalidasi,
  hapusBaris: (idValid: string) => Promise<THasil | undefined>
): Promise<ResponsAksiAdmin<THasil>> {
  const validasi = await validasiMutasi(skemaIdUuidAdmin, id);
  if (!validasi.sukses) {
    return validasi;
  }

  return eksekusiMutasiDb(konteks, tag, async () => {
    const terhapus = await hapusBaris(validasi.data);
    if (!terhapus) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }
    return { sukses: true, data: terhapus };
  });
}

export async function simpanFaqAdmin(
  masukan: MasukanFaqAdmin
): Promise<ResponsAksiAdmin<BarisFaqAdmin>> {
  return simpanGenerik(
    skemaFaqAdmin,
    masukan,
    "simpanFaqAdmin",
    "faq",
    async (id, data) => {
      const [diperbarui] = await getDb()
        .update(faq)
        .set({
          slug: data.slug,
          topik: data.topik,
          pertanyaan: data.pertanyaan,
          jawaban: data.jawaban,
          urutan: data.urutan,
          sudahTerbit: data.sudahTerbit,
          sumber: data.sumber,
          updatedAt: new Date(),
        })
        .where(eq(faq.id, id))
        .returning(KOLOM_FAQ_ADMIN);
      return diperbarui;
    },
    async (data) => {
      const [dibuat] = await getDb()
        .insert(faq)
        .values({
          slug: data.slug,
          topik: data.topik,
          pertanyaan: data.pertanyaan,
          jawaban: data.jawaban,
          urutan: data.urutan,
          sudahTerbit: data.sudahTerbit,
          sumber: data.sumber,
        })
        .returning(KOLOM_FAQ_ADMIN);
      return dibuat;
    }
  );
}

export async function ubahTerbitFaqAdmin(
  id: string,
  sudahTerbit: boolean
): Promise<ResponsAksiAdmin<BarisFaqAdmin>> {
  return toggleTerbitGenerik(
    id,
    sudahTerbit,
    "ubahTerbitFaqAdmin",
    "faq",
    async (idValid, sudahTerbitValid) => {
      const [diperbarui] = await getDb()
        .update(faq)
        .set({
          sudahTerbit: sudahTerbitValid,
          updatedAt: new Date(),
        })
        .where(eq(faq.id, idValid))
        .returning(KOLOM_FAQ_ADMIN);
      return diperbarui;
    }
  );
}

export async function hapusFaqAdmin(
  id: string
): Promise<ResponsAksiAdmin<{ id: string; pertanyaan: string }>> {
  return hapusGenerik(id, "hapusFaqAdmin", "faq", async (idValid) => {
    const [terhapus] = await getDb()
      .delete(faq)
      .where(eq(faq.id, idValid))
      .returning({ id: faq.id, pertanyaan: faq.pertanyaan });
    return terhapus;
  });
}

export async function simpanCabangAdmin(
  masukan: MasukanCabangAdmin
): Promise<ResponsAksiAdmin<BarisCabangAdmin>> {
  return simpanGenerik(
    skemaCabangAdmin,
    masukan,
    "simpanCabangAdmin",
    "cabang",
    async (id, data) => {
      const [diperbarui] = await getDb()
        .update(cabang)
        .set({
          slug: data.slug,
          nama: data.nama,
          alamat: data.alamat,
          sudahTerbit: data.sudahTerbit,
          sumber: data.sumber,
          updatedAt: new Date(),
        })
        .where(eq(cabang.id, id))
        .returning(KOLOM_CABANG_ADMIN);
      return diperbarui;
    },
    async (data) => {
      const [dibuat] = await getDb()
        .insert(cabang)
        .values({
          slug: data.slug,
          nama: data.nama,
          alamat: data.alamat,
          sudahTerbit: data.sudahTerbit,
          sumber: data.sumber,
        })
        .returning(KOLOM_CABANG_ADMIN);
      return dibuat;
    }
  );
}

export async function ubahTerbitCabangAdmin(
  id: string,
  sudahTerbit: boolean
): Promise<ResponsAksiAdmin<BarisCabangAdmin>> {
  return toggleTerbitGenerik(
    id,
    sudahTerbit,
    "ubahTerbitCabangAdmin",
    "cabang",
    async (idValid, sudahTerbitValid) => {
      const [diperbarui] = await getDb()
        .update(cabang)
        .set({
          sudahTerbit: sudahTerbitValid,
          updatedAt: new Date(),
        })
        .where(eq(cabang.id, idValid))
        .returning(KOLOM_CABANG_ADMIN);
      return diperbarui;
    }
  );
}

export async function hapusCabangAdmin(
  id: string
): Promise<ResponsAksiAdmin<{ id: string; nama: string }>> {
  return hapusGenerik(id, "hapusCabangAdmin", "cabang", async (idValid) => {
    const [terhapus] = await getDb()
      .delete(cabang)
      .where(eq(cabang.id, idValid))
      .returning({ id: cabang.id, nama: cabang.nama });
    return terhapus;
  });
}

export async function simpanArtikelAdmin(
  masukan: MasukanArtikelAdmin
): Promise<ResponsAksiAdmin<BarisArtikelAdmin>> {
  return simpanGenerik(
    skemaArtikelAdmin,
    masukan,
    "simpanArtikelAdmin",
    "artikel",
    async (id, data) => {
      const [diperbarui] = await getDb()
        .update(artikel)
        .set({
          slug: data.slug,
          judul: data.judul,
          url: data.url,
          gambarUrl: data.gambarUrl,
          sudahTerbit: data.sudahTerbit,
          sumber: data.sumber,
          updatedAt: new Date(),
        })
        .where(eq(artikel.id, id))
        .returning(KOLOM_ARTIKEL_ADMIN);
      return diperbarui;
    },
    async (data) => {
      const [dibuat] = await getDb()
        .insert(artikel)
        .values({
          slug: data.slug,
          judul: data.judul,
          url: data.url,
          gambarUrl: data.gambarUrl,
          sudahTerbit: data.sudahTerbit,
          sumber: data.sumber,
        })
        .returning(KOLOM_ARTIKEL_ADMIN);
      return dibuat;
    }
  );
}

export async function ubahTerbitArtikelAdmin(
  id: string,
  sudahTerbit: boolean
): Promise<ResponsAksiAdmin<BarisArtikelAdmin>> {
  return toggleTerbitGenerik(
    id,
    sudahTerbit,
    "ubahTerbitArtikelAdmin",
    "artikel",
    async (idValid, sudahTerbitValid) => {
      const [diperbarui] = await getDb()
        .update(artikel)
        .set({
          sudahTerbit: sudahTerbitValid,
          updatedAt: new Date(),
        })
        .where(eq(artikel.id, idValid))
        .returning(KOLOM_ARTIKEL_ADMIN);
      return diperbarui;
    }
  );
}

export async function hapusArtikelAdmin(
  id: string
): Promise<ResponsAksiAdmin<{ id: string; judul: string }>> {
  return hapusGenerik(id, "hapusArtikelAdmin", "artikel", async (idValid) => {
    const [terhapus] = await getDb()
      .delete(artikel)
      .where(eq(artikel.id, idValid))
      .returning({ id: artikel.id, judul: artikel.judul });
    return terhapus;
  });
}

export async function simpanTestimoniAdmin(
  masukan: MasukanTestimoniAdmin
): Promise<ResponsAksiAdmin<BarisTestimoniAdmin>> {
  return simpanGenerik(
    skemaTestimoniAdmin,
    masukan,
    "simpanTestimoniAdmin",
    "testimoni",
    async (id, data) => {
      const [diperbarui] = await getDb()
        .update(testimoni)
        .set({
          slug: data.slug,
          nama: data.nama,
          segmen: data.segmen,
          kategori: data.kategori,
          teks: data.teks,
          gambarUrl: data.gambarUrl,
          sudahTerbit: data.sudahTerbit,
          sumber: data.sumber,
          updatedAt: new Date(),
        })
        .where(eq(testimoni.id, id))
        .returning(KOLOM_TESTIMONI_ADMIN);
      return diperbarui;
    },
    async (data) => {
      const [dibuat] = await getDb()
        .insert(testimoni)
        .values({
          slug: data.slug,
          nama: data.nama,
          segmen: data.segmen,
          kategori: data.kategori,
          teks: data.teks,
          gambarUrl: data.gambarUrl,
          sudahTerbit: data.sudahTerbit,
          sumber: data.sumber,
        })
        .returning(KOLOM_TESTIMONI_ADMIN);
      return dibuat;
    }
  );
}

export async function ubahTerbitTestimoniAdmin(
  id: string,
  sudahTerbit: boolean
): Promise<ResponsAksiAdmin<BarisTestimoniAdmin>> {
  return toggleTerbitGenerik(
    id,
    sudahTerbit,
    "ubahTerbitTestimoniAdmin",
    "testimoni",
    async (idValid, sudahTerbitValid) => {
      const [diperbarui] = await getDb()
        .update(testimoni)
        .set({
          sudahTerbit: sudahTerbitValid,
          updatedAt: new Date(),
        })
        .where(eq(testimoni.id, idValid))
        .returning(KOLOM_TESTIMONI_ADMIN);
      return diperbarui;
    }
  );
}

export async function hapusTestimoniAdmin(
  id: string
): Promise<ResponsAksiAdmin<{ id: string; nama: string }>> {
  return hapusGenerik(
    id,
    "hapusTestimoniAdmin",
    "testimoni",
    async (idValid) => {
      const [terhapus] = await getDb()
        .delete(testimoni)
        .where(eq(testimoni.id, idValid))
        .returning({ id: testimoni.id, nama: testimoni.nama });
      return terhapus;
    }
  );
}

export async function simpanAddonPerangkatAdmin(
  masukan: MasukanAddonPerangkatAdmin
): Promise<ResponsAksiAdmin<BarisAddonPerangkatAdmin>> {
  return simpanGenerik(
    skemaAddonPerangkatAdmin,
    masukan,
    "simpanAddonPerangkatAdmin",
    "addon",
    async (id, data) => {
      const [diperbarui] = await getDb()
        .update(addonPerangkat)
        .set({
          slug: data.slug,
          nama: data.nama,
          hargaBulananIdr: data.hargaBulananIdr,
          hargaCoretIdr: data.hargaCoretIdr,
          benefit: data.benefit,
          hargaTermasukPpn: data.hargaTermasukPpn,
          catatan: data.catatan,
          sumber: data.sumber,
          sudahTerbit: data.sudahTerbit,
          updatedAt: new Date(),
        })
        .where(eq(addonPerangkat.id, id))
        .returning(KOLOM_ADDON_PERANGKAT_ADMIN);
      return diperbarui;
    },
    async (data) => {
      const [dibuat] = await getDb()
        .insert(addonPerangkat)
        .values({
          slug: data.slug,
          nama: data.nama,
          hargaBulananIdr: data.hargaBulananIdr,
          hargaCoretIdr: data.hargaCoretIdr,
          benefit: data.benefit,
          hargaTermasukPpn: data.hargaTermasukPpn,
          catatan: data.catatan,
          sumber: data.sumber,
          sudahTerbit: data.sudahTerbit,
        })
        .returning(KOLOM_ADDON_PERANGKAT_ADMIN);
      return dibuat;
    }
  );
}

export async function ubahTerbitAddonPerangkatAdmin(
  id: string,
  sudahTerbit: boolean
): Promise<ResponsAksiAdmin<BarisAddonPerangkatAdmin>> {
  return toggleTerbitGenerik(
    id,
    sudahTerbit,
    "ubahTerbitAddonPerangkatAdmin",
    "addon",
    async (idValid, sudahTerbitValid) => {
      const [diperbarui] = await getDb()
        .update(addonPerangkat)
        .set({
          sudahTerbit: sudahTerbitValid,
          updatedAt: new Date(),
        })
        .where(eq(addonPerangkat.id, idValid))
        .returning(KOLOM_ADDON_PERANGKAT_ADMIN);
      return diperbarui;
    }
  );
}

export async function hapusAddonPerangkatAdmin(
  id: string
): Promise<ResponsAksiAdmin<{ id: string; nama: string }>> {
  return hapusGenerik(
    id,
    "hapusAddonPerangkatAdmin",
    "addon",
    async (idValid) => {
      const [terhapus] = await getDb()
        .delete(addonPerangkat)
        .where(eq(addonPerangkat.id, idValid))
        .returning({ id: addonPerangkat.id, nama: addonPerangkat.nama });
      return terhapus;
    }
  );
}

export async function simpanAddonOttAdmin(
  masukan: MasukanAddonOttAdmin
): Promise<ResponsAksiAdmin<BarisAddonOttAdmin>> {
  return simpanGenerik(
    skemaAddonOttAdmin,
    masukan,
    "simpanAddonOttAdmin",
    "addon",
    async (id, data) => {
      const [diperbarui] = await getDb()
        .update(addonOtt)
        .set({
          slug: data.slug,
          nama: data.nama,
          hargaBulananIdr: data.hargaBulananIdr,
          hargaCoretIdr: data.hargaCoretIdr,
          catatan: data.catatan,
          hargaTermasukPpn: data.hargaTermasukPpn,
          sumber: data.sumber,
          sudahTerbit: data.sudahTerbit,
          updatedAt: new Date(),
        })
        .where(eq(addonOtt.id, id))
        .returning(KOLOM_ADDON_OTT_ADMIN);
      return diperbarui;
    },
    async (data) => {
      const [dibuat] = await getDb()
        .insert(addonOtt)
        .values({
          slug: data.slug,
          nama: data.nama,
          hargaBulananIdr: data.hargaBulananIdr,
          hargaCoretIdr: data.hargaCoretIdr,
          catatan: data.catatan,
          hargaTermasukPpn: data.hargaTermasukPpn,
          sumber: data.sumber,
          sudahTerbit: data.sudahTerbit,
        })
        .returning(KOLOM_ADDON_OTT_ADMIN);
      return dibuat;
    }
  );
}

export async function ubahTerbitAddonOttAdmin(
  id: string,
  sudahTerbit: boolean
): Promise<ResponsAksiAdmin<BarisAddonOttAdmin>> {
  return toggleTerbitGenerik(
    id,
    sudahTerbit,
    "ubahTerbitAddonOttAdmin",
    "addon",
    async (idValid, sudahTerbitValid) => {
      const [diperbarui] = await getDb()
        .update(addonOtt)
        .set({
          sudahTerbit: sudahTerbitValid,
          updatedAt: new Date(),
        })
        .where(eq(addonOtt.id, idValid))
        .returning(KOLOM_ADDON_OTT_ADMIN);
      return diperbarui;
    }
  );
}

export async function hapusAddonOttAdmin(
  id: string
): Promise<ResponsAksiAdmin<{ id: string; nama: string }>> {
  return hapusGenerik(id, "hapusAddonOttAdmin", "addon", async (idValid) => {
    const [terhapus] = await getDb()
      .delete(addonOtt)
      .where(eq(addonOtt.id, idValid))
      .returning({ id: addonOtt.id, nama: addonOtt.nama });
    return terhapus;
  });
}
