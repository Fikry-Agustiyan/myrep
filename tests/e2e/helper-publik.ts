import { expect, type Locator, type Page } from "@playwright/test";

export function pantauErrorHalaman(page: Page): () => string[] {
  const daftarError: string[] = [];

  page.on("console", (pesan) => {
    if (pesan.type() === "error") {
      const lokasi = pesan.location().url;
      daftarError.push(
        lokasi ? `console.error: ${pesan.text()} (${lokasi})` : `console.error: ${pesan.text()}`
      );
    }
  });

  page.on("pageerror", (error) => {
    daftarError.push(`pageerror: ${error.message}`);
  });

  return () => [...daftarError];
}

export async function pusatkanDanKlik(locator: Locator): Promise<void> {
  await locator.evaluate((elemen) => {
    elemen.scrollIntoView({ block: "center" });
  });
  await locator.click();
}

export async function verifikasiTanpaOverflowHorizontal(page: Page): Promise<void> {
  const ukuran = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    ukuran.scrollWidth,
    `Overflow horizontal terdeteksi: scrollWidth (${ukuran.scrollWidth}) > innerWidth (${ukuran.innerWidth})`
  ).toBeLessThanOrEqual(ukuran.innerWidth);
}

export async function verifikasiTumpukanSatuKolom(locator: Locator): Promise<void> {
  const jumlah = await locator.count();
  expect(jumlah).toBeGreaterThan(0);

  let xReferensi: number | null = null;
  let ySebelumnya = -Infinity;

  for (let indeks = 0; indeks < jumlah; indeks += 1) {
    const kotak = await locator.nth(indeks).boundingBox();
    expect(kotak, `Kotak item indeks ${indeks} tidak ditemukan`).not.toBeNull();
    if (!kotak) {
      continue;
    }

    if (xReferensi === null) {
      xReferensi = kotak.x;
    } else {
      expect(Math.abs(kotak.x - xReferensi)).toBeLessThanOrEqual(2);
    }

    expect(kotak.y).toBeGreaterThan(ySebelumnya);
    ySebelumnya = kotak.y;
  }
}

export function bacaTeksWhatsApp(href: string | null): string {
  expect(href).toBeTruthy();
  expect(href).toMatch(/^https:\/\/wa\.me\/628[1-9][0-9]{7,11}\?text=/);
  const url = new URL(href as string);
  const teks = url.searchParams.get("text");
  expect(teks).toBeTruthy();
  return teks as string;
}

export async function verifikasiDaftarKartuPaket(
  wadah: Locator,
  daftarPaket: ReadonlyArray<readonly [string, string, string]>
): Promise<void> {
  const kartuSemua = wadah.locator("article");
  for (const [nama, kecepatan, harga] of daftarPaket) {
    const polaNama = new RegExp(`^${nama.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\s|$)`);
    const kartu = kartuSemua.filter({
      has: wadah.page().locator("h3", { hasText: polaNama }),
    });
    await expect(kartu).toContainText(kecepatan);
    await expect(kartu).toContainText(harga);
  }
}

export async function verifikasiSemuaGambarTampil(page: Page): Promise<void> {
  const daftarGambar = page.locator("img");
  const jumlah = await daftarGambar.count();

  for (let indeks = 0; indeks < jumlah; indeks += 1) {
    const gambar = daftarGambar.nth(indeks);
    if (!(await gambar.isVisible())) {
      continue;
    }
    const slideTersembunyi = await gambar.evaluate(
      (elemen: HTMLImageElement) => elemen.closest('[aria-hidden="true"]') !== null
    );
    if (slideTersembunyi) {
      continue;
    }

    try {
      await gambar.scrollIntoViewIfNeeded();
    } catch {
      continue;
    }
    await expect.poll(async () => gambar.getAttribute("src"), { timeout: 10000 }).not.toBeNull();
    const srcAwal = await gambar.getAttribute("src");
    await expect
      .poll(
        async () =>
          gambar.evaluate(
            (elemen: HTMLImageElement) =>
              (elemen.complete && elemen.naturalWidth > 0) ||
              elemen.closest('[aria-hidden="true"]') !== null
          ),
        { timeout: 20000, message: `Gambar tidak termuat: ${srcAwal}` }
      )
      .toBe(true);
    const hasil = await gambar.evaluate(async (elemen: HTMLImageElement) => {
      if (!elemen.complete || elemen.naturalWidth === 0) {
        await new Promise<void>((resolve) => {
          let timer = 0;
          const selesai = () => {
            window.clearTimeout(timer);
            elemen.removeEventListener("load", selesai);
            elemen.removeEventListener("error", selesai);
            resolve();
          };
          timer = window.setTimeout(selesai, 10000);
          elemen.addEventListener("load", selesai, { once: true });
          elemen.addEventListener("error", selesai, { once: true });
          if (
            (elemen.complete && elemen.naturalWidth > 0) ||
            elemen.closest('[aria-hidden="true"]') !== null
          ) {
            selesai();
          }
        });
      }

      await elemen.decode().catch(() => undefined);

      return {
        src: elemen.currentSrc || elemen.getAttribute("src") || "",
        complete: elemen.complete,
        naturalWidth: elemen.naturalWidth,
      };
    });

    expect(hasil.complete, `Gambar belum selesai dimuat: ${hasil.src}`).toBe(true);
    expect(hasil.naturalWidth, `Gambar rusak (naturalWidth 0): ${hasil.src}`).toBeGreaterThan(0);
  }
}

export const RUTE_PUBLIK_NYATA = [
  "/",
  "/addon",
  "/air",
  "/bantuan",
  "/bisnis",
  "/channel-ott",
  "/faq",
  "/kebijakan-privasi",
  "/mygamer",
  "/paket",
  "/promo",
  "/tentang-kami",
] as const;

export async function verifikasiSemuaTautanInternalNyata(page: Page): Promise<void> {
  const daftarPathname = await page
    .locator('a[href^="/"]')
    .evaluateAll((daftar) =>
      daftar.map((tautan) => new URL((tautan as HTMLAnchorElement).href).pathname)
    );
  const ruteNyata = new Set<string>(RUTE_PUBLIK_NYATA);
  for (const pathname of daftarPathname) {
    const detailNyata = /^\/(paket|promo)\/[^/]+$/.test(pathname);
    expect(ruteNyata.has(pathname) || detailNyata, `Tautan internal tidak nyata: ${pathname}`).toBe(
      true
    );
  }
}
