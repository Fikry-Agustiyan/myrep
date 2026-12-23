import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "./fixture";
import type { BrowserContext, Page } from "@playwright/test";
import { getEnvAdminAwal } from "../../src/lib/env-skrip";
import { ambilTanggalHariIniJakarta, isPromoAktif } from "../../src/lib/validasi/promo";
import {
  SANDI_UJI_E2E,
  bersihkanDataUjiAdmin,
  keluarAdminDiBrowser,
  loginAdminDiBrowser,
  pastikanAkunUji,
} from "./helper-admin";
import { isEnvMutasiE2eAdminLokal } from "./helper-supabase-lokal";

const EMAIL_VIEWER_UJI = "e2e-viewer@example.test";
const EMAIL_EDITOR_UJI = "e2e-editor@example.test";
const EMAIL_PENGGUNA_BARU_UJI = "e2e-pengguna-baru@example.test";

let cookiesAdminUtama: Awaited<ReturnType<BrowserContext["cookies"]>> | null = null;

function hitungPromoAktifSeed(): number {
  const jalurSeed = resolve(process.cwd(), "data/seed-data.json");
  const isiMentah = JSON.parse(readFileSync(jalurSeed, "utf8")) as {
    promo: Array<{
      sudah_terbit: boolean;
      periode_mulai: string | null;
      periode_selesai: string | null;
    }>;
  };
  const hariIni = ambilTanggalHariIniJakarta();
  return isiMentah.promo.filter(
    (item) => item.sudah_terbit && isPromoAktif(item.periode_mulai, item.periode_selesai, hariIni)
  ).length;
}

async function bukaAdminUtama(page: Page, targetPath: string): Promise<void> {
  if (cookiesAdminUtama && cookiesAdminUtama.length > 0) {
    await page.context().addCookies(cookiesAdminUtama);
    await page.goto(targetPath);
    if (!new URL(page.url()).pathname.startsWith("/admin/login")) {
      await expect(page.getByRole("navigation", { name: "Navigasi Admin" })).toBeVisible();
      cookiesAdminUtama = await page.context().cookies();
      return;
    }
  }

  const { ADMIN_AWAL_EMAIL, ADMIN_AWAL_PASSWORD } = getEnvAdminAwal();
  await loginAdminDiBrowser(page, ADMIN_AWAL_EMAIL, ADMIN_AWAL_PASSWORD, targetPath);
  cookiesAdminUtama = await page.context().cookies();
}

test.describe.configure({ mode: "serial" });

test.beforeAll(async ({ browserName }, testInfo) => {
  if (Boolean(browserName) && testInfo.project.name !== "desktop-1280") {
    test.skip(true, "Pengujian CMS admin hanya dijalankan pada desktop-1280");
    return;
  }
  if (!isEnvMutasiE2eAdminLokal()) {
    return;
  }
  await bersihkanDataUjiAdmin([EMAIL_VIEWER_UJI, EMAIL_EDITOR_UJI, EMAIL_PENGGUNA_BARU_UJI]);
  await pastikanAkunUji(EMAIL_VIEWER_UJI, "viewer", SANDI_UJI_E2E);
  await pastikanAkunUji(EMAIL_EDITOR_UJI, "editor", SANDI_UJI_E2E);
});

test.beforeEach(async ({ browserName }, testInfo) => {
  test.skip(
    Boolean(browserName) && testInfo.project.name !== "desktop-1280",
    "Pengujian CMS admin hanya dijalankan pada desktop-1280"
  );
  test.skip(
    !isEnvMutasiE2eAdminLokal(),
    "Pengujian mutasi CMS admin hanya dijalankan pada stack Supabase lokal yang sama"
  );
});

test.afterAll(async ({ browserName }, testInfo) => {
  if (!browserName || testInfo.project.name !== "desktop-1280" || !isEnvMutasiE2eAdminLokal()) {
    return;
  }
  await bersihkanDataUjiAdmin([EMAIL_VIEWER_UJI, EMAIL_EDITOR_UJI, EMAIL_PENGGUNA_BARU_UJI]);
});

test("harus mengarahkan akses /admin ke login, menolak login invalid tanpa open redirect, dan mendarat di /admin ketika login valid (F19-C1, F19-C3)", async ({
  page,
}) => {
  const { ADMIN_AWAL_EMAIL, ADMIN_AWAL_PASSWORD } = getEnvAdminAwal();

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin/);
  await expect(page.locator("#login-admin-email")).toBeVisible();

  await page.goto("/admin/login?next=//evil.example.com");
  await expect(page).toHaveURL(/\/admin\/login/);

  await page.locator("#login-admin-email").fill(ADMIN_AWAL_EMAIL);
  await page.locator("#login-admin-sandi").fill("SandiSalah999!");
  await page.getByRole("button", { name: "Masuk" }).click();

  await expect(page.locator("#error-login-admin")).toContainText("EMAIL_ATAU_KATA_SANDI_SALAH");
  await expect(page.locator("#error-login-admin")).toContainText("Email atau kata sandi salah");
  await expect(page).toHaveURL(/\/admin\/login/);

  await page.locator("#login-admin-email").fill(ADMIN_AWAL_EMAIL);
  await page.locator("#login-admin-sandi").fill(ADMIN_AWAL_PASSWORD);
  await page.getByRole("button", { name: "Masuk" }).click();

  await expect(page).toHaveURL(/\/admin$/, { timeout: 15000 });
  await expect(page.getByRole("navigation", { name: "Navigasi Admin" })).toBeVisible();

  await keluarAdminDiBrowser(page);
});

