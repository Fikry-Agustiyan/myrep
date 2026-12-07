import "server-only";
import { z } from "zod";

const skemaEnvServer = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  DATABASE_URL: z.url(),
});

export type EnvServer = z.infer<typeof skemaEnvServer>;

export function parseEnvServer(sumber: Record<string, string | undefined>): EnvServer {
  const hasil = skemaEnvServer.safeParse(sumber);
  if (!hasil.success) {
    const daftarKunci = Array.from(
      new Set(hasil.error.issues.map((masalah) => String(masalah.path[0] ?? "TIDAK_DIKETAHUI")))
    ).join(", ");
    throw new Error(
      `Konfigurasi variabel environment server tidak valid atau kosong: ${daftarKunci}`
    );
  }
  return hasil.data;
}

export function getEnvServer(): EnvServer {
  return parseEnvServer({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    DATABASE_URL: process.env.DATABASE_URL,
  });
}
