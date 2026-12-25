import "server-only";

import { and, eq, gt, sql } from "drizzle-orm";
import { percobaanLogin } from "@/db/schema";
import { getDb } from "@/lib/drizzle";

const MAKS_PERCOBAAN = 5;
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

export async function reservasiPercobaanLogin(kunciEmail: string): Promise<boolean> {
  const db = getDb();
  await db.delete(percobaanLogin).where(sql`${percobaanLogin.jendelaMulai} <= now() - ${JENDELA}`);
  const [baris] = await db
    .insert(percobaanLogin)
    .values({ email: kunciEmail, jumlah: 1 })
    .onConflictDoUpdate({
      target: percobaanLogin.email,
      set: {
        jumlah: sql`case when ${percobaanLogin.jendelaMulai} <= now() - ${JENDELA} then 1 else least(${percobaanLogin.jumlah} + 1, ${MAKS_PERCOBAAN + 1}) end`,
        jendelaMulai: sql`case when ${percobaanLogin.jendelaMulai} <= now() - ${JENDELA} then now() else ${percobaanLogin.jendelaMulai} end`,
      },
    })
    .returning({ jumlah: percobaanLogin.jumlah });
  return baris.jumlah <= MAKS_PERCOBAAN;
}

export async function lepasReservasiLogin(kunciEmail: string): Promise<void> {
  await getDb()
    .update(percobaanLogin)
    .set({ jumlah: sql`greatest(${percobaanLogin.jumlah} - 1, 0)` })
    .where(
      and(
        eq(percobaanLogin.email, kunciEmail),
        gt(percobaanLogin.jendelaMulai, sql`now() - ${JENDELA}`)
      )
    );
}

export async function bersihkanPercobaanLogin(kunciEmail: string): Promise<void> {
  await getDb().delete(percobaanLogin).where(eq(percobaanLogin.email, kunciEmail));
}