test("harus membatasi aksi mutasi dan akses halaman sensitif ketika pengguna masuk sebagai Viewer dan Editor (F19-C2, F19-C4, F27-C1)", async ({
  page,
}) => {
  await loginAdminDiBrowser(page, EMAIL_VIEWER_UJI, SANDI_UJI_E2E);

  const navigasiViewer = page.getByRole("navigation", { name: "Navigasi Admin" });
  await expect(navigasiViewer.getByText("Viewer", { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Ringkasan KPI Katalog" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ubah Nomor" })).toHaveCount(0);
  await expect(navigasiViewer.getByRole("link", { name: "Pengguna & Peran" })).toHaveCount(0);

  await page.goto("/admin/paket");
  await expect(page.getByRole("note")).toContainText("Anda masuk dengan peran Viewer (hanya baca)");
  await expect(page.getByRole("button", { name: "Tambah Paket" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Ubah/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Hapus/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Terbitkan/ })).toHaveCount(0);

  await page.goto("/admin/kontak-sales");
  await expect(page.getByRole("note")).toContainText("Mode hanya baca");
  await expect(page.locator("#kontak-nama")).toBeDisabled();
  await expect(page.locator("#kontak-nomor-wa")).toBeDisabled();
  await expect(page.locator("#kontak-pesan-pembuka")).toBeDisabled();
  await expect(page.getByRole("button", { name: "Simpan Pengaturan" })).toHaveCount(0);

  await page.goto("/admin/pengguna");
  await expect(page.getByRole("region", { name: "Akses ditolak" })).toContainText("AKSES_DITOLAK");

  await keluarAdminDiBrowser(page);

  await loginAdminDiBrowser(page, EMAIL_EDITOR_UJI, SANDI_UJI_E2E);

  const navigasiEditor = page.getByRole("navigation", { name: "Navigasi Admin" });
  await expect(navigasiEditor.getByText("Editor", { exact: true })).toBeVisible();
  await expect(navigasiEditor.getByRole("link", { name: "Pengguna & Peran" })).toHaveCount(0);

  await page.goto("/admin/pengguna");
  await expect(page.getByRole("region", { name: "Akses ditolak" })).toContainText("AKSES_DITOLAK");

  await page.goto("/admin/kontak-sales");
  await expect(page.locator("#kontak-nama")).toBeDisabled();
  await expect(page.locator("#kontak-nomor-wa")).toBeDisabled();
  await expect(page.locator("#kontak-pesan-pembuka")).toBeDisabled();
  await expect(page.getByRole("button", { name: "Simpan Pengaturan" })).toHaveCount(0);

  await keluarAdminDiBrowser(page);
});

test("harus menampilkan KPI dashboard dan mengelola pengguna beserta proteksi admin terakhir ketika admin utama masuk (F19-C5, F36-C1)", async ({
  page,
}) => {
  const { ADMIN_AWAL_EMAIL } = getEnvAdminAwal();
  const jumlahPromoHarapan = hitungPromoAktifSeed();

  await bukaAdminUtama(page, "/admin");

  const bagianKpi = page.getByRole("region", { name: "Ringkasan KPI Katalog" });
  await expect(bagianKpi).toBeVisible();

  const kartuPaketTerbit = bagianKpi.locator("article", { hasText: "Paket Terbit" });
  await expect(kartuPaketTerbit).toContainText("44");

  const kartuPromoAktif = bagianKpi.locator("article", { hasText: "Promo Aktif" });
  await expect(kartuPromoAktif).toContainText(String(jumlahPromoHarapan));

  const kartuChannel = bagianKpi.locator("article", {
    hasText: "Channel TV & OTT",
  });
  await expect(kartuChannel).toContainText("155");
  await expect(kartuChannel).toContainText("145 Channel TV + 10 Platform OTT");

  const kartuKota = bagianKpi.locator("article", { hasText: "Kota Terjangkau" });
  await expect(kartuKota).toContainText("23");

  const bagianKontak = page.getByRole("region", {
    name: "Kontak WhatsApp Sales Aktif",
  });
  await expect(bagianKontak).toBeVisible();
  await expect(bagianKontak).toContainText("6288981500818");
  const tautanUbahNomor = bagianKontak.getByRole("link", { name: "Ubah Nomor" });
  await expect(tautanUbahNomor).toHaveAttribute("href", "/admin/kontak-sales");

  await page.goto("/admin/pengguna");

  const barisAdminUtama = page.getByRole("row", {
    name: new RegExp(ADMIN_AWAL_EMAIL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),
  });
  await barisAdminUtama
    .getByRole("combobox", { name: new RegExp(`Ubah peran untuk ${ADMIN_AWAL_EMAIL}`, "i") })
    .selectOption("viewer");
  await barisAdminUtama
    .getByRole("button", { name: new RegExp(`Simpan peran untuk ${ADMIN_AWAL_EMAIL}`, "i") })
    .click();

  await expect(page.locator("#pengguna-tabel-error")).toContainText(
    "ADMIN_TERAKHIR_TIDAK_BISA_DITURUNKAN"
  );
  await expect(barisAdminUtama.getByRole("cell").nth(1)).toHaveText("Admin");

  const barisViewer = page.getByRole("row", { name: /e2e-viewer@example\.test/i });
  await barisViewer
    .getByRole("combobox", { name: "Ubah peran untuk e2e-viewer@example.test" })
    .selectOption("editor");
  await barisViewer
    .getByRole("button", { name: "Simpan peran untuk e2e-viewer@example.test" })
    .click();

  await expect(barisViewer.getByRole("cell").nth(1)).toHaveText("Editor");
  await page.reload();
  await expect(
    page
      .getByRole("row", { name: /e2e-viewer@example\.test/i })
      .getByRole("cell")
      .nth(1)
  ).toHaveText("Editor");

  await page.locator("#pengguna-email").fill(EMAIL_PENGGUNA_BARU_UJI);
  await page.locator("#pengguna-sandi").fill("SandiUji123!");
  await page.locator("#pengguna-peran").selectOption("viewer");
  await page.getByRole("button", { name: "Tambah Pengguna" }).click();

  const barisPenggunaBaru = page.getByRole("row", {
    name: /e2e-pengguna-baru@example\.test/i,
  });
  await expect(barisPenggunaBaru).toBeVisible();
  await expect(barisPenggunaBaru.getByRole("cell").nth(1)).toHaveText("Viewer");

  const daftarPageError: string[] = [];
  const tanganiPageError = (error: Error) => {
    daftarPageError.push(error.message);
  };
  page.on("pageerror", tanganiPageError);

  try {
    const tombolReset = barisPenggunaBaru.getByRole("button", {
      name: `Kirim tautan reset sandi untuk ${EMAIL_PENGGUNA_BARU_UJI}`,
    });
    await tombolReset.click();
    await expect(tombolReset).toBeEnabled({ timeout: 15000 });
    await expect(tombolReset).toContainText("Kirim Reset Sandi");

    const adaToast = await page
      .getByRole("status")
      .first()
      .isVisible()
      .catch(() => false);
    const adaAlert = await page
      .locator("#pengguna-tabel-error")
      .isVisible()
      .catch(() => false);
    expect(adaToast || adaAlert).toBe(true);
    expect(daftarPageError).toEqual([]);
  } finally {
    page.off("pageerror", tanganiPageError);
  }
});

