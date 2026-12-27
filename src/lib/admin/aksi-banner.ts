"use server";

import { and, asc, eq } from "drizzle-orm";
import { bannerBeranda, paket, promo } from "@/db/schema";
import { verifikasiAksesAdmin } from "@/lib/admin/rbac";
import { revalidasiEntitas } from "@/lib/admin/revalidasi";
import { tanganiErrorDatabaseAdmin, type ResponsAksiAdmin } from "@/lib/admin/util-aksi";
import { getDb, jalankanTransaksiDb } from "@/lib/drizzle";
import { KODE_ERROR, buatResponsError } from "@/lib/validasi/kode-error";
import {
  buatResponsErrorValidasi,
  skemaBannerBerandaAdmin,
  skemaIdUuidAdmin,
  skemaPindahBannerBerandaAdmin,
  skemaToggleTerbitAdmin,
  type MasukanBannerBerandaAdmin,
} from "@/lib/validasi/skema-admin";
import { ambilRuteDinamisBanner } from "@/lib/validasi/url-dan-formulir";

export interface BarisBannerAdmin {
  id: string;
  slug: string;
  judul: string;
  alt: string;
  gambarUrl: string;
  tautanTujuan: string;
  urutan: number;
  tampilMulai: string | null;
  tampilSelesai: string | null;
  sudahTerbit: boolean;
}

const KOLOM_BANNER_ADMIN = {
  id: bannerBeranda.id,
  slug: bannerBeranda.slug,
  judul: bannerBeranda.judul,
  alt: bannerBeranda.alt,
  gambarUrl: bannerBeranda.gambarUrl,
  tautanTujuan: bannerBeranda.tautanTujuan,
  urutan: bannerBeranda.urutan,
  tampilMulai: bannerBeranda.tampilMulai,
  tampilSelesai: bannerBeranda.tampilSelesai,
  sudahTerbit: bannerBeranda.sudahTerbit,
};

async function periksaTujuanDinamisBanner(
  db: ReturnType<typeof getDb>,
  tautanTujuan: string
): Promise<ReturnType<typeof buatResponsErrorValidasi> | null> {
  const ruteDinamis = ambilRuteDinamisBanner(tautanTujuan);
  if (!ruteDinamis) {
    return null;
  }
  const tabelTujuan = ruteDinamis.jenis === "promo" ? promo : paket;
  const [tujuanTersedia] = await db
    .select({ id: tabelTujuan.id })
    .from(tabelTujuan)
    .where(and(eq(tabelTujuan.slug, ruteDinamis.slug), eq(tabelTujuan.sudahTerbit, true)))
    .limit(1);
  if (tujuanTersedia) {
    return null;
  }
  return buatResponsErrorValidasi(
    ruteDinamis.jenis === "promo"
      ? "Promo tujuan banner tidak ditemukan atau belum diterbitkan"
      : "Paket tujuan banner tidak ditemukan atau belum diterbitkan"
  );
}

export async function simpanBannerAdmin(
  masukan: MasukanBannerBerandaAdmin
): Promise<ResponsAksiAdmin<BarisBannerAdmin>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaBannerBerandaAdmin.safeParse(masukan);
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
    if (data.sudahTerbit) {
      const errorTujuan = await periksaTujuanDinamisBanner(db, data.tautanTujuan);
      if (errorTujuan) {
        return { sukses: false, error: errorTujuan };
      }
    }

    let barisTersimpan: BarisBannerAdmin | undefined;

    if (data.id) {
      const [diperbarui] = await db
        .update(bannerBeranda)
        .set({
          slug: data.slug,
          judul: data.judul,
          alt: data.alt,
          gambarUrl: data.gambarUrl,
          tautanTujuan: data.tautanTujuan,
          urutan: data.urutan,
          tampilMulai: data.tampilMulai,
          tampilSelesai: data.tampilSelesai,
          sudahTerbit: data.sudahTerbit,
          updatedAt: new Date(),
        })
        .where(eq(bannerBeranda.id, data.id))
        .returning(KOLOM_BANNER_ADMIN);

      if (!diperbarui) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
        };
      }

      barisTersimpan = diperbarui;
    } else {
      const [dibuat] = await db
        .insert(bannerBeranda)
        .values({
          slug: data.slug,
          judul: data.judul,
          alt: data.alt,
          gambarUrl: data.gambarUrl,
          tautanTujuan: data.tautanTujuan,
          urutan: data.urutan,
          tampilMulai: data.tampilMulai,
          tampilSelesai: data.tampilSelesai,
          sudahTerbit: data.sudahTerbit,
        })
        .returning(KOLOM_BANNER_ADMIN);

      if (!dibuat) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
        };
      }

      barisTersimpan = dibuat;
    }

    revalidasiEntitas("banner");

    return {
      sukses: true,
      data: barisTersimpan,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "simpanBannerAdmin"),
    };
  }
}

