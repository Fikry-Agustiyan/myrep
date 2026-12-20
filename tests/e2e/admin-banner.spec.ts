import { expect, test } from "./fixture";
import type { Page } from "@playwright/test";
import { eq, like } from "drizzle-orm";
import { createClient } from "@supabase/supabase-js";
import { buatKlienSkrip } from "../../db/klien-skrip";
import { bannerBeranda } from "../../db/schema";
import {
  SANDI_UJI_E2E,
  bersihkanAkunUji,
  keluarAdminDiBrowser,
  loginAdminDiBrowser,
  pastikanAkunUji,
} from "./helper-admin";
import { isEnvMutasiE2eAdminLokal, pastikanEnvMutasiE2eAdminLokal } from "./helper-supabase-lokal";

const EMAIL_EDITOR_UJI = "e2e-editor@banner-uji.example.test";
const EMAIL_VIEWER_UJI = "e2e-viewer@banner-uji.example.test";

async function bersihkanBannerUji(): Promise<void> {
  pastikanEnvMutasiE2eAdminLokal();
  const { db, tutup } = buatKlienSkrip();
  try {
    await db.delete(bannerBeranda).where(like(bannerBeranda.slug, "banner-uji-e2e%"));
  } finally {
    await tutup();
  }
}

async function bersihkanFileBannerUji(): Promise<void> {
  pastikanEnvMutasiE2eAdminLokal();
  const { db, tutup } = buatKlienSkrip();
  try {
    const baris = await db
      .select({ gambarUrl: bannerBeranda.gambarUrl })
      .from(bannerBeranda)
      .where(eq(bannerBeranda.slug, "banner-uji-e2e-unggah"));
    if (baris.length === 0) {
      return;
    }
    const urlSupabase = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const kunciService = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!urlSupabase || !kunciService) {
      throw new Error("Cleanup file banner uji ditolak karena konfigurasi Supabase lokal kosong");
    }
    const urlGambar = new URL(baris[0].gambarUrl);
    if (urlGambar.origin !== new URL(urlSupabase).origin) {
      throw new Error("Cleanup file banner uji ditolak karena origin gambar bukan Supabase lokal");
    }
    const cocokPath = urlGambar.pathname.match(
      /^\/storage\/v1\/object\/public\/media\/(banner\/[A-Za-z0-9][A-Za-z0-9._-]*)$/
    );
    if (!cocokPath) {
      throw new Error("Cleanup file banner uji ditolak karena path objek bukan banner/<file aman>");
    }
    const pathObjek = cocokPath[1];
    const namaFile = pathObjek.slice("banner/".length);
    const supabase = createClient(urlSupabase, kunciService, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error: errorHapus } = await supabase.storage.from("media").remove([pathObjek]);
    if (errorHapus) {
      throw new Error(`Gagal menghapus objek banner uji: ${errorHapus.message}`);
    }
    const batasPerHalaman = 100;
    for (let offset = 0; ; offset += batasPerHalaman) {
      const { data: daftarObjek, error: errorDaftar } = await supabase.storage
        .from("media")
        .list("banner", { limit: batasPerHalaman, offset, search: namaFile });
      if (errorDaftar) {
        throw new Error(`Gagal memverifikasi cleanup objek banner uji: ${errorDaftar.message}`);
      }
      if (daftarObjek.some((objek) => objek.name === namaFile)) {
        throw new Error("Objek banner uji masih ada setelah cleanup Storage");
      }
      if (daftarObjek.length < batasPerHalaman) {
        break;
      }
    }
  } finally {
    await tutup();
  }
}

async function tambahBannerUji(
  page: Page,
  judul: string,
  urutan: number,
  terbitkan: boolean
): Promise<void> {
  await page.getByRole("button", { name: "Tambah Banner" }).click();
  await page.getByLabel("Judul Banner").fill(judul);
  await page.getByLabel("Teks Alternatif Gambar").fill(`Gambar ${judul}`);
  await page.getByLabel("Urutan Tampil").fill(String(urutan));
  await page.getByRole("button", { name: "Link Gambar Langsung" }).click();
  await page
    .getByLabel("Tautan gambar langsung Banner Beranda")
    .fill("https://sapi.myrepublic.net.id/uploads/banner-uji-e2e.jpg");
  await page.getByLabel("Tautan Tujuan").fill("/air");
  if (terbitkan) {
    await page.getByLabel("Tampilkan banner di beranda").check();
  }
  await page.getByRole("button", { name: "Simpan Banner" }).click();
  await expect(page.getByRole("button", { name: "Tambah Banner" })).toBeVisible({
    timeout: 15000,
  });
}

