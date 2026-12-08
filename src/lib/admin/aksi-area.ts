"use server";

import { eq } from "drizzle-orm";
import type { z } from "zod";
import { areaKecamatan, areaKota, provinsi, statistikArea } from "@/db/schema";
import { verifikasiAksesAdmin } from "@/lib/admin/rbac";
import { revalidasiEntitas } from "@/lib/admin/revalidasi";
import {
  tanganiErrorDatabaseAdmin,
  type ResponsAksiAdmin,
} from "@/lib/admin/util-aksi";
import { getDb } from "@/lib/drizzle";
import { KODE_ERROR, buatResponsError } from "@/lib/validasi/kode-error";
import {
  buatResponsErrorValidasi,
  skemaAreaKecamatanAdmin,
  skemaAreaKotaAdmin,
  skemaIdUuidAdmin,
  skemaProvinsiAdmin,
  skemaStatistikAreaAdmin,
  skemaToggleTerbitAdmin,
} from "@/lib/validasi/skema-admin";

export interface BarisProvinsiAdmin {
  id: string;
  slug: string;
  nama: string;
  urutan: number;
  wilayahAir: boolean;
  sumber: string;
}

export interface BarisAreaKotaAdmin {
  id: string;
  slug: string;
  nama: string;
  jenis: string;
  provinsiId: string;
  terjangkau: boolean;
  sudahTerbit: boolean;
  sumber: string;
}

export interface BarisAreaKecamatanAdmin {
  id: string;
  slug: string;
  nama: string;
  kotaId: string;
  sudahTerbit: boolean;
  catatan: string | null;
}

export interface BarisStatistikAreaAdmin {
  id: string;
  kode: string;
  kota: number;
  kabupaten: number;
  totalKotaKabupaten: number;
  sumber: string;
}

export type MasukanAreaKotaAdmin = z.input<typeof skemaAreaKotaAdmin>;
export type MasukanAreaKecamatanAdmin = z.input<typeof skemaAreaKecamatanAdmin>;
export type MasukanProvinsiAdmin = z.input<typeof skemaProvinsiAdmin>;
export type MasukanStatistikAreaAdmin = z.input<typeof skemaStatistikAreaAdmin>;

const KOLOM_PROVINSI_ADMIN = {
  id: provinsi.id,
  slug: provinsi.slug,
  nama: provinsi.nama,
  urutan: provinsi.urutan,
  wilayahAir: provinsi.wilayahAir,
  sumber: provinsi.sumber,
};

const KOLOM_AREA_KOTA_ADMIN = {
  id: areaKota.id,
  slug: areaKota.slug,
  nama: areaKota.nama,
  jenis: areaKota.jenis,
  provinsiId: areaKota.provinsiId,
  terjangkau: areaKota.terjangkau,
  sudahTerbit: areaKota.sudahTerbit,
  sumber: areaKota.sumber,
};

const KOLOM_AREA_KECAMATAN_ADMIN = {
  id: areaKecamatan.id,
  slug: areaKecamatan.slug,
  nama: areaKecamatan.nama,
  kotaId: areaKecamatan.kotaId,
  sudahTerbit: areaKecamatan.sudahTerbit,
  catatan: areaKecamatan.catatan,
};

const KOLOM_STATISTIK_AREA_ADMIN = {
  id: statistikArea.id,
  kode: statistikArea.kode,
  kota: statistikArea.kota,
  kabupaten: statistikArea.kabupaten,
  totalKotaKabupaten: statistikArea.totalKotaKabupaten,
  sumber: statistikArea.sumber,
};

