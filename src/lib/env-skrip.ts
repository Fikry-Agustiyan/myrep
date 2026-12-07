import { z } from "zod";

const skemaEnvDatabaseSkrip = z.object({
  DATABASE_URL_MIGRASI: z.url(),
});

const skemaEnvAdminAwal = z.object({
  DATABASE_URL_MIGRASI: z.url(),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  ADMIN_AWAL_EMAIL: z.email(),
  ADMIN_AWAL_PASSWORD: z.string().min(8),
});

export type EnvDatabaseSkrip = z.infer<typeof skemaEnvDatabaseSkrip>;
export type EnvAdminAwal = z.infer<typeof skemaEnvAdminAwal>;

function validasiSkemaEnv<T>(
  skema: z.ZodType<T>,
  sumber: Record<string, string | undefined>,
  konteks: string
): T {
  const hasil = skema.safeParse(sumber);
  if (!hasil.success) {
    const daftarKunci = Array.from(
      new Set(hasil.error.issues.map((masalah) => String(masalah.path[0] ?? "TIDAK_DIKETAHUI")))
    ).join(", ");
    throw new Error(
      `Konfigurasi variabel environment ${konteks} tidak valid atau kosong: ${daftarKunci}`
    );
  }
  return hasil.data;
}

export function parseEnvDatabaseSkrip(
  sumber: Record<string, string | undefined>
): EnvDatabaseSkrip {
  return validasiSkemaEnv(skemaEnvDatabaseSkrip, sumber, "database skrip");
}

export function parseEnvAdminAwal(sumber: Record<string, string | undefined>): EnvAdminAwal {
  return validasiSkemaEnv(skemaEnvAdminAwal, sumber, "admin awal");
}

export function getEnvDatabaseSkrip(): EnvDatabaseSkrip {
  return parseEnvDatabaseSkrip({
    DATABASE_URL_MIGRASI: process.env.DATABASE_URL_MIGRASI,
  });
}

export function getEnvAdminAwal(): EnvAdminAwal {
  return parseEnvAdminAwal({
    DATABASE_URL_MIGRASI: process.env.DATABASE_URL_MIGRASI,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    ADMIN_AWAL_EMAIL: process.env.ADMIN_AWAL_EMAIL,
    ADMIN_AWAL_PASSWORD: process.env.ADMIN_AWAL_PASSWORD,
  });
}
