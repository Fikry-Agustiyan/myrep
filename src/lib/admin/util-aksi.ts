import "server-only";
import { KODE_ERROR, buatResponsError, type ResponsError } from "@/lib/validasi/kode-error";

export type ResponsAksiAdmin<T> =
  { sukses: true; data: T } | { sukses: false; error: ResponsError };

function ambilKodePostgresDariObjek(nilai: unknown): string | null {
  if (typeof nilai !== "object" || nilai === null) {
    return null;
  }
  const rekaman = nilai as { code?: unknown };
  return typeof rekaman.code === "string" ? rekaman.code : null;
}

function ambilKodeErrorPostgres(error: unknown): string | null {
  const kodeLangsung = ambilKodePostgresDariObjek(error);
  if (kodeLangsung) {
    return kodeLangsung;
  }
  if (typeof error !== "object" || error === null || !("cause" in error)) {
    return null;
  }
  const penyebab = (error as { cause?: unknown }).cause;
  const kodePenyebab = ambilKodePostgresDariObjek(penyebab);
  if (kodePenyebab) {
    return kodePenyebab;
  }
  if (typeof penyebab === "object" && penyebab !== null && "cause" in penyebab) {
    return ambilKodePostgresDariObjek((penyebab as { cause?: unknown }).cause);
  }
  return null;
}

export function catatLogErrorServer(konteks: string): void {
  console.error(
    JSON.stringify({
      waktu: new Date().toISOString(),
      kode: KODE_ERROR.KESALAHAN_SERVER,
      konteks,
    })
  );
}

export function tanganiErrorDatabaseAdmin(error: unknown, konteks: string): ResponsError {
  const kodePostgres = ambilKodeErrorPostgres(error);

  if (kodePostgres === "23505") {
    return buatResponsError(KODE_ERROR.DATA_SUDAH_ADA);
  }

  if (kodePostgres === "23503") {
    return buatResponsError(KODE_ERROR.DATA_TIDAK_VALID);
  }

  catatLogErrorServer(konteks);

  return buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
}
