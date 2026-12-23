import { z } from "zod";

const skemaEnvPublik = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_SITE_URL: z.url(),
});

export type EnvPublik = z.infer<typeof skemaEnvPublik>;

export function parseEnvPublik(sumber: Record<string, string | undefined>): EnvPublik {
  const hasil = skemaEnvPublik.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: sumber.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY:
      sumber.NEXT_PUBLIC_SUPABASE_ANON_KEY || sumber.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SITE_URL: sumber.NEXT_PUBLIC_SITE_URL || "https://www.myrepublic.co.id",
  });
  if (!hasil.success) {
    const daftarKunci = Array.from(
      new Set(hasil.error.issues.map((masalah) => String(masalah.path[0] ?? "TIDAK_DIKETAHUI")))
    ).join(", ");
    throw new Error(
      `Konfigurasi variabel environment publik tidak valid atau kosong: ${daftarKunci}`
    );
  }
  return hasil.data;
}

export function getEnvPublik(): EnvPublik {
  return parseEnvPublik({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  });
}
