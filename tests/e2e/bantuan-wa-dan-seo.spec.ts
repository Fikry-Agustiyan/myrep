import { expect, test } from "./fixture";
import {
  RUTE_PUBLIK_NYATA,
  bacaTeksWhatsApp,
  pantauErrorHalaman,
  pusatkanDanKlik,
  verifikasiSemuaGambarTampil,
  verifikasiSemuaTautanInternalNyata,
} from "./helper-publik";

function nomorDariTautanWa(href: string | null): string {
  expect(href).toBeTruthy();
  return new URL(href as string).pathname;
}

test.describe("Berlangganan dan Bantuan WhatsApp Langsung serta SEO/Header", () => {
  test("harus membuka WhatsApp Sales langsung dari kartu paket tanpa formulir publik ketika paket dipilih di katalog", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);

    await page.goto("/paket");
    const grupKategori = page.getByRole("group", { name: "Filter kategori paket" });
    await pusatkanDanKlik(grupKategori.getByRole("button", { name: /Internet Only/ }));

    const kartuVelo = page
      .locator('section[aria-labelledby="judul-daftar-katalog"] article')
      .filter({ has: page.locator("h3", { hasText: /^Velo\s/ }) });
    const tautanWa = kartuVelo.getByRole("link", { name: "Langganan via WhatsApp paket Velo" });
    await expect(tautanWa).toHaveAttribute("target", "_blank");
    await expect(tautanWa).toHaveAttribute("rel", "noopener noreferrer");

    const teksWa = bacaTeksWhatsApp(await tautanWa.getAttribute("href"));
    expect(teksWa).toContain("Velo · Internet Only");
    expect(teksWa).toContain("150 Mbps");
    expect(teksWa).toContain("Rp277.500/bulan total termasuk PPN 11%");

    await expect(page.locator("#konten-utama form")).toHaveCount(0);
    await expect(
      page.locator(
        '#konten-utama input[name*="nik" i], #konten-utama input[name*="ktp" i], #konten-utama input[type="email"], #konten-utama input[type="tel"]'
      )
    ).toHaveCount(0);
    await verifikasiSemuaTautanInternalNyata(page);
    await verifikasiSemuaGambarTampil(page);

    expect(ambilError()).toEqual([]);
  });

  test("harus menampilkan profil tentang kami dan dua pilihan WhatsApp bernomor sama dengan pesan berbeda ketika halaman bantuan dibuka", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);

    await page.goto("/tentang-kami");
    const kontenTentang = page.locator("#konten-utama");
    await expect(kontenTentang).toContainText("PT Eka Mas Republik");
    await expect(kontenTentang).toContainText("2015");
    await expect(kontenTentang).toContainText("2.000.000+ pelanggan");
    await verifikasiSemuaTautanInternalNyata(page);

    await page.goto("/bantuan");
    const kontenBantuan = page.locator("#konten-utama");
    await expect(kontenBantuan).toContainText("1500-818");
    await expect(page.locator("#konten-utama form")).toHaveCount(0);

    const tautanGangguan = page.getByRole("link", {
      name: "Hubungi Bantuan Gangguan / Tagihan",
    });
    const tautanBerlangganan = page.getByRole("link", {
      name: "Hubungi Sales untuk Berlangganan",
    });
    for (const tautan of [tautanGangguan, tautanBerlangganan]) {
      await expect(tautan).toHaveAttribute("target", "_blank");
      await expect(tautan).toHaveAttribute("rel", "noopener noreferrer");
    }

    const hrefGangguan = await tautanGangguan.getAttribute("href");
    const hrefBerlangganan = await tautanBerlangganan.getAttribute("href");
    expect(nomorDariTautanWa(hrefGangguan)).toBe(nomorDariTautanWa(hrefBerlangganan));
    expect(bacaTeksWhatsApp(hrefGangguan)).toMatch(/gangguan\/tagihan/i);
    expect(bacaTeksWhatsApp(hrefBerlangganan)).toMatch(/berlangganan paket/i);

    const tautanTopik = page.getByRole("link", { name: "Instalasi", exact: true });
    expect(nomorDariTautanWa(await tautanTopik.getAttribute("href"))).toBe(
      nomorDariTautanWa(hrefGangguan)
    );
    expect(bacaTeksWhatsApp(await tautanTopik.getAttribute("href"))).toContain("Instalasi");

    await expect(page.getByRole("link", { name: "Lihat Paket Dulu" })).toHaveAttribute(
      "href",
      "/paket"
    );
    await expect(page.getByRole("link", { name: "Hubungi 1500-818" })).toHaveAttribute(
      "href",
      "tel:1500818"
    );
    await verifikasiSemuaTautanInternalNyata(page);

    expect(ambilError()).toEqual([]);
  });

  test("harus menyajikan robots.txt dan sitemap.xml sesuai SITE_ENV beserta JSON-LD FAQPage dan header keamanan ketika rute SEO diminta", async ({
    page,
    request,
  }) => {
    const resmi = process.env.SITE_ENV === "official-prod";

    const responRobots = await request.get("/robots.txt");
    expect(responRobots.status()).toBe(200);
    const teksRobots = await responRobots.text();
    expect(teksRobots).toMatch(/User-Agent:\s*\*/i);
    expect(teksRobots).toMatch(/Allow:\s*\//i);
    expect(teksRobots).toMatch(/Disallow:\s*\/admin/i);
    expect(teksRobots).toMatch(/Disallow:\s*\/api/i);
    if (resmi) {
      expect(teksRobots).toMatch(/Sitemap:\s*https?:\/\/.+\/sitemap\.xml/i);
    } else {
      expect(teksRobots).not.toMatch(/Sitemap:/i);
    }

    const responSitemap = await request.get("/sitemap.xml");
    expect(responSitemap.status()).toBe(200);
    const xmlSitemap = await responSitemap.text();
    const daftarLoc = Array.from(xmlSitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (hasil) => hasil[1]);

    if (!resmi) {
      expect(daftarLoc).toEqual([]);
    } else {
      expect(daftarLoc.length).toBeGreaterThan(RUTE_PUBLIK_NYATA.length);
      const originSitus = new URL(
        process.env.NEXT_PUBLIC_SITE_URL || "https://www.myrepublic.co.id"
      ).origin;
      const ruteNyata = new Set<string>(RUTE_PUBLIK_NYATA);
      for (const urlLoc of daftarLoc) {
        const url = new URL(urlLoc);
        expect(url.origin).toBe(originSitus);
        expect(
          ruteNyata.has(url.pathname) || /^\/(paket|promo)\/[^/]+$/.test(url.pathname),
          `URL sitemap bukan rute nyata: ${url.pathname}`
        ).toBe(true);
      }
      for (const rute of RUTE_PUBLIK_NYATA) {
        expect(daftarLoc).toContain(rute === "/" ? originSitus : `${originSitus}${rute}`);
      }
      expect(daftarLoc.some((urlLoc) => new URL(urlLoc).pathname.startsWith("/paket/"))).toBe(true);
      expect(daftarLoc.some((urlLoc) => new URL(urlLoc).pathname.startsWith("/promo/"))).toBe(true);
    }

    const ambilError = pantauErrorHalaman(page);
    await page.goto("/faq");
    const skripJsonLdFaq = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    const jsonLdFaq = skripJsonLdFaq
      .map((isi) => JSON.parse(isi) as Record<string, unknown>)
      .find((obj) => obj["@type"] === "FAQPage");
    expect(jsonLdFaq).toBeDefined();
    expect(Array.isArray(jsonLdFaq?.mainEntity)).toBe(true);
    expect((jsonLdFaq?.mainEntity as unknown[]).length).toBeGreaterThanOrEqual(6);

    const responBeranda = await request.get("/");
    expect(responBeranda.status()).toBe(200);
    const headerBeranda = responBeranda.headers();
    expect(headerBeranda["x-frame-options"]).toBe("DENY");
    expect(headerBeranda["x-content-type-options"]).toBe("nosniff");
    expect(headerBeranda["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headerBeranda["permissions-policy"]).toBe("camera=(), microphone=(), geolocation=()");
    if (resmi) {
      expect(headerBeranda["x-robots-tag"]).toBeUndefined();
    } else {
      expect(headerBeranda["x-robots-tag"]).toBe("noindex, nofollow");
    }

    const responAdminLogin = await request.get("/admin/login");
    expect(responAdminLogin.status()).toBe(200);
    expect(responAdminLogin.headers()["x-robots-tag"]).toBe("noindex, nofollow");

    expect(ambilError()).toEqual([]);
  });
});