export async function simpanKotaAdmin(
  masukan: MasukanAreaKotaAdmin
): Promise<ResponsAksiAdmin<BarisAreaKotaAdmin>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaAreaKotaAdmin.safeParse(masukan);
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
    let barisTersimpan: BarisAreaKotaAdmin | undefined;

    if (data.id) {
      const [diperbarui] = await db
        .update(areaKota)
        .set({
          slug: data.slug,
          nama: data.nama,
          jenis: data.jenis,
          provinsiId: data.provinsiId,
          terjangkau: data.terjangkau,
          sudahTerbit: data.sudahTerbit,
          sumber: data.sumber,
          updatedAt: new Date(),
        })
        .where(eq(areaKota.id, data.id))
        .returning(KOLOM_AREA_KOTA_ADMIN);

      if (!diperbarui) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
        };
      }

      barisTersimpan = diperbarui;
    } else {
      const [dibuat] = await db
        .insert(areaKota)
        .values({
          slug: data.slug,
          nama: data.nama,
          jenis: data.jenis,
          provinsiId: data.provinsiId,
          terjangkau: data.terjangkau,
          sudahTerbit: data.sudahTerbit,
          sumber: data.sumber,
        })
        .returning(KOLOM_AREA_KOTA_ADMIN);

      if (!dibuat) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
        };
      }

      barisTersimpan = dibuat;
    }

    revalidasiEntitas("area");

    return {
      sukses: true,
      data: barisTersimpan,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "simpanKotaAdmin"),
    };
  }
}

export async function ubahTerbitKotaAdmin(
  id: string,
  sudahTerbit: boolean
): Promise<ResponsAksiAdmin<BarisAreaKotaAdmin>> {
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
      .update(areaKota)
      .set({
        sudahTerbit: hasilValidasi.data.sudahTerbit,
        updatedAt: new Date(),
      })
      .where(eq(areaKota.id, hasilValidasi.data.id))
      .returning(KOLOM_AREA_KOTA_ADMIN);

    if (!diperbarui) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    revalidasiEntitas("area");

    return {
      sukses: true,
      data: diperbarui,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "ubahTerbitKotaAdmin"),
    };
  }
}

export async function hapusKotaAdmin(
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
      .delete(areaKota)
      .where(eq(areaKota.id, hasilValidasi.data))
      .returning({ id: areaKota.id, nama: areaKota.nama });

    if (!terhapus) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    revalidasiEntitas("area");

    return {
      sukses: true,
      data: terhapus,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "hapusKotaAdmin"),
    };
  }
}

export async function simpanKecamatanAdmin(
  masukan: MasukanAreaKecamatanAdmin
): Promise<ResponsAksiAdmin<BarisAreaKecamatanAdmin>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaAreaKecamatanAdmin.safeParse(masukan);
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
    let barisTersimpan: BarisAreaKecamatanAdmin | undefined;

    if (data.id) {
      const [diperbarui] = await db
        .update(areaKecamatan)
        .set({
          slug: data.slug,
          nama: data.nama,
          kotaId: data.kotaId,
          sudahTerbit: data.sudahTerbit,
          catatan: data.catatan,
          updatedAt: new Date(),
        })
        .where(eq(areaKecamatan.id, data.id))
        .returning(KOLOM_AREA_KECAMATAN_ADMIN);

      if (!diperbarui) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
        };
      }

      barisTersimpan = diperbarui;
    } else {
      const [dibuat] = await db
        .insert(areaKecamatan)
        .values({
          slug: data.slug,
          nama: data.nama,
          kotaId: data.kotaId,
          sudahTerbit: data.sudahTerbit,
          catatan: data.catatan,
        })
        .returning(KOLOM_AREA_KECAMATAN_ADMIN);

      if (!dibuat) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
        };
      }

      barisTersimpan = dibuat;
    }

    revalidasiEntitas("area");

    return {
      sukses: true,
      data: barisTersimpan,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "simpanKecamatanAdmin"),
    };
  }
}

