import "server-only";

const MAKS_GAGAL = 5;
const JENDELA_MS = 15 * 60 * 1000;
const gagalLogin = new Map<string, number[]>();

export function catatAuditAdmin(peristiwa: string, aktor: string): void {
  console.info(
    JSON.stringify({
      waktu: new Date().toISOString(),
      audit: peristiwa,
      aktor,
    })
  );
}

export function loginTerlaluSering(kunci: string, sekarang = Date.now()): boolean {
  const daftar = (gagalLogin.get(kunci) ?? []).filter((waktu) => sekarang - waktu < JENDELA_MS);
  gagalLogin.set(kunci, daftar);
  return daftar.length >= MAKS_GAGAL;
}

export function catatGagalLogin(kunci: string, sekarang = Date.now()): void {
  const daftar = (gagalLogin.get(kunci) ?? []).filter((waktu) => sekarang - waktu < JENDELA_MS);
  daftar.push(sekarang);
  gagalLogin.set(kunci, daftar);
}

export function bersihkanGagalLogin(kunci: string): void {
  gagalLogin.delete(kunci);
}
