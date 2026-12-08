"use server";

import { verifikasiAksesAdmin } from "@/lib/admin/rbac";
import { buatKlienSupabaseService } from "@/lib/supabase/klien-service";
import {
  KODE_ERROR,
  buatResponsError,
  type ResponsError,
} from "@/lib/validasi/kode-error";
import {
  UKURAN_FILE_MAKS_BYTE,
  deteksiTipeGambarMagicBytes,
  isFolderMediaResmi,
  petakanEkstensiKeMime,
  type FolderMediaResmi,
  type MimeGambarDidukung,
} from "@/lib/validasi/magic-bytes";

export type ResponsAksiMedia<T> =
  | { sukses: true; data: T }
  | { sukses: false; error: ResponsError };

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
): Promise<ResponsAksiMedia<HasilSignedUploadMedia>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  if (!isFolderMediaResmi(masukan.folder)) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.DATA_TIDAK_VALID),
    };
  }

  if (
    typeof masukan.ukuranByte !== "number" ||
    !Number.isFinite(masukan.ukuranByte) ||
    masukan.ukuranByte <= 0
  ) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.DATA_TIDAK_VALID),
    };
  }

  if (masukan.ukuranByte > UKURAN_FILE_MAKS_BYTE) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.UKURAN_FILE_TERLALU_BESAR),
    };
  }

  const ekstensiBersih = masukan.ekstensi.trim().toLowerCase().replace(/^\./, "");
  if (!petakanEkstensiKeMime(ekstensiBersih)) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.TIPE_FILE_TIDAK_DIDUKUNG),
    };
  }

  const pathFile = `${masukan.folder}/${Date.now()}-${crypto.randomUUID()}.${ekstensiBersih}`;

  try {
    const supabaseService = buatKlienSupabaseService();
    const { data, error } = await supabaseService.storage
      .from("media")
      .createSignedUploadUrl(pathFile);

    if (error || !data) {
      console.error(
        JSON.stringify({
          waktu: new Date().toISOString(),
          kode: KODE_ERROR.KESALAHAN_SERVER,
          konteks: "buatSignedUploadMedia",
        })
      );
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
    console.error(
      JSON.stringify({
        waktu: new Date().toISOString(),
        kode: KODE_ERROR.KESALAHAN_SERVER,
        konteks: "buatSignedUploadMedia",
      })
    );
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
    };
  }
}

export async function verifikasiUploadMedia(
  pathFile: string
): Promise<ResponsAksiMedia<HasilVerifikasiMedia>> {
  const akses = await verifikasiAksesAdmin(["admin", "editor"]);
  if (!akses.sukses) {
    return { sukses: false, error: akses.error };
  }

  if (!isPathMediaAman(pathFile)) {
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.DATA_TIDAK_VALID),
    };
  }

  try {
    const supabaseService = buatKlienSupabaseService();
    const { data: blob, error: errorDownload } = await supabaseService.storage
      .from("media")
      .download(pathFile);

    if (errorDownload || !blob) {
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.DATA_TIDAK_DITEMUKAN),
      };
    }

    const bytes = new Uint8Array(await blob.arrayBuffer());

    if (bytes.byteLength > UKURAN_FILE_MAKS_BYTE) {
      await supabaseService.storage.from("media").remove([pathFile]);
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.UKURAN_FILE_TERLALU_BESAR),
      };
    }

    const mime = deteksiTipeGambarMagicBytes(bytes);
    if (!mime) {
      await supabaseService.storage.from("media").remove([pathFile]);
      return {
        sukses: false,
        error: buatResponsError(KODE_ERROR.TIPE_FILE_TIDAK_DIDUKUNG),
      };
    }

    const { data: publik } = supabaseService.storage
      .from("media")
      .getPublicUrl(pathFile);

    return {
      sukses: true,
      data: {
        urlPublik: publik.publicUrl,
        pathFile,
        mime,
      },
    };
  } catch {
    console.error(
      JSON.stringify({
        waktu: new Date().toISOString(),
        kode: KODE_ERROR.KESALAHAN_SERVER,
        konteks: "verifikasiUploadMedia",
      })
    );
    return {
      sukses: false,
      error: buatResponsError(KODE_ERROR.KESALAHAN_SERVER),
    };
  }
}
