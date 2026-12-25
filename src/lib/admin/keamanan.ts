import "server-only";

import { createHash } from "node:crypto";
import { and, eq, gt, inArray, sql } from "drizzle-orm";
import { percobaanLogin } from "@/db/schema";
import { getDb } from "@/lib/drizzle";

const MAKS_EMAIL = 5;
const MAKS_IP = 20;
export const MAKS_PERCOBAAN_LOGIN_GLOBAL = 1000;
const MAKS_GLOBAL = MAKS_PERCOBAAN_LOGIN_GLOBAL;
const KUNCI_GLOBAL = "__global__";
const SELANG_BERSIH = 25;
const BATAS_BERSIH = 100;
const JENDELA = sql`interval '15 minutes'`;
const JENDELA_MS = 15 * 60 * 1000;
const cadanganMemori = new Map<string, { jumlah: number; jendelaMulai: number }>();

function reservasiCadanganMemori(kunciEmail: string, alamatIp?: string | null): boolean {
  const sekarang = Date.now();
  const batas: Array<[string, number]> = [
    ...(alamatIp ? [[kunciIp(alamatIp), MAKS_IP] as [string, number]] : []),
    [kunciEmail, MAKS_EMAIL],
    [KUNCI_GLOBAL, MAKS_GLOBAL],
  ];
  for (const [kunci, maks] of batas) {
    const entri = cadanganMemori.get(kunci);
    if (entri && sekarang - entri.jendelaMulai < JENDELA_MS && entri.jumlah >= maks) {
      return false;
    }
  }
  for (const [kunci] of batas) {
    const entri = cadanganMemori.get(kunci);
    if (!entri || sekarang - entri.jendelaMulai >= JENDELA_MS) {
      cadanganMemori.set(kunci, { jumlah: 1, jendelaMulai: sekarang });
    } else {
      entri.jumlah += 1;
    }
  }
  if (cadanganMemori.size > 10_000) {
    for (const [kunci, entri] of cadanganMemori) {
      if (sekarang - entri.jendelaMulai >= JENDELA_MS) {
        cadanganMemori.delete(kunci);
      }
    }
  }
  return true;
}

function tabelBelumAda(galat: unknown): boolean {
  const pesan = galat instanceof Error ? galat.message : String(galat);
  const kode =
    (galat as { code?: string; cause?: { code?: string } })?.code ??
    (galat as { cause?: { code?: string } })?.cause?.code;
  return kode === "42P01" || /relation .* does not exist/i.test(pesan);
}

function kurangiCadanganMemori(
  kunciEmail: string,
  alamatIp?: string | null,
  hapusEmail = false
): void {
  for (const kunci of daftarKunci(kunciEmail, alamatIp)) {
    if (hapusEmail && kunci === kunciEmail) {
      cadanganMemori.delete(kunci);
      continue;
    }
    const entri = cadanganMemori.get(kunci);
    if (entri) entri.jumlah = Math.max(entri.jumlah - 1, 0);
  }
}

export function catatAuditAdmin(
  peristiwa: string,
  aktor: string,
  detail?: Record<string, string | number | boolean | null>
): void {
  console.info(
    JSON.stringify({
      waktu: new Date().toISOString(),
      audit: peristiwa,
      aktor,
      ...(detail ? { detail } : {}),
    })
  );
}

function kunciIp(alamatIp: string): string {
  return `ip:${createHash("sha256").update(alamatIp).digest("hex")}`;
}

function daftarKunci(kunciEmail: string, alamatIp?: string | null): string[] {
  return [kunciEmail, ...(alamatIp ? [kunciIp(alamatIp)] : []), KUNCI_GLOBAL];
}

async function reservasiKunci(kunci: string, maks: number): Promise<number> {
  const [baris] = await getDb()
    .insert(percobaanLogin)
    .values({ email: kunci, jumlah: 1 })
    .onConflictDoUpdate({
      target: percobaanLogin.email,
      set: {
        jumlah: sql`case when ${percobaanLogin.jendelaMulai} <= now() - ${JENDELA} then 1 else least(${percobaanLogin.jumlah} + 1, ${maks + 1}) end`,
        jendelaMulai: sql`case when ${percobaanLogin.jendelaMulai} <= now() - ${JENDELA} then now() else ${percobaanLogin.jendelaMulai} end`,
      },
    })
    .returning({ jumlah: percobaanLogin.jumlah });
  return baris.jumlah;
}

