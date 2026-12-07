import { sql } from "drizzle-orm";
import { buatKlienSkrip } from "@/db/klien-skrip";

async function jalankanKeepAlive() {
  const { db, tutup } = buatKlienSkrip();

  try {
    await db.execute(sql`SELECT 1`);
    console.info("Koneksi database Supabase aktif (SELECT 1 berhasil).");
  } finally {
    await tutup();
  }
}

jalankanKeepAlive().catch((galat) => {
  console.error("Gagal menjalankan keep-alive database:", galat);
  process.exitCode = 1;
});
