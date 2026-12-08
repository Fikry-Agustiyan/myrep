import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";
import { getEnvServer } from "@/lib/env-server";

export type DbDrizzle = PostgresJsDatabase<typeof schema>;
export type DbTransaksi = Parameters<Parameters<DbDrizzle["transaction"]>[0]>[0];

let dbInstansi: DbDrizzle | null = null;
let dbTransaksi: DbDrizzle | null = null;

export function getDb(): DbDrizzle {
  if (!dbInstansi) {
    const { DATABASE_URL } = getEnvServer();
    const opsiKlien = {
      prepare: false,
      fetch_types: false,
      max: 3,
      idle_timeout: 20,
      connect_timeout: 15,
      max_pipeline: 0,
    } satisfies postgres.Options<Record<string, never>> & {
      max_pipeline: number;
    };

    const klien = postgres(DATABASE_URL, opsiKlien);
    dbInstansi = drizzle(klien, { schema });
  }
  return dbInstansi;
}

export async function jalankanTransaksiDb<T>(fungsi: (tx: DbTransaksi) => Promise<T>): Promise<T> {
  if (!dbTransaksi) {
    const { DATABASE_URL } = getEnvServer();
    const klienTransaksi = postgres(DATABASE_URL, {
      prepare: false,
      fetch_types: false,
      max: 1,
      idle_timeout: 20,
      connect_timeout: 15,
    });
    dbTransaksi = drizzle(klienTransaksi, { schema });
  }
  return dbTransaksi.transaction(fungsi);
}
