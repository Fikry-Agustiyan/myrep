import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixture";
import type { Page } from "@playwright/test";
import {
  pantauErrorHalaman,
  pusatkanDanKlik,
  verifikasiSemuaGambarTampil,
  verifikasiTanpaOverflowHorizontal,
} from "./helper-publik";

const DAFTAR_RUTE_UTAMA = ["/", "/paket", "/promo", "/bantuan", "/channel-ott"] as const;

const MATRIKS_VIEWPORT_KRITIS: ReadonlyArray<{ width: number; height: number }> = [
  { width: 320, height: 800 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 639, height: 900 },
  { width: 640, height: 900 },
  { width: 768, height: 1024 },
  { width: 1023, height: 900 },
  { width: 1024, height: 900 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
];

const VIEWPORT_STICKY_MOBILE: ReadonlyArray<{ width: number; height: number }> = [
  { width: 360, height: 800 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
];

const TARGET_AKSESIBILITAS: ReadonlyArray<{
  rute: string;
  width: number;
  height: number;
}> = [
  { rute: "/", width: 1280, height: 800 },
  { rute: "/paket", width: 1280, height: 800 },
  { rute: "/promo", width: 1280, height: 800 },
  { rute: "/bantuan", width: 1280, height: 800 },
  { rute: "/channel-ott", width: 1280, height: 800 },
  { rute: "/", width: 360, height: 800 },
];

async function bukaDanTungguSiap(page: Page, rute: string): Promise<void> {
  await page.goto(rute);
  await expect(page.locator("#konten-utama")).toBeVisible();
  await expect(page.locator('[role="status"]').filter({ hasText: /^Memuat / })).toHaveCount(0);
}

async function geserRailOttDanPastikanBergerak(page: Page): Promise<void> {
  const railOtt = page.getByRole("region", {
    name: "Daftar platform streaming OTT",
  });
  const trekRail = railOtt.locator("> div");
  const transformAwal = await trekRail.evaluate((elemen) => getComputedStyle(elemen).transform);
  await pusatkanDanKlik(page.getByRole("button", { name: "Geser daftar OTT ke kanan" }));
  await expect
    .poll(async () => trekRail.evaluate((elemen) => getComputedStyle(elemen).transform))
    .not.toBe(transformAwal);
}

async function verifikasiGridKartuPaket(page: Page, jumlahKolom: 2 | 4): Promise<void> {
  const wadahGrid = page.locator('section[aria-labelledby="judul-daftar-katalog"] article >> ..');
  const kartuPaket = page.locator('section[aria-labelledby="judul-daftar-katalog"] article');

  await expect(wadahGrid).toHaveCount(1);
  await expect
    .poll(async () =>
      wadahGrid.evaluate((elemen) => {
        const gaya = getComputedStyle(elemen);
        return {
          display: gaya.display,
          kolom: gaya.gridTemplateColumns.trim().split(/\s+/).length,
          columnGap: gaya.columnGap,
        };
      })
    )
    .toEqual({
      display: "grid",
      kolom: jumlahKolom,
      columnGap: "16px",
    });

  const kotakKartu: Array<{ x: number; y: number; width: number; height: number }> = [];
  for (let indeks = 0; indeks < jumlahKolom; indeks += 1) {
    const kotak = await kartuPaket.nth(indeks).boundingBox();
    expect(kotak, `Bounding box kartu indeks ${indeks} tidak ditemukan`).not.toBeNull();
    if (kotak) {
      kotakKartu.push(kotak);
    }
  }

  expect(kotakKartu).toHaveLength(jumlahKolom);
  const yBarisPertama = kotakKartu[0].y;
  for (let indeks = 1; indeks < kotakKartu.length; indeks += 1) {
    expect(Math.abs(kotakKartu[indeks].y - yBarisPertama)).toBeLessThanOrEqual(2);
    const jarakHorizontal =
      kotakKartu[indeks].x - (kotakKartu[indeks - 1].x + kotakKartu[indeks - 1].width);
    expect(Math.abs(jarakHorizontal - 16)).toBeLessThanOrEqual(2);
  }
}

test.describe("Responsif 11 Viewport, Sticky CTA, Grid Paket, Reduced Motion, dan Aksesibilitas", () => {
  for (const rute of DAFTAR_RUTE_UTAMA) {
    test(`harus bebas overflow horizontal di seluruh 11 viewport kritis ketika rute ${rute} dibuka (F31-C1, F32-C3)`, async ({
      page,
    }, testInfo) => {
      test.skip(
        testInfo.project.name !== "desktop-1280",
        "Pengujian matriks 11 viewport dijalankan tunggal pada project desktop-1280"
      );

      const ambilError = pantauErrorHalaman(page);
      await bukaDanTungguSiap(page, rute);

      for (const vp of MATRIKS_VIEWPORT_KRITIS) {
        await page.setViewportSize(vp);
        await page.evaluate(
          () =>
            new Promise<void>((resolve) => {
              requestAnimationFrame(() => resolve());
            })
        );
        await expect(page.locator("#konten-utama")).toBeVisible();

        const tombolHamburger = page.getByRole("button", { name: "Buka menu navigasi" });
        const navDesktop = page.locator('nav[aria-label="Navigasi Utama"]');

        const grupWaBar = page.locator("#wa-navbar-mobile");
        if (vp.width < 1280) {
          await expect(tombolHamburger).toBeVisible();
          await expect(navDesktop).toBeHidden();
          await expect(grupWaBar).toBeVisible();
          const kotakHamburger = await tombolHamburger.boundingBox();
          expect(kotakHamburger).not.toBeNull();
          if (kotakHamburger) {
            expect(kotakHamburger.height).toBeGreaterThanOrEqual(44);
          }
        } else {
          await expect(navDesktop).toBeVisible();
          await expect(tombolHamburger).toBeHidden();
          await expect(grupWaBar).toBeHidden();
        }

        if (vp.width === 320) {
          const lebarScroll = () => page.evaluate(() => document.documentElement.scrollWidth);
          expect(await lebarScroll()).toBeLessThanOrEqual(320);
          await page.addStyleTag({ content: "* { letter-spacing: 0.12em !important; }" });
          expect(await lebarScroll()).toBeLessThanOrEqual(320);
          const labelWa = page.locator("#wa-navbar-mobile a span").first();
          expect(
            await labelWa.evaluate((elemen) => elemen.getClientRects().length)
          ).toBeLessThanOrEqual(1);
          await tombolHamburger.click();
          const drawer = page.locator("#drawer-navigasi-publik");
          await expect(drawer).toBeVisible();
          expect(await lebarScroll()).toBeLessThanOrEqual(320);
          const kotakHeader = await page.getByRole("banner").boundingBox();
          const kotakDrawer = await drawer.boundingBox();
          const kotakBeranda = await drawer.getByRole("link", { name: /^Beranda$/ }).boundingBox();
          expect(kotakHeader).not.toBeNull();
          expect(kotakDrawer).not.toBeNull();
          expect(kotakBeranda).not.toBeNull();
          if (kotakHeader && kotakDrawer && kotakBeranda) {
            expect(kotakDrawer.y).toBeLessThanOrEqual(0.5);
            expect(kotakDrawer.height).toBeGreaterThanOrEqual(vp.height - 0.5);
            expect(kotakBeranda.y).toBeGreaterThanOrEqual(kotakHeader.y + kotakHeader.height - 0.5);
          }
          expect(
            await page.evaluate(() => [
              document.documentElement.style.overflow,
              document.body.style.overflow,
            ])
          ).toEqual(["hidden", "hidden"]);
          await expect(drawer.getByRole("button", { name: "Tutup menu" })).toBeVisible();
          await drawer.getByRole("button", { name: "Tutup menu" }).click();
          await expect(drawer).toBeHidden();
          await page.evaluate(() => {
            document.querySelectorAll("style").forEach((item) => {
              if (item.textContent?.includes("letter-spacing: 0.12em")) item.remove();
            });
          });
        }

        await verifikasiTanpaOverflowHorizontal(page);
      }

      expect(ambilError()).toEqual([]);
    });
  }

  test("tombol tutup drawer menutup drawer dan fokus kembali ke hamburger pada lebar 320 dan 390", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-1280",
      "Pengujian drawer lintas viewport dijalankan tunggal pada project desktop-1280"
    );

    const ambilError = pantauErrorHalaman(page);
    await bukaDanTungguSiap(page, "/");

    for (const vp of [
      { width: 320, height: 800 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      const tombolHamburger = page.getByRole("button", { name: "Buka menu navigasi" });
      await tombolHamburger.click();

      const drawer = page.locator("#drawer-navigasi-publik");
      await expect(drawer).toBeVisible();
      const tombolTutup = drawer.getByRole("button", { name: "Tutup menu" });
      await expect(tombolTutup).toBeVisible();
      const kotakTutup = await tombolTutup.boundingBox();
      expect(kotakTutup).not.toBeNull();
      if (kotakTutup) {
        expect(kotakTutup.height).toBeGreaterThanOrEqual(44);
        expect(kotakTutup.x + kotakTutup.width).toBeLessThanOrEqual(vp.width);
      }

      await tombolTutup.click();
      await expect(drawer).toBeHidden();
      await expect(tombolHamburger).toBeFocused();
      await verifikasiTanpaOverflowHorizontal(page);
    }

    expect(ambilError()).toEqual([]);
  });

  test("tidak menampilkan sticky CTA mobile ketika beranda dibuka (F31-C1)", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-1280",
      "Pengujian sticky CTA lintas viewport dijalankan tunggal pada project desktop-1280"
    );

    const ambilError = pantauErrorHalaman(page);
    await bukaDanTungguSiap(page, "/");

    for (const vp of VIEWPORT_STICKY_MOBILE) {
      await page.setViewportSize(vp);
      await expect(
        page.getByRole("link", { name: "Langganan via WhatsApp", exact: true })
      ).toHaveCount(0);
      await verifikasiTanpaOverflowHorizontal(page);
    }

    expect(ambilError()).toEqual([]);
  });

  test("harus menyusun grid kartu paket menjadi 2 kolom pada 768px dan 4 kolom pada 1280px dengan gap 16px ketika katalog paket dibuka (F31-C2)", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-1280",
      "Pengujian grid kartu paket dijalankan tunggal pada project desktop-1280"
    );

    const ambilError = pantauErrorHalaman(page);
    await bukaDanTungguSiap(page, "/paket");
    await expect(
      page.locator('section[aria-labelledby="judul-daftar-katalog"] article').first()
    ).toBeVisible();

    await page.setViewportSize({ width: 768, height: 1024 });
    await verifikasiGridKartuPaket(page, 2);

    await page.setViewportSize({ width: 1280, height: 800 });
    await verifikasiGridKartuPaket(page, 4);

    expect(ambilError()).toEqual([]);
  });

  test("harus mematikan animasi dan menyembunyikan tombol jeda banner ketika prefers-reduced-motion reduce aktif (F32-C1)", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-1280",
      "Pengujian prefers-reduced-motion dijalankan tunggal pada project desktop-1280"
    );

    const ambilError = pantauErrorHalaman(page);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await bukaDanTungguSiap(page, "/");

    const scrollBehaviorDokumen = await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior
    );
    expect(scrollBehaviorDokumen).toBe("auto");
    await expect(page.getByRole("button", { name: "Jeda banner otomatis" })).toHaveCount(0);

    const tautanKetersediaan = page.getByRole("link", {
      name: "Tanyakan ketersediaan via WhatsApp",
    });
    await expect(tautanKetersediaan).toBeVisible();
    const gayaTautan = await tautanKetersediaan.evaluate((elemen) => {
      const gaya = getComputedStyle(elemen);
      return {
        animationName: gaya.animationName,
        transitionDuration: gaya.transitionDuration,
      };
    });
    expect(gayaTautan.animationName).toBe("none");
    expect(gayaTautan.transitionDuration).toBe("0s");

    await geserRailOttDanPastikanBergerak(page);

    await page.emulateMedia({ reducedMotion: "no-preference" });
    await bukaDanTungguSiap(page, "/");
    await expect(page.getByRole("button", { name: "Jeda banner otomatis" })).toBeVisible();

    await page.emulateMedia({ reducedMotion: "reduce" });
    await bukaDanTungguSiap(page, "/paket");

    const tombolKategori = page
      .getByRole("group", { name: "Filter kategori paket" })
      .getByRole("button");
    expect(await tombolKategori.count()).toBeGreaterThan(0);

    const gayaTombolKategori = await tombolKategori.evaluateAll((elemenList) =>
      elemenList.map((elemen) => {
        const gaya = getComputedStyle(elemen);
        return {
          teks: elemen.textContent?.trim() ?? "",
          animationName: gaya.animationName,
          transitionDuration: gaya.transitionDuration,
        };
      })
    );

    for (const item of gayaTombolKategori) {
      expect(item.animationName, `Animasi aktif pada tombol ${item.teks}`).toBe("none");
      expect(item.transitionDuration, `Transisi aktif pada tombol ${item.teks}`).toBe("0s");
    }

    expect(ambilError()).toEqual([]);
  });

  for (const target of TARGET_AKSESIBILITAS) {
    test(`harus bebas pelanggaran axe-core kritis atau serius dan tanpa gambar rusak ketika rute ${target.rute} dibuka pada viewport ${target.width}x${target.height} (F32-C2, F32-C4)`, async ({
      page,
    }, testInfo) => {
      test.skip(
        testInfo.project.name !== "desktop-1280",
        "Pengujian audit axe-core dijalankan tunggal pada project desktop-1280"
      );

      const ambilError = pantauErrorHalaman(page);
      await page.setViewportSize({ width: target.width, height: target.height });
      await bukaDanTungguSiap(page, target.rute);
      await verifikasiSemuaGambarTampil(page);
      await page.evaluate(() => window.scrollTo(0, 0));

      const hasilAxe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();

      const pelanggaranBerat = hasilAxe.violations.filter(
        (item) => item.impact === "critical" || item.impact === "serious"
      );
      const detailPelanggaran = pelanggaranBerat.map((item) => ({
        id: item.id,
        impact: item.impact ?? null,
        target: item.nodes.map((node) =>
          node.target.map((bagian) => (Array.isArray(bagian) ? bagian.join(" ") : bagian)).join(" ")
        ),
      }));

      expect(
        pelanggaranBerat,
        `Pelanggaran axe-core kritis/serius pada ${target.rute} (${target.width}x${target.height}): ${JSON.stringify(detailPelanggaran)}`
      ).toHaveLength(0);

      expect(ambilError()).toEqual([]);
    });
  }
});
