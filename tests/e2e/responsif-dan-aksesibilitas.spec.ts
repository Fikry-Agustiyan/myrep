import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixture";
import type { Page } from "@playwright/test";
import {
  pantauErrorHalaman,
  pusatkanDanKlik,
  verifikasiSemuaGambarTampil,
  verifikasiTanpaOverflowHorizontal,
} from "./helper-publik";

const DAFTAR_RUTE_UTAMA = ["/", "/paket", "/cek-lokasi", "/daftar", "/channel-ott"] as const;

const MATRIKS_VIEWPORT_KRITIS: ReadonlyArray<{ width: number; height: number }> = [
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
  { rute: "/cek-lokasi", width: 1280, height: 800 },
  { rute: "/daftar", width: 1280, height: 800 },
  { rute: "/channel-ott", width: 1280, height: 800 },
  { rute: "/", width: 360, height: 800 },
];

async function bukaDanTungguSiap(page: Page, rute: string): Promise<void> {
  await page.goto(rute);
  await expect(page.locator("#konten-utama")).toBeVisible();
  await expect(page.locator('[role="status"]').filter({ hasText: /^Memuat / })).toHaveCount(0);
}

async function geserRailDanAmbilBehavior(page: Page): Promise<ScrollBehavior | null> {
  const railOtt = page.getByRole("region", {
    name: "Daftar platform streaming OTT",
  });
  await page.evaluate(() => {
    const jendela = window as unknown as { __opsiScrollRail?: unknown[] };
    jendela.__opsiScrollRail = [];
  });
  await pusatkanDanKlik(page.getByRole("button", { name: "Geser daftar OTT ke kanan" }));
  await expect.poll(async () => railOtt.evaluate((elemen) => elemen.scrollLeft)).toBeGreaterThan(0);

  return page.evaluate(() => {
    const jendela = window as unknown as {
      __opsiScrollRail?: Array<{ behavior?: ScrollBehavior }>;
    };
    const daftar = jendela.__opsiScrollRail ?? [];
    const terakhir = daftar[daftar.length - 1];
    return terakhir?.behavior ?? null;
  });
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

test.describe("Responsif 10 Viewport, Sticky CTA, Grid Paket, Reduced Motion, dan Aksesibilitas", () => {
  for (const rute of DAFTAR_RUTE_UTAMA) {
    test(`harus bebas overflow horizontal di seluruh 10 viewport kritis ketika rute ${rute} dibuka (F31-C1, F32-C3)`, async ({
      page,
    }, testInfo) => {
      test.skip(
        testInfo.project.name !== "desktop-1280",
        "Pengujian matriks 10 viewport dijalankan tunggal pada project desktop-1280"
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

        if (vp.width < 1280) {
          await expect(tombolHamburger).toBeVisible();
          await expect(navDesktop).toBeHidden();
          const kotakHamburger = await tombolHamburger.boundingBox();
          expect(kotakHamburger).not.toBeNull();
          if (kotakHamburger) {
            expect(kotakHamburger.height).toBeGreaterThanOrEqual(44);
          }
        } else {
          await expect(navDesktop).toBeVisible();
          await expect(tombolHamburger).toBeHidden();
        }

        await verifikasiTanpaOverflowHorizontal(page);
      }

      expect(ambilError()).toEqual([]);
    });
  }

  test("harus menampilkan sticky CTA mobile di bawah 1024px dan menyembunyikannya pada 1280px ketika beranda dibuka (F31-C1)", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-1280",
      "Pengujian sticky CTA lintas viewport dijalankan tunggal pada project desktop-1280"
    );

    const ambilError = pantauErrorHalaman(page);
    await bukaDanTungguSiap(page, "/");

    const tautanSticky = page.locator('div > a[href="/daftar"]', {
      hasText: "Langganan Sekarang",
    });
    const wadahSticky = tautanSticky.locator("..");

    for (const vp of VIEWPORT_STICKY_MOBILE) {
      await page.setViewportSize(vp);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(tautanSticky).toBeVisible();
      await expect(tautanSticky).toHaveAttribute("href", "/daftar");

      const posisiWadah = await tautanSticky.evaluate((elemen) => {
        const induk = elemen.parentElement;
        return induk ? getComputedStyle(induk).position : null;
      });
      expect(posisiWadah).toBe("fixed");

      const kotakSticky = await tautanSticky.boundingBox();
      expect(kotakSticky).not.toBeNull();
      if (kotakSticky) {
        expect(kotakSticky.height).toBeGreaterThanOrEqual(44);
        expect(kotakSticky.y + kotakSticky.height).toBeLessThanOrEqual(vp.height + 1);
      }

      await verifikasiTanpaOverflowHorizontal(page);
    }

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(wadahSticky).toBeHidden();

    const gayaWadahDesktop = await wadahSticky.evaluate((elemen) => {
      const gaya = getComputedStyle(elemen);
      return {
        position: gaya.position,
        display: gaya.display,
      };
    });
    expect(gayaWadahDesktop.position).toBe("fixed");
    expect(gayaWadahDesktop.display).toBe("none");
    await expect(page.locator('div > a[href="/daftar"]:visible')).toHaveCount(0);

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

  test("harus mematikan animasi dan menggunakan scroll behavior auto ketika prefers-reduced-motion reduce aktif (F32-C1)", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-1280",
      "Pengujian prefers-reduced-motion dijalankan tunggal pada project desktop-1280"
    );

    const ambilError = pantauErrorHalaman(page);

    await page.addInitScript(() => {
      const jendela = window as unknown as {
        __opsiScrollRail?: Array<{ behavior?: ScrollBehavior; left?: number }>;
      };
      jendela.__opsiScrollRail = [];
      const asliScrollBy = Element.prototype.scrollBy;
      Element.prototype.scrollBy = function (
        this: Element,
        ...args: [ScrollToOptions?] | [number, number]
      ) {
        const opsi = args[0];
        if (typeof opsi === "object" && opsi !== null) {
          jendela.__opsiScrollRail?.push({
            behavior: opsi.behavior,
            left: opsi.left,
          });
        }
        return Reflect.apply(asliScrollBy, this, args);
      } as typeof Element.prototype.scrollBy;
    });

    await page.emulateMedia({ reducedMotion: "reduce" });
    await bukaDanTungguSiap(page, "/");

    const scrollBehaviorDokumen = await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior
    );
    expect(scrollBehaviorDokumen).toBe("auto");

    const tombolCek = page.getByRole("button", { name: "Cek Jangkauan Lokasi" });
    await expect(tombolCek).toBeVisible();
    const gayaTombolCek = await tombolCek.evaluate((elemen) => {
      const gaya = getComputedStyle(elemen);
      return {
        animationName: gaya.animationName,
        transitionDuration: gaya.transitionDuration,
      };
    });
    expect(gayaTombolCek.animationName).toBe("none");
    expect(gayaTombolCek.transitionDuration).toBe("0s");

    const opsiTerakhirReduce = await geserRailDanAmbilBehavior(page);
    expect(opsiTerakhirReduce).toBe("auto");

    await page.emulateMedia({ reducedMotion: "no-preference" });
    await bukaDanTungguSiap(page, "/");

    const opsiTerakhirSmooth = await geserRailDanAmbilBehavior(page);
    expect(opsiTerakhirSmooth).toBe("smooth");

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