test("harus membuat, menerbitkan, memperbarui live preview dan harga, serta menghapus paket internet ketika admin mengelola /admin/paket (F20-C1, F20-C2, F36-C2, F37-C1)", async ({
  page,
}) => {
  await bukaAdminUtama(page, "/admin/paket");

  await page.getByRole("button", { name: "Tambah Paket" }).click();
  await page.locator("#paket-nama").fill("Paket Uji");
  await page.locator("#paket-slug").fill("paket-uji");
  await page.locator("#paket-kecepatan").fill("200");
  await page.locator("#paket-harga").fill("200000");

  const previewPaket = page.getByRole("complementary", {
    name: "Pratinjau langsung kartu paket",
  });
  await expect(previewPaket).toContainText("Paket Uji");
  await expect(previewPaket).toContainText("200 Mbps");
  await expect(previewPaket).toContainText("Rp200.000");

  await page.getByRole("button", { name: "Simpan Paket" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari paket internet" })).toBeVisible({
    timeout: 15000,
  });

  await page.getByRole("searchbox", { name: "Cari paket internet" }).fill("Paket Uji");
  await page.getByRole("button", { name: "Terbitkan Paket Uji" }).click();
  await expect(page.getByRole("button", { name: "Jadikan draf Paket Uji" })).toBeVisible();

  await page.goto("/paket");
  const kartuPaketUji = page.locator("article", { hasText: "Paket Uji" }).first();
  await expect(kartuPaketUji).toBeVisible();
  await expect(kartuPaketUji).toContainText("200 Mbps");
  await expect(kartuPaketUji).toContainText("Rp200.000");

  await page.goto("/admin/paket");
  await page.getByRole("searchbox", { name: "Cari paket internet" }).fill("velo-internet-only");

  try {
    await page.getByRole("button", { name: "Ubah paket Velo" }).click();
    await page.locator("#paket-harga").fill("260000");

    await expect(
      page.getByRole("complementary", { name: "Pratinjau langsung kartu paket" })
    ).toContainText("Rp260.000");

    await page.getByRole("button", { name: "Simpan Paket" }).click();
    await expect(page.getByRole("searchbox", { name: "Cari paket internet" })).toBeVisible({
      timeout: 15000,
    });
    await page.getByRole("searchbox", { name: "Cari paket internet" }).fill("velo-internet-only");
    await expect(page.getByRole("row", { name: /velo-internet-only/i })).toContainText("Rp260.000");

    await page.goto("/paket?kategori=internet_only");
    await expect(
      page.locator("article", { hasText: "Velo" }).filter({ hasText: "150 Mbps" }).first()
    ).toContainText("Rp260.000");
  } finally {
    await page.goto("/admin/paket");
    await page.getByRole("searchbox", { name: "Cari paket internet" }).fill("velo-internet-only");
    await page.getByRole("button", { name: "Ubah paket Velo" }).click();
    await page.locator("#paket-harga").fill("250000");
    await page.getByRole("button", { name: "Simpan Paket" }).click();
    await expect(page.getByRole("searchbox", { name: "Cari paket internet" })).toBeVisible({
      timeout: 15000,
    });
    await page.getByRole("searchbox", { name: "Cari paket internet" }).fill("velo-internet-only");
    await expect(page.getByRole("row", { name: /velo-internet-only/i })).toContainText("Rp250.000");
  }

  await page.goto("/paket?kategori=internet_only");
  await expect(
    page.locator("article", { hasText: "Velo" }).filter({ hasText: "150 Mbps" }).first()
  ).toContainText("Rp250.000");

  await page.goto("/admin/paket");
  await page.getByRole("searchbox", { name: "Cari paket internet" }).fill("Paket Uji");
  await page.getByRole("button", { name: "Hapus paket Paket Uji" }).click();

  const dialogHapus = page.getByRole("dialog", { name: "Hapus Paket Internet" });
  await expect(dialogHapus).toBeVisible();
  await expect(dialogHapus).toContainText("Paket Uji");
  await dialogHapus.getByRole("button", { name: "Batal" }).click();
  await expect(page.getByRole("row", { name: /Paket Uji/i })).toBeVisible();

  await page.getByRole("button", { name: "Hapus paket Paket Uji" }).click();
  await page
    .getByRole("dialog", { name: "Hapus Paket Internet" })
    .getByRole("button", { name: "Hapus Data" })
    .click();

  await expect(page.getByRole("status").first()).toContainText("Paket Uji");
  await expect(page.getByRole("row", { name: /Paket Uji/i })).toHaveCount(0);

  await page.goto("/paket");
  await expect(page.locator("article", { hasText: "Paket Uji" })).toHaveCount(0);
});

