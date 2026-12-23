"use server";

import { z } from "zod";
import { verifikasiAksesAdmin } from "@/lib/admin/rbac";
import { catatLogErrorServer, type ResponsAksiAdmin } from "@/lib/admin/util-aksi";
import { buatKlienSupabaseService } from "@/lib/supabase/klien-service";
import { KODE_ERROR, buatResponsError } from "@/lib/validasi/kode-error";
import {
  FOLDER_MEDIA_RESMI,
  UKURAN_FILE_MAKS_BYTE,
  deteksiTipeGambarMagicBytes,
  isFolderMediaResmi,
  petakanEkstensiKeMime,
  type FolderMediaResmi,
  type MimeGambarDidukung,
} from "@/lib/validasi/magic-bytes";

export interface MasukanSignedUploadMedia {
  folder: FolderMediaResmi;
  ekstensi: string;
  ukuranByte: number;
}

export interface HasilSignedUploadMedia {
  pathFile: string;
  token: string;
  signedUrl: string;
}

export interface HasilVerifikasiMedia {
  urlPublik: string;
  pathFile: string;
  mime: MimeGambarDidukung;
}

const skemaSignedUploadMedia = z.object({
  folder: z.enum(FOLDER_MEDIA_RESMI),
  ekstensi: z.string().trim().min(1).max(16),
  ukuranByte: z.number().finite().positive(),
});

const skemaPathMedia = z.string().trim().min(1).max(200);

const REGEX_NAMA_FILE_AMAN = /^[0-9a-zA-Z-]+\.(jpg|jpeg|png|webp)$/i;

function isPathMediaAman(pathFile: string): boolean {
  if (
    !pathFile ||
    pathFile.length > 200 ||
    pathFile.startsWith("/") ||
    pathFile.includes("..") ||
    pathFile.includes("\\") ||
    pathFile.includes("?") ||
    pathFile.includes("#")
  ) {
    return false;
  }

  const bagian = pathFile.split("/");
  if (bagian.length !== 2) {
    return false;
  }

  const [folder, namaFile] = bagian;
  return isFolderMediaResmi(folder) && REGEX_NAMA_FILE_AMAN.test(namaFile);
}

export async function buatSignedUploadMedia(
  masukan: MasukanSignedUploadMedia
): Promise<ResponsAksiAdmin<HasilSignedUploadMedia>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilValidasi = skemaSignedUploadMedia.safeParse(masukan);
  if (!hasilValidasi.success) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.DATA_TIDAK_VALID),
    };
  }

  const masukanValid = hasilValidasi.data;

  if (masukanValid.ukuranByte > UKURAN_FILE_MAKS_BYTE) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.UKURAN_FILE_TERLALU_BESAR),
    };
  }

  const ekstensiBersih = masukanValid.ekstensi.toLowerCase().replace(/^\./, "");
  if (ekstensiBersih.includes(".") || !petakanEkstensiKeMime(ekstensiBersih)) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.TIPE_FILE_TIDAK_DIDUKUNG),
    };
  }

  const pathFile = `${masukanValid.folder}/${Date.now()}-${crypto.randomUUID()}.${ekstensiBersih}`;

  try {
    const supabaseService = buatKlienSupabaseService();
    const { data, error } = await supabaseService.storage
      .from("media")
      .createSignedUploadUrl(pathFile);

    if (error || !data) {
      catatLogErrorServer("buatSignedUploadMedia");
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
      };
    }

    return {
      sukses: true,
      data: {
        pathFile: data.path,
        token: data.token,
        signedUrl: data.signedUrl,
      },
    };
  } catch {
    catatLogErrorServer("buatSignedUploadMedia");
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
    };
  }
}

export async function verifikasiUploadMedia(
  pathFile: string
): Promise<ResponsAksiAdmin<HasilVerifikasiMedia>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  const hasilPath = skemaPathMedia.safeParse(pathFile);
  if (!hasilPath.success || !isPathMediaAman(hasilPath.data)) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.DATA_TIDAK_VALID),
    };
  }

  const pathBersih = hasilPath.data;

  try {
    const supabaseService = buatKlienSupabaseService();
    const [folder, namaFile] = pathBersih.split("/");
    const batasPerHalaman = 100;
    let ukuranMetadata: number | null = null;
    let objekDitemukan = false;
    for (let offset = 0; ; offset += batasPerHalaman) {
      const { data: daftarObjek, error: errorDaftar } = await supabaseService.storage
        .from("media")
        .list(folder, { limit: batasPerHalaman, offset, search: namaFile });
      if (errorDaftar || !daftarObjek) {
        return {
          sukses: false,
          error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
        };
      }
      const objek = daftarObjek.find((item) => item.name === namaFile);
      if (objek) {
        objekDitemukan = true;
        const ukuran = objek.metadata?.size;
        ukuranMetadata =
          typeof ukuran === "number" && Number.isFinite(ukuran) && ukuran >= 0 ? ukuran : null;
        break;
      }
      if (daftarObjek.length < batasPerHalaman) {
        break;
      }
    }

    if (!objekDitemukan) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }
    if (ukuranMetadata === null || ukuranMetadata > UKURAN_FILE_MAKS_BYTE) {
      await supabaseService.storage.from("media").remove([pathBersih]);
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.UKURAN_FILE_TERLALU_BESAR),
      };
    }

    const { data: blob, error: errorDownload } = await supabaseService.storage
      .from("media")
      .download(pathBersih);

    if (errorDownload || !blob) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }
    if (blob.size > UKURAN_FILE_MAKS_BYTE) {
      await supabaseService.storage.from("media").remove([pathBersih]);
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.UKURAN_FILE_TERLALU_BESAR),
      };
    }

    const bytes = new Uint8Array(await blob.arrayBuffer());

    const mime = deteksiTipeGambarMagicBytes(bytes);
    const ekstensiPath = pathBersih.split(".").pop()?.toLowerCase() ?? "";
    const mimeEkstensi = petakanEkstensiKeMime(ekstensiPath);
    if (!mime || !mimeEkstensi || mime !== mimeEkstensi) {
      await supabaseService.storage.from("media").remove([pathBersih]);
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.TIPE_FILE_TIDAK_DIDUKUNG),
      };
    }

    const { data: publik } = supabaseService.storage.from("media").getPublicUrl(pathBersih);

    return {
      sukses: true,
      data: {
        urlPublik: publik.publicUrl,
        pathFile: pathBersih,
        mime,
      },
    };
  } catch {
    catatLogErrorServer("verifikasiUploadMedia");
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
    };
  }
}