async function bersihkanKedaluwarsa(): Promise<void> {
  await getDb()
    .execute(
      sql`delete from "percobaan_login" where "email" in (select "email" from "percobaan_login" where "jendela_mulai" <= now() - ${JENDELA} order by "jendela_mulai" limit ${BATAS_BERSIH})`
    )
    .catch(() => undefined);
}

async function kompensasiReservasi(daftarKunciTereservasi: readonly string[]): Promise<void> {
  if (daftarKunciTereservasi.length === 0) {
    return;
  }
  await getDb()
    .update(percobaanLogin)
    .set({ jumlah: sql`greatest(${percobaanLogin.jumlah} - 1, 0)` })
    .where(
      and(
        inArray(percobaanLogin.email, [...daftarKunciTereservasi]),
        gt(percobaanLogin.jendelaMulai, sql`now() - ${JENDELA}`)
      )
    );
}

export async function reservasiPercobaanLogin(
  kunciEmail: string,
  alamatIp?: string | null
): Promise<boolean> {
  const tereservasi: string[] = [];
  try {
    if (alamatIp) {
      const kunciAlamatIp = kunciIp(alamatIp);
      if ((await reservasiKunci(kunciAlamatIp, MAKS_IP)) > MAKS_IP) {
        return false;
      }
      tereservasi.push(kunciAlamatIp);
    }
    if ((await reservasiKunci(kunciEmail, MAKS_EMAIL)) > MAKS_EMAIL) {
      await kompensasiReservasi(tereservasi);
      tereservasi.length = 0;
      return false;
    }
    tereservasi.push(kunciEmail);
    const jumlahGlobal = await reservasiKunci(KUNCI_GLOBAL, MAKS_GLOBAL);
    if (jumlahGlobal > MAKS_GLOBAL) {
      await kompensasiReservasi(tereservasi);
      tereservasi.length = 0;
      return false;
    }
    if (jumlahGlobal === 1 || jumlahGlobal % SELANG_BERSIH === 0) {
      await bersihkanKedaluwarsa();
    }
    return true;
  } catch (galat) {
    await kompensasiReservasi(tereservasi).catch(() => undefined);
    if (!tabelBelumAda(galat)) throw galat;
    catatAuditAdmin("login_batas_cadangan_memori", kunciEmail);
    return reservasiCadanganMemori(kunciEmail, alamatIp);
  }
}

export async function lepasReservasiLogin(
  kunciEmail: string,
  alamatIp?: string | null
): Promise<void> {
  kurangiCadanganMemori(kunciEmail, alamatIp);
  try {
    await getDb()
      .update(percobaanLogin)
      .set({ jumlah: sql`greatest(${percobaanLogin.jumlah} - 1, 0)` })
      .where(
        and(
          inArray(percobaanLogin.email, daftarKunci(kunciEmail, alamatIp)),
          gt(percobaanLogin.jendelaMulai, sql`now() - ${JENDELA}`)
        )
      );
  } catch (galat) {
    if (!tabelBelumAda(galat)) throw galat;
  }
}

export async function bersihkanPercobaanLogin(
  kunciEmail: string,
  alamatIp?: string | null
): Promise<void> {
  kurangiCadanganMemori(kunciEmail, alamatIp, true);
  try {
    const db = getDb();
    await db.delete(percobaanLogin).where(eq(percobaanLogin.email, kunciEmail));
    await db
      .update(percobaanLogin)
      .set({ jumlah: sql`greatest(${percobaanLogin.jumlah} - 1, 0)` })
      .where(
        and(
          inArray(percobaanLogin.email, daftarKunci(kunciEmail, alamatIp).slice(1)),
          gt(percobaanLogin.jendelaMulai, sql`now() - ${JENDELA}`)
        )
      );
  } catch (galat) {
    if (!tabelBelumAda(galat)) throw galat;
  }
}
