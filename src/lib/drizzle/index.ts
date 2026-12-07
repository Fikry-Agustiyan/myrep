import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";
import { getEnvServer } from "@/lib/env-server";

export type DbDrizzle = PostgresJsDatabase<typeof schema>;

let dbInstansi: DbDrizzle | null = null;

export function getDb(): DbDrizzle {
  if (!dbInstansi) {
    const { DATABASE_URL } = getEnvServer();
    const klien = postgres(DATABASE_URL, { prepare: false, max: 3 });
    dbInstansi = drizzle(klien, { schema });
  }
  return dbInstansi;
}