export async function ubahTerbitKecamatanAdmin(
  id: string,
  sudahTerbit: boolean
): Promise<ResponsAksiAdmin<BarisAreaKecamatanAdmin>> {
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
      .update(areaKecamatan)
      .set({
        sudahTerbit: hasilValidasi.data.sudahTerbit,
        updatedAt: new Date(),
      })
      .where(eq(areaKecamatan.id, hasilValidasi.data.id))
      .returning(KOLOM_AREA_KECAMATAN_ADMIN);

    if (!diperbarui) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    revalidasiEntitas("area");

    return {
      sukses: true,
      data: diperbarui,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "ubahTerbitKecamatanAdmin"),
    };
  }
}

export async function hapusKecamatanAdmin(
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
      .delete(areaKecamatan)
      .where(eq(areaKecamatan.id, hasilValidasi.data))
      .returning({ id: areaKecamatan.id, nama: areaKecamatan.nama });

    if (!terhapus) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    revalidasiEntitas("area");

    return {
      sukses: true,
      data: terhapus,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "hapusKecamatanAdmin"),
    };
  }
}

export async function simpanProvinsiAdmin(
  masukan: MasukanProvinsiAdmin
): Promise<ResponsAksiAdmin<BarisProvinsiAdmin>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaProvinsiAdmin.safeParse(masukan);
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
    let barisTersimpan: BarisProvinsiAdmin | undefined;

    if (data.id) {
      const [diperbarui] = await db
        .update(provinsi)
        .set({
          slug: data.slug,
          nama: data.nama,
          urutan: data.urutan,
          wilayahAir: data.wilayahAir,
          sumber: data.sumber,
          updatedAt: new Date(),
        })
        .where(eq(provinsi.id, data.id))
        .returning(KOLOM_PROVINSI_ADMIN);

      if (!diperbarui) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
        };
      }

      barisTersimpan = diperbarui;
    } else {
      const [dibuat] = await db
        .insert(provinsi)
        .values({
          slug: data.slug,
          nama: data.nama,
          urutan: data.urutan,
          wilayahAir: data.wilayahAir,
          sumber: data.sumber,
        })
        .returning(KOLOM_PROVINSI_ADMIN);

      if (!dibuat) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
        };
      }

      barisTersimpan = dibuat;
    }

    revalidasiEntitas("area");

    return {
      sukses: true,
      data: barisTersimpan,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "simpanProvinsiAdmin"),
    };
  }
}

export async function simpanStatistikAreaAdmin(
  masukan: MasukanStatistikAreaAdmin
): Promise<ResponsAksiAdmin<BarisStatistikAreaAdmin>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaStatistikAreaAdmin.safeParse(masukan);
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
    let barisTersimpan: BarisStatistikAreaAdmin | undefined;

    if (data.id) {
      const [diperbarui] = await db
        .update(statistikArea)
        .set({
          kode: data.kode,
          kota: data.kota,
          kabupaten: data.kabupaten,
          totalKotaKabupaten: data.totalKotaKabupaten,
          sumber: data.sumber,
          updatedAt: new Date(),
        })
        .where(eq(statistikArea.id, data.id))
        .returning(KOLOM_STATISTIK_AREA_ADMIN);

      if (!diperbarui) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
        };
      }

      barisTersimpan = diperbarui;
    } else {
      const [tersimpan] = await db
        .insert(statistikArea)
        .values({
          kode: data.kode,
          kota: data.kota,
          kabupaten: data.kabupaten,
          totalKotaKabupaten: data.totalKotaKabupaten,
          sumber: data.sumber,
        })
        .onConflictDoUpdate({
          target: statistikArea.kode,
          set: {
            kota: data.kota,
            kabupaten: data.kabupaten,
            totalKotaKabupaten: data.totalKotaKabupaten,
            sumber: data.sumber,
            updatedAt: new Date(),
          },
        })
        .returning(KOLOM_STATISTIK_AREA_ADMIN);

      if (!tersimpan) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
        };
      }

      barisTersimpan = tersimpan;
    }

    revalidasiEntitas("area");

    return {
      sukses: true,
      data: barisTersimpan,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "simpanStatistikAreaAdmin"),
    };
  }
}
