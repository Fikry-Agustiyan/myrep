export const PESAN_ERROR = {
  KESALAHAN_SERVER: "Terjadi kesalahan di server, coba lagi nanti",
  EMAIL_ATAU_KATA_SANDI_SALAH: "Email atau kata sandi salah",
  EMAIL_TIDAK_VALID: "Format email tidak valid",
  AKSES_DITOLAK: "Anda tidak memiliki izin untuk melakukan tindakan ini",
  ADMIN_TERAKHIR_TIDAK_BISA_DITURUNKAN: "Admin terakhir tidak dapat diturunkan perannya",
  NOMOR_WA_TIDAK_VALID: "Format nomor WhatsApp tidak valid",
  BELUM_TERAUTENTIKASI: "Sesi Anda telah berakhir, silakan masuk kembali",
  NAMA_WAJIB_DIISI: "Nama lengkap wajib diisi",
  DATA_TIDAK_VALID: "Data yang dikirimkan tidak valid",
  DATA_TIDAK_DITEMUKAN: "Data yang diminta tidak ditemukan",
  DATA_SUDAH_ADA: "Data dengan identitas yang sama sudah terdaftar",
  URL_GAMBAR_TIDAK_VALID: "URL gambar harus memakai tautan HTTPS publik yang valid",
  UKURAN_FILE_TERLALU_BESAR: "Ukuran file melebihi batas maksimal 5 MB",
  TIPE_FILE_TIDAK_DIDUKUNG: "Format file harus berupa JPG, PNG, atau WebP",
  TEKS_TERLALU_PANJANG: "Panjang isian melebihi batas karakter yang diizinkan",
} as const;

export type KodeError = keyof typeof PESAN_ERROR;

export interface ResponsError {
  kode: KodeError;
  pesan: string;
  detail?: string;
}

export const KODE_ERROR = Object.fromEntries(
  Object.keys(PESAN_ERROR).map((kode) => [kode, kode])
) as { [K in KodeError]: K };

export const PETA_PESAN_KE_KODE: ReadonlyMap<string, KodeError> = new Map(
  (Object.entries(PESAN_ERROR) as Array<[KodeError, string]>).map(([kode, pesan]) => [pesan, kode])
);

export function buatResponsError(kode: KodeError, detail?: string): ResponsError {
  if (detail !== undefined) {
    return {
      kode,
      pesan: PESAN_ERROR[kode],
      detail,
    };
  }
  return {
    kode,
    pesan: PESAN_ERROR[kode],
  };
}

export function buatResponsErrorDariPesan(pesanIssue?: string): ResponsError {
  const pesan = pesanIssue?.trim();
  if (!pesan) {
    return buatResponsError(KODE_ERROR.DATA_TIDAK_VALID);
  }
  const kode = PETA_PESAN_KE_KODE.get(pesan);
  if (kode) {
    return buatResponsError(kode);
  }
  if (pesan !== PESAN_ERROR.DATA_TIDAK_VALID) {
    return buatResponsError(KODE_ERROR.DATA_TIDAK_VALID, pesan);
  }
  return buatResponsError(KODE_ERROR.DATA_TIDAK_VALID);
}

export function petakanErrorZod<K extends string>(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>
): Partial<Record<K, ResponsError>> {
  const hasil: Partial<Record<K, ResponsError>> = {};
  for (const issue of issues) {
    const kunci = String(issue.path[0] ?? "") as K;
    if (kunci && !hasil[kunci]) {
      hasil[kunci] = buatResponsErrorDariPesan(issue.message);
    }
  }
  return hasil;
}