test("harus memvalidasi URL gambar, menerbitkan, mengubah periode, dan menghapus promo ketika admin mengelola /admin/promo (F21-C1, F21-C2)", async ({
  page,
}) => {
  await bukaAdminUtama(page, "/admin/promo");

  await page.getByRole("button", { name: "Tambah Promo" }).click();
  await page.locator("#promo-nama").fill("Promo Uji");
  await page.locator("#promo-periode").fill("1 Jan-31 Jan 2027");
  await page.locator("#promo-periode-mulai").fill("2027-01-01");
  await page.locator("#promo-periode-selesai").fill("2027-01-31");
  await page.locator("#promo-deskripsi").fill("Deskripsi promo uji E2E");

  await page.getByRole("button", { name: "Link Gambar Langsung" }).click();

  const daftarUrlInvalid = [
    "http://contoh.com/a.jpg",
    "javascript:alert(1)",
    "https://localhost/a.png",
    "https://contoh.com/images/image-x.png",
  ];

  for (const urlInvalid of daftarUrlInvalid) {
    await page.locator("#promo-gambar-url").fill(urlInvalid);
    await expect(page.locator("#promo-gambar-url-error")).toContainText("URL_GAMBAR_TIDAK_VALID");
    await page.getByRole("button", { name: "Simpan Promo" }).click();
    await expect(page.locator("#promo-form-error")).toContainText("DATA_TIDAK_VALID");
  }

  const tombolUpload = page.getByRole("button", { name: "Upload File" });
  await tombolUpload.click();
  await expect(tombolUpload).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Simpan Promo" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari promo" })).toBeVisible({ timeout: 15000 });

  await page.getByRole("searchbox", { name: "Cari promo" }).fill("Promo Uji");
  await page.getByRole("button", { name: "Terbitkan Promo Uji" }).click();
  await expect(page.getByRole("button", { name: "Jadikan draf Promo Uji" })).toBeVisible();

  await page.goto("/promo");
  const kartuPromo = page.locator("article", { hasText: "Promo Uji" }).first();
  await expect(kartuPromo).toBeVisible();
  await expect(kartuPromo).toContainText("1–31 Jan 2027");

  await page.goto("/admin/promo");
  await page.getByRole("searchbox", { name: "Cari promo" }).fill("Promo Uji");
  await page.getByRole("button", { name: "Ubah promo Promo Uji" }).click();
  await page.locator("#promo-periode").fill("Selama persediaan masih ada");
  await page.locator("#promo-periode-mulai").fill("");
  await page.locator("#promo-periode-selesai").fill("");
  await expect(
    page.getByLabel("Pratinjau langsung kartu promo").getByText("Selama persediaan masih ada")
  ).toBeVisible();
  await page.getByRole("button", { name: "Simpan Promo" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari promo" })).toBeVisible({ timeout: 15000 });
  await page.getByRole("searchbox", { name: "Cari promo" }).fill("Promo Uji");
  await expect(page.getByRole("row", { name: /Promo Uji/i })).toContainText(
    "Selama persediaan masih ada"
  );

  await page.goto("/promo");
  await expect(page.locator("article", { hasText: "Promo Uji" }).first()).toContainText(
    "Selama persediaan masih ada"
  );

  await page.goto("/admin/promo");
  await page.getByRole("searchbox", { name: "Cari promo" }).fill("Promo Uji");
  await page.getByRole("button", { name: "Hapus promo Promo Uji" }).click();
  await page
    .getByRole("dialog", { name: "Hapus Promo" })
    .getByRole("button", { name: "Hapus Data" })
    .click();

  await expect(page.getByRole("row", { name: /Promo Uji/i })).toHaveCount(0);

  await page.goto("/promo");
  await expect(page.locator("article", { hasText: "Promo Uji" })).toHaveCount(0);
});

test("harus mencari, memaginasi tanpa reload, menambah, mengubah, dan menghapus channel TV ketika admin mengelola /admin/channel (F22-C1, F22-C2, F36-C1)", async ({
  page,
}) => {
  await bukaAdminUtama(page, "/admin/channel");

  const cariChannel = page.getByRole("searchbox", { name: "Cari channel TV" });
  await cariChannel.fill("Indosiar");

  const barisTabel = page.locator("table tbody tr");
  await expect(barisTabel).toHaveCount(2);
  await expect(page.locator("table tbody")).toContainText("560");
  await expect(page.locator("table tbody")).toContainText("808");

  await cariChannel.fill("");

  await page.evaluate(() => {
    (window as unknown as Record<string, string>).__penandaSpaChannel = "tetap";
  });
  const tombolHalaman2 = page.getByRole("button", { name: "Halaman 2" });
  await tombolHalaman2.click();
  await expect(tombolHalaman2).toHaveAttribute("aria-current", "page");
  const penandaSetelahKlik = await page.evaluate(
    () => (window as unknown as Record<string, string>).__penandaSpaChannel
  );
  expect(penandaSetelahKlik).toBe("tetap");

  await page.getByRole("button", { name: "Tambah Channel TV" }).click();
  await page.locator("#channel-tv-nomor").fill("999");
  await page.locator("#channel-tv-nama").fill("Channel Uji");
  await page.getByRole("button", { name: "Simpan Channel TV" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari channel TV" })).toBeVisible({
    timeout: 15000,
  });

  await cariChannel.fill("999");
  await page.getByRole("button", { name: "Terbitkan Channel Uji" }).click();
  await expect(page.getByRole("button", { name: "Jadikan draf Channel Uji" })).toBeVisible();

  await page.goto("/channel-ott");
  const kartuChannel = page.locator("article", { hasText: "Channel Uji" }).first();
  await expect(kartuChannel).toBeVisible();
  await expect(kartuChannel).toContainText("Ch. 999");

  await page.goto("/admin/channel");
  await page.getByRole("searchbox", { name: "Cari channel TV" }).fill("999");
  await page.getByRole("button", { name: "Ubah channel Channel Uji" }).click();
  await page.locator("#channel-tv-nama").fill("Channel Uji 2");
  await page.getByRole("button", { name: "Simpan Channel TV" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari channel TV" })).toBeVisible({
    timeout: 15000,
  });
  await page.getByRole("searchbox", { name: "Cari channel TV" }).fill("999");
  await expect(page.getByRole("row", { name: /Channel Uji 2/i })).toBeVisible();

  await page.goto("/channel-ott");
  const kartuChannel2 = page.locator("article", { hasText: "Channel Uji 2" }).first();
  await expect(kartuChannel2).toBeVisible();
  await expect(kartuChannel2).toContainText("Ch. 999");

  await page.goto("/admin/channel");
  await page.getByRole("searchbox", { name: "Cari channel TV" }).fill("999");
  await page.getByRole("button", { name: "Hapus channel Channel Uji 2" }).click();
  await page
    .getByRole("dialog", { name: "Hapus Channel TV" })
    .getByRole("button", { name: "Hapus Data" })
    .click();

  await expect(page.getByRole("row", { name: /Channel Uji 2/i })).toHaveCount(0);

  await page.goto("/channel-ott");
  await expect(page.locator("article", { hasText: "Channel Uji 2" })).toHaveCount(0);
});