export async function ubahTerbitBannerAdmin(
  id: string,
  sudahTerbit: boolean
): Promise<ResponsAksiAdmin<BarisBannerAdmin>> {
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
    const db = getDb();
    if (hasilValidasi.data.sudahTerbit) {
      const [banner] = await db
        .select({ tautanTujuan: bannerBeranda.tautanTujuan })
        .from(bannerBeranda)
        .where(eq(bannerBeranda.id, hasilValidasi.data.id))
        .limit(1);
      if (!banner) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
        };
      }
      const errorTujuan = await periksaTujuanDinamisBanner(db, banner.tautanTujuan);
      if (errorTujuan) {
        return { sukses: false, error: errorTujuan };
      }
    }

    const [diperbarui] = await db
      .update(bannerBeranda)
      .set({
        sudahTerbit: hasilValidasi.data.sudahTerbit,
        updatedAt: new Date(),
      })
      .where(eq(bannerBeranda.id, hasilValidasi.data.id))
      .returning(KOLOM_BANNER_ADMIN);

    if (!diperbarui) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    revalidasiEntitas("banner");

    return {
      sukses: true,
      data: diperbarui,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "ubahTerbitBannerAdmin"),
    };
  }
}

export async function pindahBannerAdmin(
  id: string,
  arah: "naik" | "turun"
): Promise<ResponsAksiAdmin<BarisBannerAdmin[]>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaPindahBannerBerandaAdmin.safeParse({ id, arah });
  if (!hasilValidasi.success) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.DATA_TIDAK_VALID),
    };
  }

  try {
    const hasil = await jalankanTransaksiDb(async (tx) => {
      const daftar = await tx
        .select(KOLOM_BANNER_ADMIN)
        .from(bannerBeranda)
        .orderBy(asc(bannerBeranda.urutan), asc(bannerBeranda.slug))
        .for("update");

      const indeks = daftar.findIndex((banner) => banner.id === hasilValidasi.data.id);
      if (indeks < 0) {
        return null;
      }

      const indeksTujuan = hasilValidasi.data.arah === "naik" ? indeks - 1 : indeks + 1;
      if (indeksTujuan < 0 || indeksTujuan >= daftar.length) {
        return daftar;
      }

      const bannerDipindah = daftar[indeks];
      const bannerTujuan = daftar[indeksTujuan];
      if (!bannerDipindah || !bannerTujuan) {
        return daftar;
      }
      daftar[indeks] = bannerTujuan;
      daftar[indeksTujuan] = bannerDipindah;

      const waktuUbah = new Date();
      for (const [posisi, banner] of daftar.entries()) {
        const urutanBaru = posisi + 1;
        if (banner.urutan !== urutanBaru) {
          await tx
            .update(bannerBeranda)
            .set({ urutan: urutanBaru, updatedAt: waktuUbah })
            .where(eq(bannerBeranda.id, banner.id));
          banner.urutan = urutanBaru;
        }
      }

      return daftar;
    });

    if (!hasil) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    revalidasiEntitas("banner");

    return {
      sukses: true,
      data: hasil,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "pindahBannerAdmin"),
    };
  }
}

export async function hapusBannerAdmin(
  id: string
): Promise<ResponsAksiAdmin<{ id: string; judul: string }>> {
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
      .delete(bannerBeranda)
      .where(eq(bannerBeranda.id, hasilValidasi.data))
      .returning({ id: bannerBeranda.id, judul: bannerBeranda.judul });

    if (!terhapus) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    revalidasiEntitas("banner");

    return {
      sukses: true,
      data: terhapus,
    };
  } catch (error) {
    return {
      sukses: false,
      error: tanganiErrorDatabaseAdmin(error, "hapusBannerAdmin"),
    };
  }
}
