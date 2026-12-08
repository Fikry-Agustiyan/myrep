import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { and, eq, inArray, like, ne } from "drizzle-orm";
import { buatKlienSkrip } from "../../db/klien-skrip";
import {
  addonOtt,
  addonPerangkat,
  adminUser,
  areaKecamatan,
  areaKota,
  artikel,
  cabang,
  channelTv,
  faq,
  kontakSales,
  paket,
  promo,
  testimoni,
} from "../../db/schema";
import { getEnvAdminAwal } from "../../src/lib/env-skrip";

export type PeranAdminUji = "admin" | "editor" | "viewer";

export const SANDI_UJI_E2E = "UjiE2eSementara9!";

function buatKlienSupabaseServiceSkrip() {
  const { NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = getEnvAdminAwal();
  return createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function daftarSemuaPenggunaAuth(supabase: ReturnType<typeof buatKlienSupabaseServiceSkrip>) {
  const hasil: Array<{ id: string; email?: string }> = [];
  let halaman = 1;
  const perHalaman = 1000;

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page: halaman,
      perPage: perHalaman,
    });
    if (error) {
      throw new Error(`Gagal memuat daftar pengguna Supabase Auth: ${error.message}`);
    }
    const pengguna = data.users ?? [];
    hasil.push(...pengguna.map((item) => ({ id: item.id, email: item.email })));
    if (pengguna.length < perHalaman) {
      break;
    }
    halaman += 1;
  }

  return hasil;
}

export async function loginAdminDiBrowser(
  page: Page,
  email: string,
  sandi: string,
  nextPath = "/admin/login"
): Promise<void> {
  await page.goto(nextPath);
  await page.locator("#login-admin-email").fill(email);
  await page.locator("#login-admin-sandi").fill(sandi);
  await page.getByRole("button", { name: "Masuk" }).click();
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === "/admin" ||
      (url.pathname.startsWith("/admin/") && url.pathname !== "/admin/login"),
    { timeout: 15000 }
  );
  await expect(page.getByRole("navigation", { name: "Navigasi Admin" })).toBeVisible();
}

export async function keluarAdminDiBrowser(page: Page): Promise<void> {
  await page
    .getByRole("navigation", { name: "Navigasi Admin" })
    .getByRole("button", { name: "Keluar" })
    .click();
  await expect(page).toHaveURL(/\/admin\/login(?:\?.*)?$/, { timeout: 15000 });
  await expect(page.locator("#login-admin-email")).toBeVisible();
}

export async function pastikanAkunUji(
  email: string,
  peran: PeranAdminUji,
  sandi: string = SANDI_UJI_E2E
): Promise<string> {
  const emailBersih = email.trim().toLowerCase();
  const supabase = buatKlienSupabaseServiceSkrip();
  const { db, tutup } = buatKlienSkrip();

  try {
    const semuaPenggunaAuth = await daftarSemuaPenggunaAuth(supabase);
    const sudahAda = semuaPenggunaAuth.find((item) => item.email?.toLowerCase() === emailBersih);

    let idPengguna: string;
    if (sudahAda) {
      const { error } = await supabase.auth.admin.updateUserById(sudahAda.id, {
        password: sandi,
        email_confirm: true,
      });
      if (error) {
        throw new Error(`Gagal memperbarui akun uji ${emailBersih}: ${error.message}`);
      }
      idPengguna = sudahAda.id;
    } else {
      const { data, error } = await supabase.auth.admin.createUser({
        email: emailBersih,
        password: sandi,
        email_confirm: true,
      });
      if (error || !data.user) {
        throw new Error(
          `Gagal membuat akun uji ${emailBersih}: ${error?.message ?? "user kosong"}`
        );
      }
      idPengguna = data.user.id;
    }

    await db
      .delete(adminUser)
      .where(and(eq(adminUser.email, emailBersih), ne(adminUser.id, idPengguna)));

    await db
      .insert(adminUser)
      .values({
        id: idPengguna,
        email: emailBersih,
        peran,
      })
      .onConflictDoUpdate({
        target: adminUser.id,
        set: {
          email: emailBersih,
          peran,
          updatedAt: new Date(),
        },
      });

    return idPengguna;
  } finally {
    await tutup();
  }
}

export async function bersihkanDataUjiAdmin(): Promise<void> {
  const supabase = buatKlienSupabaseServiceSkrip();
  const { db, tutup } = buatKlienSkrip();

  try {
    const barisAdminUji = await db
      .select({ id: adminUser.id, email: adminUser.email })
      .from(adminUser)
      .where(like(adminUser.email, "%@example.test"));

    const idUntukHapusAuth = new Set<string>(barisAdminUji.map((item) => item.id));

    if (barisAdminUji.length > 0) {
      await db.delete(adminUser).where(like(adminUser.email, "%@example.test"));
    }

    const semuaPenggunaAuth = await daftarSemuaPenggunaAuth(supabase);
    for (const item of semuaPenggunaAuth) {
      if (item.email?.toLowerCase().endsWith("@example.test")) {
        idUntukHapusAuth.add(item.id);
      }
    }

    for (const idPengguna of idUntukHapusAuth) {
      await supabase.auth.admin.deleteUser(idPengguna).catch(() => undefined);
    }

    await db.delete(paket).where(eq(paket.slug, "paket-uji"));
    await db.delete(promo).where(eq(promo.slug, "promo-uji"));
    await db.delete(channelTv).where(eq(channelTv.nomor, 999));
    await db.delete(areaKecamatan).where(inArray(areaKecamatan.slug, ["kecamatan-uji"]));
    await db.delete(areaKota).where(inArray(areaKota.slug, ["kota-uji", "kota-uji-2"]));
    await db.delete(faq).where(inArray(faq.slug, ["pertanyaan-uji"]));
    await db.delete(cabang).where(inArray(cabang.slug, ["cabang-uji"]));
    await db.delete(artikel).where(inArray(artikel.slug, ["artikel-uji", "artikel-uji-2"]));
    await db.delete(testimoni).where(inArray(testimoni.slug, ["penguji"]));
    await db.delete(addonPerangkat).where(inArray(addonPerangkat.slug, ["add-on-uji"]));

    await db
      .update(paket)
      .set({ hargaBulananIdr: 250000, updatedAt: new Date() })
      .where(eq(paket.slug, "velo-internet-only"));

    await db
      .update(addonOtt)
      .set({ hargaBulananIdr: 19000, updatedAt: new Date() })
      .where(eq(addonOtt.slug, "genflix"));

    await db
      .update(kontakSales)
      .set({
        namaKontak: "Sales & Layanan MyRepublic",
        nomorWa: "6288981500818",
        pesanPembukaUmum:
          "Halo Sales MyRepublic, saya ingin bertanya mengenai layanan dan promo internet MyRepublic.",
        diubahOleh: null,
        updatedAt: new Date(),
      })
      .where(eq(kontakSales.kode, "utama"));
  } finally {
    await tutup();
  }
}