test.describe.configure({ mode: "serial" });

test.beforeAll(async ({ browserName }, testInfo) => {
  if (!browserName || testInfo.project.name !== "desktop-1280" || !isEnvMutasiE2eAdminLokal()) {
    return;
  }
  await bersihkanBannerUji();
  await pastikanAkunUji(EMAIL_EDITOR_UJI, "editor", SANDI_UJI_E2E);
  await pastikanAkunUji(EMAIL_VIEWER_UJI, "viewer", SANDI_UJI_E2E);
});

test.beforeEach(async ({ browserName }, testInfo) => {
  test.skip(
    !browserName || testInfo.project.name !== "desktop-1280",
    "Pengujian admin banner hanya dijalankan pada desktop-1280"
  );
  test.skip(
    !isEnvMutasiE2eAdminLokal(),
    "Pengujian mutasi admin banner hanya dijalankan pada stack Supabase lokal yang sama"
  );
});

test.afterAll(async ({ browserName }, testInfo) => {
  if (!browserName || testInfo.project.name !== "desktop-1280" || !isEnvMutasiE2eAdminLokal()) {
    return;
  }
  const daftarCleanup = [
    () => bersihkanFileBannerUji(),
    () => bersihkanBannerUji(),
    () => bersihkanAkunUji([EMAIL_EDITOR_UJI, EMAIL_VIEWER_UJI]),
  ];
  const daftarError: unknown[] = [];
  for (const cleanup of daftarCleanup) {
    try {
      await cleanup();
    } catch (error) {
      daftarError.push(error);
    }
  }
  if (daftarError.length > 0) {
    throw new AggregateError(daftarError, "Cleanup banner uji gagal sebagian");
  }
});

test("harus membuat, menerbitkan, memindah urutan, mengubah, dan menghapus banner ketika editor mengelola /admin/banner", async ({
  page,
}) => {
  await loginAdminDiBrowser(page, EMAIL_EDITOR_UJI, SANDI_UJI_E2E, "/admin/banner");
  await expect(page.getByText(/Total \d+ banner terdaftar/)).toBeVisible();

  await tambahBannerUji(page, "Banner Uji E2E Satu", 901, false);
  await tambahBannerUji(page, "Banner Uji E2E Dua", 902, false);

  await page.getByLabel("Cari banner beranda").fill("Banner Uji E2E");
  const barisUji = page.locator("tbody tr");
  await expect(barisUji).toHaveCount(2);
  await expect(barisUji.nth(0)).toContainText("Banner Uji E2E Satu");
  await expect(barisUji.nth(1)).toContainText("Banner Uji E2E Dua");

  await page.getByRole("button", { name: "Naikkan urutan banner Banner Uji E2E Dua" }).click();
  await expect(barisUji.nth(0)).toContainText("Banner Uji E2E Dua", { timeout: 15000 });
  await expect(barisUji.nth(1)).toContainText("Banner Uji E2E Satu");

  await page.getByRole("button", { name: "Terbitkan banner Banner Uji E2E Dua" }).click();
  await expect(
    page.getByRole("button", { name: "Sembunyikan banner Banner Uji E2E Dua" })
  ).toBeVisible({ timeout: 15000 });
  await expect(barisUji.nth(0)).toContainText("Terbit");

  await page.getByRole("button", { name: "Ubah banner Banner Uji E2E Satu" }).click();
  await page.getByLabel("Judul Banner").fill("Banner Uji E2E Satu Diubah");
  await page.getByRole("button", { name: "Simpan Banner" }).click();
  await expect(
    page.locator("tbody").getByText("Banner Uji E2E Satu Diubah", { exact: true })
  ).toBeVisible({ timeout: 15000 });

  await page.getByLabel("Cari banner beranda").fill("Banner Uji E2E");
  await page.getByRole("button", { name: "Hapus banner Banner Uji E2E Satu Diubah" }).click();
  await page.getByRole("button", { name: "Hapus Data" }).click();
  await expect(
    page.locator("tbody").getByText("Banner Uji E2E Satu Diubah", { exact: true })
  ).toHaveCount(0, { timeout: 15000 });

  await page.getByRole("button", { name: "Hapus banner Banner Uji E2E Dua" }).click();
  await page.getByRole("button", { name: "Hapus Data" }).click();
  await expect(page.locator("tbody").getByText("Banner Uji E2E Dua", { exact: true })).toHaveCount(
    0,
    { timeout: 15000 }
  );

  await keluarAdminDiBrowser(page);
});

