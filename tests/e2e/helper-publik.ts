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

  for (let indeks = 0; indeks < (await daftarGambar.count()); indeks += 1) {
    const gambar = daftarGambar.nth(indeks);
    const statusAwal = await gambar
      .evaluate((elemen: HTMLImageElement) => ({
        tersembunyi:
          elemen.closest('[aria-hidden="true"]') !== null || elemen.getClientRects().length === 0,
        alt: elemen.alt,
      }))
      .catch(() => null);
    if (!statusAwal || statusAwal.tersembunyi) {
      continue;
    }

    let srcTerakhir = "";
    await expect
      .poll(
        async () => {
          const status = await gambar
            .evaluate((elemen: HTMLImageElement) => {
              elemen.scrollIntoView({ block: "center" });
              return {
                src: elemen.currentSrc || elemen.getAttribute("src") || "",
                termuat: elemen.complete && elemen.naturalWidth > 0,
                tersembunyi: elemen.closest('[aria-hidden="true"]') !== null,
              };
            })
            .catch(() => null);
          if (!status) {
            return true;
          }
          srcTerakhir = status.src || srcTerakhir;
          return status.tersembunyi || (status.src.length > 0 && status.termuat);
        },
        {
          timeout: 30000,
          intervals: [250, 500, 1000],
          message: `Gambar tidak termuat: alt="${statusAwal.alt}" src="${srcTerakhir}"`,
        }
      )
      .toBe(true);

    const hasil = await gambar
      .evaluate((elemen: HTMLImageElement) => ({
        src: elemen.currentSrc || elemen.getAttribute("src") || "",
        complete: elemen.complete,
        naturalWidth: elemen.naturalWidth,
        tersembunyi: elemen.closest('[aria-hidden="true"]') !== null,
      }))
      .catch(() => null);
    if (!hasil || hasil.tersembunyi) {
      continue;
    }
    expect(hasil.src, `Gambar tanpa src: alt="${statusAwal.alt}"`).not.toBe("");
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