test("harus menambah, menerbitkan, mengubah, dan menghapus kota beserta cascade kecamatan ketika admin mengelola /admin/area (F23-C1, F23-C2)", async ({
  page,
}) => {
  await bukaAdminUtama(page, "/admin/area");

  await page.getByRole("button", { name: "Tambah Kota/Kabupaten" }).click();
  await page.locator("#kota-nama").fill("Kota Uji");
  await page.locator("#kota-slug").fill("kota-uji");
  await page.locator("#kota-provinsi").selectOption({ label: "DKI JAKARTA" });
  await page.getByRole("checkbox", { name: "Terjangkau jaringan Fiber MyRepublic" }).check();
  await page.getByRole("checkbox", { name: "Terbitkan di pencarian lokasi publik" }).uncheck();
  await page.getByRole("button", { name: "Simpan Wilayah" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari kota dan kabupaten" })).toBeVisible({
    timeout: 15000,
  });

  const cariKota = page.getByRole("searchbox", { name: "Cari kota dan kabupaten" });
  await cariKota.fill("Kota Uji");
  await page.getByRole("button", { name: "Terbitkan Kota Uji" }).click();
  await expect(page.getByRole("button", { name: "Jadikan draf Kota Uji" })).toBeVisible();

  await page.goto("/cek-lokasi");
  await page.locator("#pilih-provinsi").selectOption({ label: "DKI JAKARTA" });
  await expect(page.locator("#pilih-kota option", { hasText: "Kota Uji" })).toHaveCount(1);

  await page.goto("/admin/area");
  await page.locator("#tab-area-kecamatan").click();
  await page.getByRole("button", { name: "Tambah Kecamatan" }).click();
  await page.locator("#kecamatan-nama").fill("Kecamatan Uji");
  await page.locator("#kecamatan-slug").fill("kecamatan-uji");
  await page.locator("#kecamatan-kota").selectOption({ label: "Kota Uji" });
  await page.getByRole("checkbox", { name: "Terbitkan di pencarian lokasi publik" }).uncheck();
  await page.getByRole("button", { name: "Simpan Kecamatan" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari kecamatan" })).toBeVisible({
    timeout: 15000,
  });

  const cariKecamatan = page.getByRole("searchbox", { name: "Cari kecamatan" });
  await cariKecamatan.fill("Kecamatan Uji");
  await page.getByRole("button", { name: "Terbitkan Kecamatan Uji" }).click();
  await expect(page.getByRole("button", { name: "Jadikan draf Kecamatan Uji" })).toBeVisible();

  await page.goto("/cek-lokasi");
  await page.locator("#pilih-provinsi").selectOption({ label: "DKI JAKARTA" });
  await page.locator("#pilih-kota").selectOption({ label: "Kota Uji" });
  await expect(page.locator("#pilih-kecamatan option", { hasText: "Kecamatan Uji" })).toHaveCount(
    1
  );

  await page.goto("/admin/area");
  await page.getByRole("searchbox", { name: "Cari kota dan kabupaten" }).fill("Kota Uji");
  await page.getByRole("button", { name: "Ubah wilayah Kota Uji" }).click();
  await page.locator("#kota-nama").fill("Kota Uji 2");
  await page.getByRole("button", { name: "Simpan Wilayah" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari kota dan kabupaten" })).toBeVisible({
    timeout: 15000,
  });
  await page.getByRole("searchbox", { name: "Cari kota dan kabupaten" }).fill("Kota Uji 2");
  await expect(page.getByRole("row", { name: /Kota Uji 2/i })).toBeVisible();

  await page.goto("/cek-lokasi");
  await page.locator("#pilih-provinsi").selectOption({ label: "DKI JAKARTA" });
  await expect(page.locator("#pilih-kota option", { hasText: "Kota Uji 2" })).toHaveCount(1);

  await page.goto("/admin/area");
  await page.getByRole("searchbox", { name: "Cari kota dan kabupaten" }).fill("Kota Uji 2");
  await page.getByRole("button", { name: "Hapus wilayah Kota Uji 2" }).click();
  await page
    .getByRole("dialog", { name: "Hapus Kota / Kabupaten" })
    .getByRole("button", { name: "Hapus Data" })
    .click();

  await expect(page.getByRole("row", { name: /Kota Uji 2/i })).toHaveCount(0);

  await page.locator("#tab-area-kecamatan").click();
  await page.getByRole("searchbox", { name: "Cari kecamatan" }).fill("Kecamatan Uji");
  await expect(page.getByRole("row", { name: /Kecamatan Uji/i })).toHaveCount(0);

  await page.goto("/cek-lokasi");
  await page.locator("#pilih-provinsi").selectOption({ label: "DKI JAKARTA" });
  await expect(page.locator("#pilih-kota option", { hasText: /^Kota Uji/ })).toHaveCount(0);
});