test("harus mengunggah PNG nyata ke Storage dan menampilkannya di pratinjau serta beranda ketika editor memakai Upload File", async ({
  page,
}) => {
  test.skip(
    !isEnvMutasiE2eAdminLokal(),
    "Upload Storage nyata hanya dijalankan pada stack Supabase lokal yang sama"
  );
  await loginAdminDiBrowser(page, EMAIL_EDITOR_UJI, SANDI_UJI_E2E, "/admin/banner");
  await page.getByRole("button", { name: "Tambah Banner" }).click();
  await page.getByLabel("Judul Banner").fill("Banner Uji E2E Unggah");
  await page.getByLabel("Teks Alternatif Gambar").fill("Gambar banner uji unggah E2E");
  await page.getByLabel("Urutan Tampil").fill("900");
  await page.locator("#banner-gambar-url-file").setInputFiles({
    name: "banner-uji-e2e.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAABLAAAAEsCAYAAADTvUpQAAAHWklEQVR42u3YMQ0AAAjAMPzgCx8oBxsk9KiBnYvKHgAAAAC4KkQAAAAAwMACAAAAAAMLAAAAAAMLAAAAAAwsAAAAADCwAAAAADCwAAAAAMDAAgAAAMDAAgAAAAADCwAAAAAMLAAAAAAMLAAAAAAwsAAAAAAwsAAAAADAwAIAAAAAAwsAAAAAAwsAAAAADCwAAAAADCwAAAAAMLAAAAAAwMACAAAAwMACAAAAAAMLAAAAAANLBAAAAAAMLAAAAAAwsAAAAAAwsAAAAADAwAIAAAAAAwsAAAAAAwsAAAAADCwAAAAADCwAAAAAMLAAAAAAwMACAAAAwMACAAAAAAMLAAAAAAMLAAAAAAwsAAAAADCwAAAAADCwAAAAAMDAAgAAAMDAAgAAAAADCwAAAAAMLAAAAAAMLAAAAAAwsAAAAAAwsEQAAAAAwMACAAAAAAMLAAAAAAMLAAAAAAwsAAAAADCwAAAAADCwAAAAAMDAAgAAAMDAAgAAAAADCwAAAAAMLAAAAAAMLAAAAAAwsAAAAAAwsAAAAADAwAIAAAAAAwsAAAAAAwsAAAAADCwAAAAADCwAAAAAMLAAAAAAwMACAAAAwMACAAAAAAMLAAAAAANLCAAAAAAMLAAAAAAwsAAAAAAwsAAAAADAwAIAAAAAAwsAAAAAAwsAAAAADCwAAAAADCwAAAAAMLAAAAAAwMACAAAAwMACAAAAAAMLAAAAAAMLAAAAAAwsAAAAADCwAAAAADCwAAAAAMDAAgAAAMDAAgAAAAADCwAAAAAMLAAAAAAMLAAAAAAwsAAAAAAwsAAAAADAwAIAAAAAAwsAAAAAAwsAAAAADCwAAAAAMLAAAAAAMLAAAAAAwMACAAAAwMACAAAAAAMLAAAAAAwsAAAAAAwsAAAAADCwAAAAADCwAAAAAMDAAgAAAAADCwAAAAADCwAAAAAMLAAAAAAMLAAAAAAwsAAAAADAwAIAAADAwAIAAAAAAwsAAAAAAwsAAAAADCwAAAAAMLAAAAAAMLAAAAAAwMACAAAAAAMLAAAAAAMLAAAAAAwsAAAAAAwsAAAAADCwAAAAAMDAAgAAAMDAAgAAAAADCwAAAAADCwAAAAAMLAAAAAAwsAAAAAAwsAAAAADAwAIAAADAwAIAAAAAAwsAAAAADCwAAAAADCwAAAAAMLAAAAAAMLAAAAAAwMACAAAAAAMLAAAAAAMLAAAAAAwsAAAAADCwAAAAADCwAAAAAMDAAgAAAMDAAgAAAAADCwAAAAAMLAAAAAAMLAAAAAAwsAAAAAAwsAAAAADAwAIAAAAAAwsAAAAAAwsAAAAADCwAAAAADCwAAAAAMLAAAAAAwMACAAAAwMACAAAAAAMLAAAAAAMLAAAAAAwsAAAAADCwAAAAADCwAAAAAMDAAgAAAAADCwAAAAADCwAAAAAMLAAAAAAMLAAAAAAwsAAAAADAwAIAAADAwAIAAAAAAwsAAAAAAwsAAAAADCwAAAAAMLAAAAAAMLAAAAAAwMACAAAAwMACAAAAAAMLAAAAAAwsAAAAAAwsAAAAADCwAAAAADCwAAAAAMDAAgAAAAADCwAAAAADCwAAAAAMLAAAAAAwsAAAAAAwsAAAAADAwAIAAADAwAIAAAAAAwsAAAAADCwAAAAADCwAAAAAMLAAAAAAMLAAAAAAwMACAAAAAAMLAAAAAAMLAAAAAAwsAAAAAAwsAAAAADCwAAAAAMDAAgAAAMDAAgAAAAADCwAAAAADCwAAAAAMLAAAAAAwsAAAAAAwsAAAAADAwAIAAAAAAwsAAAAAAwsAAAAADCwAAAAADCwAAAAAMLAAAAAAwMACAAAAwMACAAAAAAMLAAAAAAMLAAAAAAwsAAAAADCwAAAAADCwAAAAAMDAAgAAAMDAAgAAAAADCwAAAAAMLAAAAAAMLAAAAAAwsAAAAAAwsAAAAADAwAIAAAAAAwsAAAAAAwsAAAAADCwAAAAAMLAAAAAAMLAAAAAAwMACAAAAwMACAAAAAAMLAAAAAAwsAAAAAAwsAAAAADCwAAAAADCwAAAAAMDAAgAAAAADCwAAAAADCwAAAAAMLAAAAAAMLAAAAAAwsAAAAADAwAIAAADAwAIAAAAAAwsAAAAAAwsAAAAADCwAAAAAMLAAAAAAMLAAAAAAwMACAAAAwMASAQAAAAADCwAAAAAMLAAAAAAMLAAAAAAwsAAAAADAwAIAAADAwAIAAAAAAwsAAAAAAwsAAAAADCwAAAAAMLAAAAAAMLAAAAAAwMACAAAAwMACAAAAAAMLAAAAAAwsAAAAAAwsAAAAADCwAAAAADCwAAAAAMDAAgAAAAADCwAAAAADCwAAAAAMLAAAAAAMLBEAAAAAMLAAAAAAwMACAAAAwMACAAAAAAMLAAAAAAwsAAAAAAwsAAAAADCwAAAAADCwAAAAAMDAAgAAAAADCwAAAAADCwAAAAAMLAAAAAAMLAAAAAAwsAAAAADAwAIAAADAwAIAAAAAAwsAAACAjxbBwYyHluZvWwAAAABJRU5ErkJggg==",
      "base64"
    ),
  });
  const teksUrlUnggah = page.getByText(/\/storage\/v1\/object\/public\/media\/banner\//);
  await expect(teksUrlUnggah).toBeVisible({ timeout: 30000 });
  const urlObjekUnggah = (await teksUrlUnggah.textContent())?.trim() ?? "";
  expect(urlObjekUnggah).toMatch(
    /^http:\/\/(?:127\.0\.0\.1|localhost|\[::1\]):\d+\/storage\/v1\/object\/public\/media\/banner\/[A-Za-z0-9][A-Za-z0-9._-]*$/
  );
  const gambarPratinjau = page
    .getByLabel("Pratinjau langsung banner beranda")
    .locator("img")
    .first();
  await expect(gambarPratinjau).toBeVisible({ timeout: 15000 });
  await expect
    .poll(
      async () =>
        gambarPratinjau.evaluate((elemen) => {
          const gambar = elemen as HTMLImageElement;
          return {
            src: decodeURIComponent(gambar.currentSrc || gambar.src),
            selesai: gambar.complete,
            lebarAlami: gambar.naturalWidth,
          };
        }),
      { timeout: 15000 }
    )
    .toEqual({
      src: expect.stringContaining(urlObjekUnggah),
      selesai: true,
      lebarAlami: expect.any(Number),
    });
  await expect
    .poll(
      async () =>
        gambarPratinjau.evaluate((elemen) => {
          const gambar = elemen as HTMLImageElement;
          return gambar.complete && gambar.naturalWidth > 0;
        }),
      { timeout: 15000 }
    )
    .toBe(true);
  await expect(page.locator('[class*="poster"]')).toHaveCount(0);
  const responsObjekUnggah = await page.request.get(urlObjekUnggah);
  expect(responsObjekUnggah.ok()).toBe(true);
  expect(responsObjekUnggah.headers()["content-type"]).toContain("image/");
  await page.getByLabel("Tautan Tujuan").fill("/air");
  await page.getByLabel("Tampilkan banner di beranda").check();
  await page.getByRole("button", { name: "Simpan Banner" }).click();
  await expect(page.getByRole("button", { name: "Tambah Banner" })).toBeVisible({
    timeout: 15000,
  });

  await page.goto("/");
  await page.getByRole("button", { name: /Tampilkan banner \d+: Banner Uji E2E Unggah/ }).click();
  const tautanBanner = page.getByRole("link", { name: "Gambar banner uji unggah E2E" });
  await expect(tautanBanner).toHaveCount(1, { timeout: 15000 });
  const gambarBeranda = tautanBanner.locator("img");
  await expect
    .poll(
      async () =>
        gambarBeranda.evaluate((elemen) => {
          const gambar = elemen as HTMLImageElement;
          return {
            src: decodeURIComponent(gambar.currentSrc || gambar.src),
            selesai: gambar.complete,
            lebarAlami: gambar.naturalWidth,
          };
        }),
      { timeout: 15000 }
    )
    .toEqual({
      src: expect.stringContaining(urlObjekUnggah),
      selesai: true,
      lebarAlami: expect.any(Number),
    });
  await expect
    .poll(
      async () =>
        gambarBeranda.evaluate((elemen) => {
          const gambar = elemen as HTMLImageElement;
          return gambar.complete && gambar.naturalWidth > 0;
        }),
      { timeout: 15000 }
    )
    .toBe(true);
  const sumberGambar = await gambarBeranda.getAttribute("src");
  const responsGambar = await page.request.get(new URL(sumberGambar ?? "", page.url()).toString());
  expect(responsGambar.ok()).toBe(true);
  expect(responsGambar.headers()["content-type"]).toContain("image/");

  await page.goto("/admin/banner");
  await page.getByLabel("Cari banner beranda").fill("Banner Uji E2E Unggah");
  await bersihkanFileBannerUji();
  await page.getByRole("button", { name: "Hapus banner Banner Uji E2E Unggah" }).click();
  await page.getByRole("button", { name: "Hapus Data" }).click();
  await expect(
    page.locator("tbody").getByText("Banner Uji E2E Unggah", { exact: true })
  ).toHaveCount(0, { timeout: 15000 });
  await keluarAdminDiBrowser(page);
});

test("harus menampilkan banner hanya baca ketika viewer membuka /admin/banner", async ({
  page,
}) => {
  await loginAdminDiBrowser(page, EMAIL_VIEWER_UJI, SANDI_UJI_E2E, "/admin/banner");

  await expect(page.getByRole("note")).toContainText("peran Viewer (hanya baca)");
  await expect(page.getByRole("button", { name: "Tambah Banner" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Terbitkan banner/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Hapus banner/ })).toHaveCount(0);
  await expect(page.getByText(/Total \d+ banner terdaftar/)).toBeVisible();

  await keluarAdminDiBrowser(page);
});
