import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./fixture";
import type { Locator, Page } from "@playwright/test";
import { RUTE_PUBLIK_NYATA, pantauErrorHalaman } from "./helper-publik";

async function ambilCarousel(page: Page): Promise<Locator> {
  const carousel = page.getByRole("region", { name: "Banner pilihan MyRepublic" });
  await expect(carousel).toBeVisible();
  await carousel.scrollIntoViewIfNeeded();
  return carousel;
}

async function verifikasiIndeksAktif(carousel: Locator, indeks: number): Promise<void> {
  const indikator = carousel.getByRole("group", { name: "Pilih banner" }).getByRole("button");
  await expect(indikator.nth(indeks)).toHaveAttribute("aria-current", "true");
  const trek = carousel.locator('[class*="trek-banner"]');
  await expect
    .poll(async () =>
      trek.evaluate((elemen) => elemen.scrollLeft / Math.max(elemen.clientWidth, 1))
    )
    .toBeCloseTo(indeks, 1);
}

test.describe("Carousel banner beranda", () => {
  test("harus menavigasi dengan tombol, indikator, keyboard, dan wrap ketika banner dikendalikan manual", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const carousel = await ambilCarousel(page);
    const indikator = carousel.getByRole("group", { name: "Pilih banner" }).getByRole("button");
    await expect.poll(async () => indikator.count(), { timeout: 10000 }).toBeGreaterThanOrEqual(3);
    const jumlahBanner = await indikator.count();

    await carousel.getByRole("button", { name: "Jeda banner otomatis" }).click();
    await verifikasiIndeksAktif(carousel, 0);

    await carousel.getByRole("button", { name: "Banner berikutnya" }).click();
    await verifikasiIndeksAktif(carousel, 1);

    await carousel.getByRole("button", { name: "Banner sebelumnya" }).click();
    await verifikasiIndeksAktif(carousel, 0);

    await indikator.nth(2).click();
    await verifikasiIndeksAktif(carousel, 2);

    await indikator.nth(2).focus();
    await page.keyboard.press("ArrowRight");
    await verifikasiIndeksAktif(carousel, 3 % jumlahBanner);
    await page.keyboard.press("ArrowLeft");
    await verifikasiIndeksAktif(carousel, 2);
    await page.keyboard.press("End");
    await verifikasiIndeksAktif(carousel, jumlahBanner - 1);

    await carousel.getByRole("button", { name: "Banner berikutnya" }).click();
    await verifikasiIndeksAktif(carousel, 0);
    await carousel.getByRole("button", { name: "Banner sebelumnya" }).click();
    await verifikasiIndeksAktif(carousel, jumlahBanner - 1);

    expect(ambilError()).toEqual([]);
  });

  test("harus menyinkronkan indeks setelah drag sentuh nyata pada viewport 390px", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const carousel = await ambilCarousel(page);
    await verifikasiIndeksAktif(carousel, 0);
    await page.waitForTimeout(3000);
    await verifikasiIndeksAktif(carousel, 0);

    const trek = carousel.locator('[class*="trek-banner"]');
    const sesiCdp = await page.context().newCDPSession(page);
    const geserSentuh = async (xAwal: number, xAkhir: number) => {
      await trek.scrollIntoViewIfNeeded();
      const kotak = await trek.boundingBox();
      expect(kotak).not.toBeNull();
      if (!kotak) {
        return;
      }
      const y = kotak.y + kotak.height / 2;
      await sesiCdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x: xAwal, y, id: 1 }],
      });
      for (let langkah = 1; langkah <= 16; langkah += 1) {
        await sesiCdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x: xAwal + ((xAkhir - xAwal) * langkah) / 16, y, id: 1 }],
        });
        await page.waitForTimeout(50);
      }
      await page.waitForTimeout(150);
      await sesiCdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };

    const ambilIndeksSinkron = async () => {
      const indikator = carousel.getByRole("group", { name: "Pilih banner" }).getByRole("button");
      const indeksAktif = await indikator.evaluateAll((daftar) =>
        daftar.findIndex((tombol) => tombol.getAttribute("aria-current") === "true")
      );
      const rasioGeser = await trek.evaluate(
        (elemen) => elemen.scrollLeft / Math.max(elemen.clientWidth, 1)
      );
      return { indeksAktif, rasioGeser };
    };

    await geserSentuh(330, 60);
    await expect
      .poll(
        async () => {
          const hasil = await ambilIndeksSinkron();
          return hasil.indeksAktif > 0 && Math.abs(hasil.rasioGeser - hasil.indeksAktif) < 0.05;
        },
        { timeout: 15000 }
      )
      .toBe(true);
    const indeksSetelahGeserKiri = (await ambilIndeksSinkron()).indeksAktif;

    await geserSentuh(60, 330);
    await expect
      .poll(
        async () => {
          const hasil = await ambilIndeksSinkron();
          return (
            hasil.indeksAktif < indeksSetelahGeserKiri &&
            Math.abs(hasil.rasioGeser - hasil.indeksAktif) < 0.05
          );
        },
        { timeout: 15000 }
      )
      .toBe(true);

    expect(ambilError()).toEqual([]);
  });

  test("harus tetap menerima kontrol setelah klik kanan, pointer tanpa pointerup, dan klik cepat setelah sentuh atau wheel", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const carousel = await ambilCarousel(page);
    const trek = carousel.locator('[class*="trek-banner"]');
    const indikator = carousel.getByRole("group", { name: "Pilih banner" }).getByRole("button");
    const kotak = await trek.boundingBox();
    expect(kotak).not.toBeNull();
    if (!kotak) {
      return;
    }

    await page.mouse.click(kotak.x + kotak.width / 2, kotak.y + kotak.height / 2, {
      button: "right",
    });
    await page.keyboard.press("Escape");
    await carousel.getByRole("button", { name: "Banner berikutnya" }).click();
    await verifikasiIndeksAktif(carousel, 1);

    await trek.evaluate((elemen) => {
      elemen.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          button: 0,
          isPrimary: true,
          pointerId: 41,
          pointerType: "mouse",
        })
      );
    });
    await carousel.getByRole("button", { name: "Banner berikutnya" }).click();
    await verifikasiIndeksAktif(carousel, 2);

    const sesiCdp = await page.context().newCDPSession(page);
    const y = kotak.y + kotak.height / 2;
    await sesiCdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 330, y, id: 1 }],
    });
    for (let langkah = 1; langkah <= 6; langkah += 1) {
      await sesiCdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: 330 - langkah * 35, y, id: 1 }],
      });
      await page.waitForTimeout(20);
    }
    await sesiCdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await carousel
      .getByRole("button", { name: "Banner berikutnya" })
      .evaluate((elemen: HTMLButtonElement) => elemen.click());
    let keadaanTerakhir = { indeksAktif: -1, rasioGeser: -1 };
    await expect
      .poll(
        async () => {
          const indeksAktif = await indikator.evaluateAll((daftar) =>
            daftar.findIndex((tombol) => tombol.getAttribute("aria-current") === "true")
          );
          const rasioGeser = await trek.evaluate(
            (elemen) => elemen.scrollLeft / Math.max(elemen.clientWidth, 1)
          );
          keadaanTerakhir = { indeksAktif, rasioGeser };
          return indeksAktif > 2 && Math.abs(rasioGeser - indeksAktif) < 0.05;
        },
        { timeout: 10000 }
      )
      .toBe(true)
      .catch((error: unknown) => {
        throw new Error(
          `Carousel tidak sinkron setelah sentuh: ${JSON.stringify(keadaanTerakhir)}`,
          { cause: error }
        );
      });
    await page.waitForTimeout(400);
    const indeksSetelahSentuh = await indikator.evaluateAll((daftar) =>
      daftar.findIndex((tombol) => tombol.getAttribute("aria-current") === "true")
    );
    expect(indeksSetelahSentuh).toBeGreaterThan(2);
    await verifikasiIndeksAktif(carousel, indeksSetelahSentuh);

    await trek.evaluate((elemen) => {
      elemen.dispatchEvent(new WheelEvent("wheel", { bubbles: true, deltaX: 120, deltaY: 4 }));
    });
    await indikator.nth(0).evaluate((elemen: HTMLButtonElement) => elemen.click());
    await verifikasiIndeksAktif(carousel, 0);

    expect(ambilError()).toEqual([]);
  });

  test("harus mengabaikan wheel vertikal dan memindahkan fokus keyboard ke slide aktif", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const carousel = await ambilCarousel(page);
    const trek = carousel.locator('[class*="trek-banner"]');
    const kotak = await trek.boundingBox();
    expect(kotak).not.toBeNull();
    if (!kotak) {
      return;
    }

    await page.mouse.move(kotak.x + kotak.width / 2, kotak.y + kotak.height / 2);
    const posisiHalamanAwal = await page.evaluate(() => window.scrollY);
    await page.mouse.wheel(0, 700);
    await expect
      .poll(async () => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(posisiHalamanAwal);
    await verifikasiIndeksAktif(carousel, 0);

    await carousel.scrollIntoViewIfNeeded();
    const tautanAktifAwal = carousel.locator('article[aria-hidden="false"] a');
    await tautanAktifAwal.focus();
    await page.keyboard.press("ArrowRight");
    await verifikasiIndeksAktif(carousel, 1);

    const fokus = await page.evaluate(() => {
      const elemen = document.activeElement;
      return {
        href: elemen instanceof HTMLAnchorElement ? elemen.href : null,
        ariaHidden: elemen?.closest("article")?.getAttribute("aria-hidden") ?? null,
      };
    });
    const hrefAktif = await carousel
      .locator('article[aria-hidden="false"] a')
      .evaluate((elemen: HTMLAnchorElement) => elemen.href);
    expect(fokus).toEqual({ href: hrefAktif, ariaHidden: "false" });

    await page.evaluate(() => {
      const elemen = document.activeElement;
      if (elemen instanceof HTMLAnchorElement) {
        elemen.addEventListener(
          "click",
          (event) => {
            event.preventDefault();
            elemen.dataset.enterAktif = "true";
          },
          { once: true }
        );
      }
    });
    await page.keyboard.press("Enter");
    await expect(carousel.locator('article[aria-hidden="false"] a')).toHaveAttribute(
      "data-enter-aktif",
      "true"
    );

    const hasilAxe = await new AxeBuilder({ page })
      .include('[class*="section-banner"]')
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(
      hasilAxe.violations.filter((pelanggaran) => pelanggaran.id === "aria-hidden-focus")
    ).toEqual([]);
    expect(hasilAxe.violations).toEqual([]);
    expect(ambilError()).toEqual([]);
  });

  test("harus memenuhi kontras kontrol carousel pada viewport 390px dan 1440px", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const carousel = await ambilCarousel(page);

    for (const lebar of [390, 1440]) {
      await page.setViewportSize({ width: lebar, height: 900 });
      await carousel.scrollIntoViewIfNeeded();

      for (const nama of ["Banner sebelumnya", "Banner berikutnya"]) {
        const tombol = carousel.getByRole("button", { name: nama });
        await expect(tombol).toBeVisible();
        const kotak = await tombol.boundingBox();
        expect(kotak).not.toBeNull();
        if (kotak) {
          expect(kotak.width).toBeGreaterThanOrEqual(44);
          expect(kotak.height).toBeGreaterThanOrEqual(44);
        }
        const gaya = await tombol.evaluate((elemen) => {
          const terhitung = getComputedStyle(elemen);
          return {
            warna: terhitung.color,
            latar: terhitung.backgroundColor,
            batas: terhitung.borderTopColor,
          };
        });
        expect(gaya).toEqual({
          warna: "rgb(102, 45, 145)",
          latar: "rgb(255, 255, 255)",
          batas: "rgb(224, 224, 224)",
        });
      }

      const indikator = carousel.getByRole("group", { name: "Pilih banner" }).getByRole("button");
      await expect(indikator.first()).toHaveAttribute("aria-current", "true");
      const kotakIndikator = await indikator.first().boundingBox();
      expect(kotakIndikator).not.toBeNull();
      if (kotakIndikator) {
        expect(kotakIndikator.width).toBeGreaterThanOrEqual(44);
        expect(kotakIndikator.height).toBeGreaterThanOrEqual(44);
      }

      const hasilAxe = await new AxeBuilder({ page })
        .include('[class*="section-banner"]')
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      expect(hasilAxe.violations).toEqual([]);
    }
  });

  test("harus memutar otomatis ketika gerak normal dan tidak ada interaksi", async ({ page }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const carousel = page.getByRole("region", { name: "Banner pilihan MyRepublic" });
    await expect(carousel).toBeVisible();
    await page.mouse.move(0, 0);

    const indikator = carousel.getByRole("group", { name: "Pilih banner" }).getByRole("button");
    await expect(indikator.nth(0)).toHaveAttribute("aria-current", "true");
    await expect(indikator.nth(1)).toHaveAttribute("aria-current", "true", { timeout: 9000 });
    await verifikasiIndeksAktif(carousel, 1);

    expect(ambilError()).toEqual([]);
  });

  test("harus benar-benar menampilkan gambar banner resmi tanpa fallback poster ketika byte gambar valid dilayani", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const respons = await page.goto("/");
    const headerCsp =
      respons?.headers()["content-security-policy-report-only"] ??
      respons?.headers()["content-security-policy"] ??
      "";
    expect(headerCsp).toContain("img-src");
    expect(headerCsp).toMatch(/img-src[^;]*(https:|sapi\.myrepublic\.net\.id)/);

    const carousel = await ambilCarousel(page);
    const indikator = carousel.getByRole("group", { name: "Pilih banner" }).getByRole("button");
    await expect.poll(async () => indikator.count(), { timeout: 10000 }).toBeGreaterThanOrEqual(3);
    const jumlahBanner = await indikator.count();
    const gambarBanner = carousel.locator("article img");
    await expect(gambarBanner).toHaveCount(Math.min(3, jumlahBanner), { timeout: 10000 });

    for (let indeks = 0; indeks < jumlahBanner; indeks += 1) {
      await indikator.nth(indeks).evaluate((elemen: HTMLButtonElement) => elemen.click());
      await expect(indikator.nth(indeks)).toHaveAttribute("aria-current", "true");
      const gambarAktif = carousel.locator('article[aria-hidden="false"] img');
      await expect
        .poll(async () =>
          gambarAktif.evaluate((elemen) => {
            const gambar = elemen as HTMLImageElement;
            return gambar.complete && gambar.naturalWidth > 0;
          })
        )
        .toBe(true);
      expect(decodeURIComponent((await gambarAktif.getAttribute("src")) ?? "")).toMatch(
        /sapi\.myrepublic\.net\.id|\/images\/banner\//
      );
    }

    await expect
      .poll(async () =>
        gambarBanner.evaluateAll((daftar) =>
          daftar.map((gambar) => {
            const elemen = gambar as HTMLImageElement;
            return {
              src: elemen.src,
              alt: elemen.alt,
              selesai: elemen.complete,
              lebarAlami: elemen.naturalWidth,
            };
          })
        )
      )
      .toEqual(
        expect.arrayContaining([
          expect.objectContaining({ selesai: true, lebarAlami: expect.any(Number) }),
        ])
      );
    const keadaanGambar = await gambarBanner.evaluateAll((daftar) =>
      daftar.map((gambar) => {
        const elemen = gambar as HTMLImageElement;
        return {
          src: elemen.src,
          alt: elemen.alt,
          selesai: elemen.complete,
          lebarAlami: elemen.naturalWidth,
        };
      })
    );
    for (const gambar of keadaanGambar) {
      expect(decodeURIComponent(gambar.src)).toMatch(
        /https:\/\/sapi\.myrepublic\.net\.id\/|\/images\/banner\//
      );
      expect(gambar.selesai).toBe(true);
      expect(gambar.lebarAlami).toBeGreaterThan(0);
      expect(gambar.alt.length).toBeGreaterThan(0);
    }
    await expect(carousel.locator('[class*="poster"]')).toHaveCount(0);

    const tautanAktif = carousel.locator('article[aria-hidden="false"] a');
    const altAktif = await tautanAktif.locator("img").getAttribute("alt");
    expect(altAktif).toBeTruthy();
    await expect(tautanAktif).toHaveAccessibleName(
      new RegExp((altAktif as string).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    );
    expect(ambilError()).toEqual([]);
  });

  test("harus mengembalikan HTTP 200 untuk semua rute publik nyata dan tujuan banner seed", async ({
    request,
  }) => {
    const seed = JSON.parse(
      readFileSync(resolve(process.cwd(), "data/seed-data.json"), "utf8")
    ) as { banner_beranda: Array<{ tautan_tujuan: string }> };
    const ruteInternalSeed = seed.banner_beranda
      .map((banner) => banner.tautan_tujuan)
      .filter((tujuan) => tujuan.startsWith("/"));

    const ruteNyata = new Set<string>(RUTE_PUBLIK_NYATA);
    for (const rute of ruteInternalSeed) {
      expect(
        ruteNyata.has(rute) || /^\/(paket|promo)\/[^/]+$/.test(rute),
        `Tujuan banner seed bukan rute nyata: ${rute}`
      ).toBe(true);
    }

    for (const rute of new Set([...RUTE_PUBLIK_NYATA, ...ruteInternalSeed])) {
      const respons = await request.get(rute);
      expect(respons.status(), rute).toBe(200);
    }
  });

  test("harus melayani gambar optimizer banner dan promo tanpa fallback", async ({
    page,
    request,
  }) => {
    await page.goto("/");
    const carousel = await ambilCarousel(page);
    const gambarBanner = carousel.locator("img").first();
    await expect
      .poll(async () => gambarBanner.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    const srcBanner = await gambarBanner.getAttribute("src");
    expect(decodeURIComponent(srcBanner as string)).toContain("/images/banner/");
    expect((await request.get(srcBanner as string)).status()).toBe(200);
    await page.goto("/promo");
    const gambarPromo = page.locator("img[src*='q=60']").first();
    await gambarPromo.scrollIntoViewIfNeeded();
    await expect
      .poll(async () => gambarPromo.evaluate((img: HTMLImageElement) => img.naturalWidth), {
        timeout: 20000,
      })
      .toBeGreaterThan(0);
    const srcPromo = await gambarPromo.getAttribute("src");
    expect((await request.get(srcPromo as string)).status()).toBe(200);
  });
});
