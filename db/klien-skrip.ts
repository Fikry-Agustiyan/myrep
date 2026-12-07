import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getEnvDatabaseSkrip } from "@/lib/env-skrip";
import * as schema from "./schema";

export function buatKlienSkrip() {
  const { DATABASE_URL_MIGRASI } = getEnvDatabaseSkrip();
  const klien = postgres(DATABASE_URL_MIGRASI, { max: 1 });
  const db = drizzle(klien, { schema });
  return {
    db,
    klien,
    tutup: async () => klien.end({ timeout: 5 }),
  };
}