test("harus menambah, menerbitkan, mengubah, dan menghapus FAQ ketika admin mengelola /admin/faq (F24-C1, F24-C2)", async ({
  page,
}) => {
  await bukaAdminUtama(page, "/admin/faq");

  await page.getByRole("button", { name: "Tambah FAQ" }).click();
  await page.locator("#faq-pertanyaan").fill("Pertanyaan Uji?");
  await page.locator("#faq-jawaban").fill("Jawaban Uji.");
  await page.getByRole("button", { name: "Simpan FAQ" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari FAQ" })).toBeVisible({ timeout: 15000 });

  const cariFaq = page.getByRole("searchbox", { name: "Cari FAQ" });
  await cariFaq.fill("Pertanyaan Uji?");
  await page.getByRole("button", { name: "Terbitkan Pertanyaan Uji?" }).click();
  await expect(page.getByRole("button", { name: "Jadikan draf Pertanyaan Uji?" })).toBeVisible();

  await page.goto("/faq");
  await page.getByRole("button", { name: "Pertanyaan Uji?" }).click();
  await expect(page.getByText("Jawaban Uji.")).toBeVisible();

  await page.goto("/admin/faq");
  await page.getByRole("searchbox", { name: "Cari FAQ" }).fill("Pertanyaan Uji?");
  await page.getByRole("button", { name: "Ubah FAQ Pertanyaan Uji?" }).click();
  await page.locator("#faq-jawaban").fill("Jawaban Uji 2.");
  await page.getByRole("button", { name: "Simpan FAQ" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari FAQ" })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole("status").first()).toContainText("FAQ berhasil disimpan.");

  await page.goto("/faq");
  await page.getByRole("button", { name: "Pertanyaan Uji?" }).click();
  await expect(page.getByText("Jawaban Uji 2.")).toBeVisible();

  await page.goto("/admin/faq");
  await page.getByRole("searchbox", { name: "Cari FAQ" }).fill("Pertanyaan Uji?");
  await page.getByRole("button", { name: "Hapus FAQ Pertanyaan Uji?" }).click();
  await page
    .getByRole("dialog", { name: "Hapus FAQ" })
    .getByRole("button", { name: "Hapus Data" })
    .click();

  await expect(page.getByRole("row", { name: /Pertanyaan Uji\?/i })).toHaveCount(0);

  await page.goto("/faq");
  await expect(page.getByRole("button", { name: "Pertanyaan Uji?" })).toHaveCount(0);
});

test("harus menambah, menerbitkan, mengubah, dan menghapus cabang ketika admin mengelola /admin/cabang (F25-C1, F25-C2)", async ({
  page,
}) => {
  await bukaAdminUtama(page, "/admin/cabang");

  await page.getByRole("button", { name: "Tambah Cabang" }).click();
  await page.locator("#cabang-nama").fill("Cabang Uji");
  await page.locator("#cabang-alamat").fill("Jalan Uji No. 1");
  await page.getByRole("button", { name: "Simpan Cabang" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari cabang" })).toBeVisible({
    timeout: 15000,
  });

  const cariCabang = page.getByRole("searchbox", { name: "Cari cabang" });
  await cariCabang.fill("Cabang Uji");
  await page.getByRole("button", { name: "Terbitkan Cabang Uji" }).click();
  await expect(page.getByRole("button", { name: "Jadikan draf Cabang Uji" })).toBeVisible();

  await page.goto("/cabang");
  const kartuCabang = page.locator("article", { hasText: "Cabang Uji" }).first();
  await expect(kartuCabang).toBeVisible();
  await expect(kartuCabang).toContainText("Jalan Uji No. 1");

  await page.goto("/admin/cabang");
  await page.getByRole("searchbox", { name: "Cari cabang" }).fill("Cabang Uji");
  await page.getByRole("button", { name: "Ubah cabang Cabang Uji" }).click();
  await page.locator("#cabang-alamat").fill("Jalan Uji No. 2");
  await page.getByRole("button", { name: "Simpan Cabang" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari cabang" })).toBeVisible({
    timeout: 15000,
  });
  await page.getByRole("searchbox", { name: "Cari cabang" }).fill("Cabang Uji");
  await expect(page.getByRole("row", { name: /Cabang Uji/i })).toContainText("Jalan Uji No. 2");

  await page.goto("/cabang");
  await expect(page.locator("article", { hasText: "Cabang Uji" }).first()).toContainText(
    "Jalan Uji No. 2"
  );

  await page.goto("/admin/cabang");
  await page.getByRole("searchbox", { name: "Cari cabang" }).fill("Cabang Uji");
  await page.getByRole("button", { name: "Hapus cabang Cabang Uji" }).click();
  await page
    .getByRole("dialog", { name: "Hapus Cabang" })
    .getByRole("button", { name: "Hapus Data" })
    .click();

  await expect(page.getByRole("row", { name: /Cabang Uji/i })).toHaveCount(0);

  await page.goto("/cabang");
  await expect(page.locator("article", { hasText: "Cabang Uji" })).toHaveCount(0);
});

test("harus memvalidasi domain resmi, menerbitkan, mengubah, dan menghapus artikel ketika admin mengelola /admin/artikel (F26-C1, F26-C2)", async ({
  page,
}) => {
  await bukaAdminUtama(page, "/admin/artikel");

  await page.getByRole("button", { name: "Tambah Artikel" }).click();
  await page.locator("#artikel-judul").fill("Artikel Uji");

  await page.locator("#artikel-url").fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Simpan Artikel" }).click();
  await expect(page.locator("#artikel-url-error")).toContainText("URL_ARTIKEL_TIDAK_VALID");

  await page.locator("#artikel-url").fill("https://contoh.co.id/artikel");
  await page.getByRole("button", { name: "Simpan Artikel" }).click();
  await expect(page.locator("#artikel-url-error")).toContainText("URL_ARTIKEL_TIDAK_VALID");

  await page.locator("#artikel-url").fill("https://www.myrepublic.co.id/artikel-uji");
  await page.getByRole("button", { name: "Simpan Artikel" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari artikel" })).toBeVisible({
    timeout: 15000,
  });

  const cariArtikel = page.getByRole("searchbox", { name: "Cari artikel" });
  await cariArtikel.fill("Artikel Uji");
  await page.getByRole("button", { name: "Terbitkan Artikel Uji" }).click();
  await expect(page.getByRole("button", { name: "Jadikan draf Artikel Uji" })).toBeVisible();

  await page.goto("/berita");
  await expect(page.getByRole("link", { name: "Artikel Uji" })).toBeVisible();

  await page.goto("/admin/artikel");
  await page.getByRole("searchbox", { name: "Cari artikel" }).fill("Artikel Uji");
  await page.getByRole("button", { name: "Ubah artikel Artikel Uji" }).click();
  await page.locator("#artikel-judul").fill("Artikel Uji 2");
  await page.getByRole("button", { name: "Simpan Artikel" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari artikel" })).toBeVisible({
    timeout: 15000,
  });
  await page.getByRole("searchbox", { name: "Cari artikel" }).fill("Artikel Uji 2");
  await expect(page.getByRole("row", { name: /Artikel Uji 2/i })).toBeVisible();

  await page.goto("/berita");
  await expect(page.getByRole("link", { name: "Artikel Uji 2" })).toBeVisible();

  await page.goto("/admin/artikel");
  await page.getByRole("searchbox", { name: "Cari artikel" }).fill("Artikel Uji 2");
  await page.getByRole("button", { name: "Hapus artikel Artikel Uji 2" }).click();
  await page
    .getByRole("dialog", { name: "Hapus Artikel" })
    .getByRole("button", { name: "Hapus Data" })
    .click();

  await expect(page.getByRole("row", { name: /Artikel Uji 2/i })).toHaveCount(0);

  await page.goto("/berita");
  await expect(page.getByRole("link", { name: "Artikel Uji 2" })).toHaveCount(0);
});

test("harus memvalidasi nomor WhatsApp, menormalisasi ke 628, memperbarui tautan publik /bisnis, dan memulihkan nomor awal ketika admin mengelola /admin/kontak-sales (F27-C1, F27-C2)", async ({
  page,
}) => {
  const { ADMIN_AWAL_EMAIL } = getEnvAdminAwal();

  await bukaAdminUtama(page, "/admin/kontak-sales");

  await expect(page.getByRole("button", { name: /tambah|hapus/i })).toHaveCount(0);

  await page.locator("#kontak-nomor-wa").fill("08123");
  await page.getByRole("button", { name: "Simpan Pengaturan" }).click();
  await expect(page.locator("#kontak-nomor-wa-error")).toContainText("NOMOR_WA_TIDAK_VALID");

  try {
    await page.locator("#kontak-nomor-wa").fill("081234567890");
    await page.getByRole("button", { name: "Simpan Pengaturan" }).click();
    await expect(page.getByRole("status").first()).toContainText(
      "Kontak WhatsApp sales berhasil diperbarui."
    );
    await expect(page.locator("#kontak-nomor-wa")).toHaveValue("6281234567890");
    await expect(
      page.getByRole("complementary", { name: "Pratinjau kontak WhatsApp" })
    ).toContainText(ADMIN_AWAL_EMAIL);

    await page.goto("/bisnis");
    const tautanBisnisUji = page.getByRole("link", { name: "Hubungi Sales" }).first();
    await expect(tautanBisnisUji).toHaveAttribute(
      "href",
      /^https:\/\/wa\.me\/6281234567890\?text=/
    );
  } finally {
    await page.goto("/admin/kontak-sales");
    await page.locator("#kontak-nomor-wa").fill("6288981500818");
    await page.getByRole("button", { name: "Simpan Pengaturan" }).click();
    await expect(page.getByRole("status").first()).toContainText(
      "Kontak WhatsApp sales berhasil diperbarui.",
      { timeout: 15000 }
    );
    await expect(page.locator("#kontak-nomor-wa")).toHaveValue("6288981500818");
  }

  await page.goto("/bisnis");
  const tautanBisnisPulih = page.getByRole("link", { name: "Hubungi Sales" }).first();
  await expect(tautanBisnisPulih).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/6288981500818\?text=/
  );
});

test("harus menambah, menerbitkan, mengubah, dan menghapus testimoni ketika admin mengelola /admin/testimoni (F28-C1, F28-C2)", async ({
  page,
}) => {
  await bukaAdminUtama(page, "/admin/testimoni");

  await page.getByRole("button", { name: "Tambah Testimoni" }).click();
  await page.locator("#testimoni-nama").fill("Penguji");
  await page.locator("#testimoni-segmen").fill("Gamers PC");
  await page.locator("#testimoni-teks").fill("Testimoni awal penguji.");
  await page.getByRole("button", { name: "Simpan Testimoni" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari testimoni" })).toBeVisible({
    timeout: 15000,
  });

  const cariTestimoni = page.getByRole("searchbox", { name: "Cari testimoni" });
  await cariTestimoni.fill("Penguji");
  await page.getByRole("button", { name: "Terbitkan Penguji" }).click();
  await expect(page.getByRole("button", { name: "Jadikan draf Penguji" })).toBeVisible();

  await page.goto("/mygamer");
  const kartuTestimoni = page.locator("article", { hasText: "Penguji" }).first();
  await expect(kartuTestimoni).toBeVisible();
  await expect(kartuTestimoni).toContainText("Gamers PC");
  await expect(kartuTestimoni).toContainText("Testimoni awal penguji.");

  await page.goto("/admin/testimoni");
  await page.getByRole("searchbox", { name: "Cari testimoni" }).fill("Penguji");
  await page.getByRole("button", { name: "Ubah testimoni Penguji" }).click();
  await page.locator("#testimoni-teks").fill("Testimoni pembaruan penguji.");
  await page.getByRole("button", { name: "Simpan Testimoni" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari testimoni" })).toBeVisible({
    timeout: 15000,
  });
  await page.getByRole("searchbox", { name: "Cari testimoni" }).fill("Penguji");
  await expect(page.getByRole("row", { name: /Penguji/i })).toContainText(
    "Testimoni pembaruan penguji."
  );

  await page.goto("/mygamer");
  await expect(page.locator("article", { hasText: "Penguji" }).first()).toContainText(
    "Testimoni pembaruan penguji."
  );

  await page.goto("/admin/testimoni");
  await page.getByRole("searchbox", { name: "Cari testimoni" }).fill("Penguji");
  await page.getByRole("button", { name: "Hapus testimoni Penguji" }).click();
  await page
    .getByRole("dialog", { name: "Hapus Testimoni" })
    .getByRole("button", { name: "Hapus Data" })
    .click();

  await expect(page.getByRole("row", { name: /Penguji/i })).toHaveCount(0);

  await page.goto("/mygamer");
  await expect(page.locator("article", { hasText: "Penguji" })).toHaveCount(0);
});

test("harus mengelola add-on perangkat baru serta mengubah dan memulihkan harga add-on OTT ketika admin mengelola /admin/addon (F29-C1, F29-C2)", async ({
  page,
}) => {
  await bukaAdminUtama(page, "/admin/addon");

  await page.getByRole("button", { name: "Tambah Add-on Perangkat" }).click();
  await page.locator("#addon-perangkat-nama").fill("Add-on Uji");
  await page.locator("#addon-perangkat-harga").fill("10000");
  await page.locator("#addon-perangkat-benefit").fill("Poin uji");
  await page.getByRole("button", { name: "Simpan Add-on Perangkat" }).click();
  await expect(page.getByRole("searchbox", { name: "Cari add-on perangkat" })).toBeVisible({
    timeout: 15000,
  });

  const cariPerangkat = page.getByRole("searchbox", {
    name: "Cari add-on perangkat",
  });
  await cariPerangkat.fill("Add-on Uji");
  await page.getByRole("button", { name: "Terbitkan Add-on Uji" }).click();
  await expect(page.getByRole("button", { name: "Jadikan draf Add-on Uji" })).toBeVisible();

  await page.goto("/addon");
  const kartuAddonUji = page.locator("article", { hasText: "Add-on Uji" }).first();
  await expect(kartuAddonUji).toBeVisible();
  await expect(kartuAddonUji).toContainText("Rp10.000");
  await expect(kartuAddonUji).toContainText("Poin uji");

  await page.goto("/admin/addon");
  await page.getByRole("searchbox", { name: "Cari add-on perangkat" }).fill("Add-on Uji");
  await page.getByRole("button", { name: "Hapus add-on perangkat Add-on Uji" }).click();
  await page
    .getByRole("dialog", { name: "Hapus Add-on Perangkat" })
    .getByRole("button", { name: "Hapus Data" })
    .click();

  await expect(page.getByRole("row", { name: /Add-on Uji/i })).toHaveCount(0);

  await page.goto("/addon");
  await expect(page.locator("article", { hasText: "Add-on Uji" })).toHaveCount(0);

  await page.goto("/admin/addon");
  await page.locator("#tab-addon-ott").click();
  await page.getByRole("searchbox", { name: "Cari add-on OTT" }).fill("Genflix");

  try {
    await page.getByRole("button", { name: "Ubah add-on OTT Genflix" }).click();
    await page.locator("#addon-ott-harga").fill("20000");
    await page.getByRole("button", { name: "Simpan Add-on OTT" }).click();
    await expect(page.getByRole("searchbox", { name: "Cari add-on OTT" })).toBeVisible({
      timeout: 15000,
    });
    await page.getByRole("searchbox", { name: "Cari add-on OTT" }).fill("Genflix");
    await expect(page.getByRole("row", { name: /Genflix/i })).toContainText("Rp20.000");

    await page.goto("/addon");
    await expect(page.locator("article", { hasText: "Genflix" }).first()).toContainText("Rp20.000");
  } finally {
    await page.goto("/admin/addon");
    await page.locator("#tab-addon-ott").click();
    await page.getByRole("searchbox", { name: "Cari add-on OTT" }).fill("Genflix");
    await page.getByRole("button", { name: "Ubah add-on OTT Genflix" }).click();
    await page.locator("#addon-ott-harga").fill("19000");
    await page.getByRole("button", { name: "Simpan Add-on OTT" }).click();
    await expect(page.getByRole("searchbox", { name: "Cari add-on OTT" })).toBeVisible({
      timeout: 15000,
    });
    await page.getByRole("searchbox", { name: "Cari add-on OTT" }).fill("Genflix");
    await expect(page.getByRole("row", { name: /Genflix/i })).toContainText("Rp19.000");
  }

  await page.goto("/addon");
  await expect(page.locator("article", { hasText: "Genflix" }).first()).toContainText("Rp19.000");
});
