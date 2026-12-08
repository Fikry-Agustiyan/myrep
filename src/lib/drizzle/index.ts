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
    const opsiKlien = {
      prepare: false,
      fetch_types: false,
      max: 3,
      max_pipeline: 0,
      idle_timeout: 20,
      connect_timeout: 15,
    } satisfies postgres.Options<Record<string, never>> & { max_pipeline: number };

    const klien = postgres(DATABASE_URL, opsiKlien);
    dbInstansi = drizzle(klien, { schema });
  }
  return dbInstansi;
}
