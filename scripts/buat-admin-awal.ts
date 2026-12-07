import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { buatKlienSkrip } from "@/db/klien-skrip";
import { adminUser } from "@/db/schema";
import { getEnvAdminAwal } from "@/lib/env-skrip";

async function cariIdPenggunaByEmail(
  supabase: SupabaseClient,
  emailTarget: string
): Promise<string | null> {
  const emailNormal = emailTarget.trim().toLowerCase();
  let halaman = 1;
  const perHalaman = 1000;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page: halaman,
      perPage: perHalaman,
    });

    if (error) {
      throw new Error(`Gagal mencari pengguna di Supabase Auth: ${error.message}`);
    }

    const penggunaCocok = data.users.find(
      (pengguna) => pengguna.email?.trim().toLowerCase() === emailNormal
    );

    if (penggunaCocok) {
      return penggunaCocok.id;
    }

    if (data.users.length < perHalaman) {
      return null;
    }

    halaman += 1;
  }
}

async function buatAdminAwal() {
  const env = getEnvAdminAwal();
  const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { data: hasilBuat, error: galatBuat } = await supabase.auth.admin.createUser({
    email: env.ADMIN_AWAL_EMAIL,
    password: env.ADMIN_AWAL_PASSWORD,
    email_confirm: true,
  });

  let idPengguna = hasilBuat.user?.id ?? null;

  if (!idPengguna) {
    idPengguna = await cariIdPenggunaByEmail(supabase, env.ADMIN_AWAL_EMAIL);
    if (!idPengguna) {
      throw new Error(
        `Gagal membuat atau menemukan akun admin awal di Supabase Auth: ${galatBuat?.message ?? "pengguna tidak ditemukan"}`
      );
    }
  }

  const { db, tutup } = buatKlienSkrip();

  try {
    await db
      .insert(adminUser)
      .values({
        id: idPengguna,
        email: env.ADMIN_AWAL_EMAIL,
        peran: "admin",
      })
      .onConflictDoUpdate({
        target: adminUser.id,
        set: {
          email: env.ADMIN_AWAL_EMAIL,
          peran: "admin",
          updatedAt: new Date(),
        },
      });

    console.info(`Admin awal berhasil disiapkan untuk email ${env.ADMIN_AWAL_EMAIL}.`);
  } finally {
    await tutup();
  }
}

buatAdminAwal().catch((galat) => {
  console.error("Gagal membuat admin awal:", galat);
  process.exitCode = 1;
});
