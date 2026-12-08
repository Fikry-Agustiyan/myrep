"use server";

import { eq } from "drizzle-orm";
import type { z } from "zod";
import { channelOtt, channelTv } from "@/db/schema";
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
  skemaChannelOttAdmin,
  skemaChannelTvAdmin,
  skemaIdUuidAdmin,
  skemaToggleTerbitAdmin,
} from "@/lib/validasi/skema-admin";

export interface BarisChannelTvAdmin {
  id: string;
  nomor: number;
  nama: string;
  gambarUrl: string | null;
  sudahTerbit: boolean;
  sumber: string;
}

export interface BarisChannelOttAdmin {
  id: string;
  slug: string;
  nama: string;
  tipe: "ott";
  gambarUrl: string | null;
  sudahTerbit: boolean;
  sumber: string;
}

export type MasukanChannelTvAdmin = z.input<typeof skemaChannelTvAdmin>;
export type MasukanChannelOttAdmin = z.input<typeof skemaChannelOttAdmin>;

const KOLOM_CHANNEL_TV_ADMIN = {
  id: channelTv.id,
  nomor: channelTv.nomor,
  nama: channelTv.nama,
  gambarUrl: channelTv.gambarUrl,
  sudahTerbit: channelTv.sudahTerbit,
  sumber: channelTv.sumber,
};

const KOLOM_CHANNEL_OTT_ADMIN = {
  id: channelOtt.id,
  slug: channelOtt.slug,
  nama: channelOtt.nama,
  tipe: channelOtt.tipe,
  gambarUrl: channelOtt.gambarUrl,
  sudahTerbit: channelOtt.sudahTerbit,
  sumber: channelOtt.sumber,
};

export async function simpanChannelTvAdmin(
  masukan: MasukanChannelTvAdmin
): Promise<ResponsAksiAdmin<BarisChannelTvAdmin>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaChannelTvAdmin.safeParse(masukan);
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
    let barisTersimpan: BarisChannelTvAdmin | undefined;

    if (data.id) {
      const [diperbarui] = await db
        .update(channelTv)
        .set({
          nomor: data.nomor,
          nama: data.nama,
          gambarUrl: data.gambarUrl,
          sudahTerbit: data.sudahTerbit,
          sumber: data.sumber,
          updatedAt: new Date(),
        })
        .where(eq(channelTv.id, data.id))
        .returning(KOLOM_CHANNEL_TV_ADMIN);

      if (!diperbarui) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
        };
      }

      barisTersimpan = diperbarui;
    } else {
      const [dibuat] = await db
        .insert(channelTv)
        .values({
          nomor: data.nomor,
          nama: data.nama,
          gambarUrl: data.gambarUrl,
          sudahTerbit: data.sudahTerbit,
          sumber: data.sumber,
        })
        .returning(KOLOM_CHANNEL_TV_ADMIN);

      if (!dibuat) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
        };
      }

      barisTersimpan = dibuat;
    }

    revalidasiEntitas("channel");

    return {
      sukses: true,
      data: barisTersimpan,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "simpanChannelTvAdmin"),
    };
  }
}

export async function ubahTerbitChannelTvAdmin(
  id: string,
  sudahTerbit: boolean
): Promise<ResponsAksiAdmin<BarisChannelTvAdmin>> {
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
      .update(channelTv)
      .set({
        sudahTerbit: hasilValidasi.data.sudahTerbit,
        updatedAt: new Date(),
      })
      .where(eq(channelTv.id, hasilValidasi.data.id))
      .returning(KOLOM_CHANNEL_TV_ADMIN);

    if (!diperbarui) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    revalidasiEntitas("channel");

    return {
      sukses: true,
      data: diperbarui,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "ubahTerbitChannelTvAdmin"),
    };
  }
}

export async function hapusChannelTvAdmin(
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
      .delete(channelTv)
      .where(eq(channelTv.id, hasilValidasi.data))
      .returning({ id: channelTv.id, nama: channelTv.nama });

    if (!terhapus) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    revalidasiEntitas("channel");

    return {
      sukses: true,
      data: terhapus,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "hapusChannelTvAdmin"),
    };
  }
}

export async function simpanChannelOttAdmin(
  masukan: MasukanChannelOttAdmin
): Promise<ResponsAksiAdmin<BarisChannelOttAdmin>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaChannelOttAdmin.safeParse(masukan);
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
    let barisTersimpan: BarisChannelOttAdmin | undefined;

    if (data.id) {
      const [diperbarui] = await db
        .update(channelOtt)
        .set({
          slug: data.slug,
          nama: data.nama,
          gambarUrl: data.gambarUrl,
          sudahTerbit: data.sudahTerbit,
          sumber: data.sumber,
          updatedAt: new Date(),
        })
        .where(eq(channelOtt.id, data.id))
        .returning(KOLOM_CHANNEL_OTT_ADMIN);

      if (!diperbarui) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
        };
      }

      barisTersimpan = diperbarui;
    } else {
      const [dibuat] = await db
        .insert(channelOtt)
        .values({
          slug: data.slug,
          nama: data.nama,
          tipe: "ott",
          gambarUrl: data.gambarUrl,
          sudahTerbit: data.sudahTerbit,
          sumber: data.sumber,
        })
        .returning(KOLOM_CHANNEL_OTT_ADMIN);

      if (!dibuat) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
        };
      }

      barisTersimpan = dibuat;
    }

    revalidasiEntitas("channel");

    return {
      sukses: true,
      data: barisTersimpan,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "simpanChannelOttAdmin"),
    };
  }
}

export async function ubahTerbitChannelOttAdmin(
  id: string,
  sudahTerbit: boolean
): Promise<ResponsAksiAdmin<BarisChannelOttAdmin>> {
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
      .update(channelOtt)
      .set({
        sudahTerbit: hasilValidasi.data.sudahTerbit,
        updatedAt: new Date(),
      })
      .where(eq(channelOtt.id, hasilValidasi.data.id))
      .returning(KOLOM_CHANNEL_OTT_ADMIN);

    if (!diperbarui) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    revalidasiEntitas("channel");

    return {
      sukses: true,
      data: diperbarui,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "ubahTerbitChannelOttAdmin"),
    };
  }
}

export async function hapusChannelOttAdmin(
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
      .delete(channelOtt)
      .where(eq(channelOtt.id, hasilValidasi.data))
      .returning({ id: channelOtt.id, nama: channelOtt.nama });

    if (!terhapus) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    revalidasiEntitas("channel");

    return {
      sukses: true,
      data: terhapus,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "hapusChannelOttAdmin"),
    };
  }
}
