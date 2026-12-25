import "server-only";

import { createHash } from "node:crypto";
import { and, eq, gt, inArray, sql } from "drizzle-orm";
import { percobaanLogin } from "@/db/schema";
import { getDb } from "@/lib/drizzle";

const MAKS_EMAIL = 5;
const MAKS_IP = 20;
const MAKS_GLOBAL = 100;
const KUNCI_GLOBAL = "__global__";
const SELANG_BERSIH = 25;
const BATAS_BERSIH = 100;
const JENDELA = sql`interval '15 minutes'`;

export function catatAuditAdmin(peristiwa: string, aktor: string): void {
  console.info(
    JSON.stringify({
      waktu: new Date().toISOString(),
      audit: peristiwa,
      aktor,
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

export async function reservasiPercobaanLogin(
  kunciEmail: string,
  alamatIp?: string | null
): Promise<boolean> {
  const jumlahGlobal = await reservasiKunci(KUNCI_GLOBAL, MAKS_GLOBAL);
  if (jumlahGlobal > MAKS_GLOBAL) {
    return false;
  }
  if (jumlahGlobal === 1 || jumlahGlobal % SELANG_BERSIH === 0) {
    await bersihkanKedaluwarsa();
  }
  if (alamatIp && (await reservasiKunci(kunciIp(alamatIp), MAKS_IP)) > MAKS_IP) {
    return false;
  }
  return (await reservasiKunci(kunciEmail, MAKS_EMAIL)) <= MAKS_EMAIL;
}

export async function lepasReservasiLogin(
  kunciEmail: string,
  alamatIp?: string | null
): Promise<void> {
  await getDb()
    .update(percobaanLogin)
    .set({ jumlah: sql`greatest(${percobaanLogin.jumlah} - 1, 0)` })
    .where(
      and(
        inArray(percobaanLogin.email, daftarKunci(kunciEmail, alamatIp)),
        gt(percobaanLogin.jendelaMulai, sql`now() - ${JENDELA}`)
      )
    );
}

export async function bersihkanPercobaanLogin(
  kunciEmail: string,
  alamatIp?: string | null
): Promise<void> {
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
}
