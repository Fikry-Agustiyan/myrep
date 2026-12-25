import { expect, test } from "./fixture";
import type { Locator } from "@playwright/test";
import {
  bacaTeksWhatsApp,
  pantauErrorHalaman,
  pusatkanDanKlik,
  verifikasiDaftarKartuPaket,
  verifikasiSemuaGambarTampil,
  verifikasiTanpaOverflowHorizontal,
  verifikasiTumpukanSatuKolom,
} from "./helper-publik";

const DAFTAR_OTT_BERANDA = [
  "Vidio",
  "Vidio Lite",
  "Vidio Platinum",
  "Vision+",
  "WeTV",
  "Bilibili",
  "Genflix",
  "MyPlay",
  "MetaX",
  "Viu",
] as const;

const TAUTAN_NAV_UTAMA: ReadonlyArray<{ label: string; href: string }> = [
  { label: "Residensial", href: "/paket?segmen=residensial" },
  { label: "Apartemen", href: "/paket?segmen=apartemen" },
  { label: "Bisnis", href: "/bisnis" },
  { label: "Promo", href: "/promo" },
  { label: "Berita", href: "/berita" },
  { label: "Tentang Kami", href: "/tentang-kami" },
  { label: "Cek Lokasi", href: "/cek-lokasi" },
  { label: "Langganan Sekarang", href: "/daftar" },
];

const TAUTAN_DROPDOWN_PAKET: ReadonlyArray<{ label: string; href: string }> = [
  { label: "Internet Fiber", href: "/paket" },
  { label: "Combo TV", href: "/paket?kategori=internet_tv" },
  { label: "Internet + Streaming", href: "/paket?kategori=internet_streaming" },
  { label: "MyGamer", href: "/mygamer" },
  { label: "MyRepublic Air", href: "/air" },
  { label: "Add On", href: "/addon" },
];

async function verifikasiDaftarTautan(
  wadah: Locator,
  daftar: ReadonlyArray<{ label: string; href: string }>
): Promise<void> {
  for (const item of daftar) {
    const tautan = wadah.getByRole("link", {
      name: item.label,
      exact: true,
    });
    await expect(tautan).toBeVisible();
    await expect(tautan).toHaveAttribute("href", item.href);
  }
}

async function verifikasiHargaKatalogDanTabel(
  sectionKatalog: Locator,
  tabelPerbandingan: Locator,
  daftarHargaPaket: ReadonlyArray<readonly [string, string, string]>,
  pakaiHargaSesudahPpn: boolean
): Promise<void> {
  for (const [nama, hargaSebelum, hargaSesudah] of daftarHargaPaket) {
    const hargaTarget = pakaiHargaSesudahPpn ? hargaSesudah : hargaSebelum;
    const kartu = sectionKatalog.locator("article").filter({
      has: sectionKatalog.page().locator("h3", { hasText: new RegExp(`^${nama}$`) }),
    });
    await expect(kartu).toContainText(hargaTarget);
    const baris = tabelPerbandingan.locator("tr").filter({ hasText: nama });
    await expect(baris).toContainText(hargaTarget);
  }
}

test.describe("Beranda, Navigasi, Katalog Paket, Estimator, dan Channel OTT", () => {
  test("harus menampilkan hero tanpa popup, validasi kosong, rail OTT 10 item, FAQ tunggal, dan footer resmi ketika beranda dibuka (F1-C1, F1-C2, F1-C3, F12-C1, F12-C2, F17-C1, F17-C2, F32-C4)", async ({
    page,
  }, testInfo) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/");

    await expect(page).toHaveTitle("MyRepublic Indonesia — Internet Fiber Ultra Cepat & Unlimited");
    await expect(page.locator('[role="dialog"], [aria-modal="true"]')).toHaveCount(0);

    const h1 = page.locator("h1");
    await expect(h1).toHaveCount(1);
    await expect(h1).toContainText("Satu rumah, semua terhubung.");
    await expect(h1).not.toContainText("#WifiTerbaik");

    const skripJsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
    const jsonLdOrganisasi = skripJsonLd
      .map((isi) => JSON.parse(isi) as Record<string, unknown>)
      .find((obj) => obj["@type"] === "Organization");
    expect(jsonLdOrganisasi).toBeDefined();
    expect(jsonLdOrganisasi?.name).toBe("MyRepublic Indonesia");
    expect(jsonLdOrganisasi?.telephone).toBe("1500-818");

    const sectionHero = page.locator('section[aria-labelledby="judul-hero-utama"]');
    await expect(sectionHero.locator("input")).toHaveCount(1);
    const inputHero = sectionHero.getByRole("textbox", {
      name: "Kota atau kecamatan",
    });
    const tombolCekHero = sectionHero.getByRole("button", {
      name: "Cek Jangkauan Lokasi",
    });
    await expect(inputHero).toBeVisible();
    await expect(tombolCekHero).toBeVisible();
    await expect(sectionHero.getByText("Kota atau kecamatan", { exact: true })).toBeVisible();
    await expect(sectionHero).toContainText(
      "Cek jangkauan daerahmu berdasarkan kota atau kecamatan, lalu pilih paket untuk kebutuhan rumahmu."
    );
    await expect(sectionHero).toContainText(
      "kecepatan dasar tertinggi paket Internet Only saat ini di area tertentu"
    );
    await expect(sectionHero).toContainText("Jangkauan MyRepublic");

    const boxInputHero = await inputHero.boundingBox();
    const boxTombolHero = await tombolCekHero.boundingBox();
    expect(boxInputHero).not.toBeNull();
    expect(boxTombolHero).not.toBeNull();

    if (testInfo.project.name === "desktop-1280" && boxInputHero && boxTombolHero) {
      expect(Math.abs(boxInputHero.y - boxTombolHero.y)).toBeLessThanOrEqual(4);
      expect(boxTombolHero.x).toBeGreaterThanOrEqual(boxInputHero.x + boxInputHero.width);
    }

    if (testInfo.project.name === "mobile-360" && boxInputHero && boxTombolHero) {
      expect(boxInputHero.height).toBeGreaterThanOrEqual(44);
      expect(boxTombolHero.height).toBeGreaterThanOrEqual(44);
      await verifikasiTanpaOverflowHorizontal(page);
    }

    await pusatkanDanKlik(tombolCekHero);
    const alertHero = sectionHero.locator('[role="alert"]');
    await expect(alertHero).toBeVisible();
    await expect(alertHero).not.toContainText("LOKASI_WAJIB_DIISI");
    await expect(alertHero).toContainText("Masukkan nama kota atau kecamatan terlebih dahulu");
    expect(new URL(page.url()).pathname).toBe("/");

    await expect(page.locator("#judul-rail-ott")).toContainText("10 Platform Streaming");
    const railOtt = page.getByRole("region", {
      name: "Daftar platform streaming OTT",
    });
    const kartuOtt = railOtt.locator("article");
    await expect(kartuOtt).toHaveCount(10);
    for (let indeks = 0; indeks < DAFTAR_OTT_BERANDA.length; indeks += 1) {
      await expect(kartuOtt.nth(indeks).locator("h3")).toHaveText(DAFTAR_OTT_BERANDA[indeks]);
    }

    if (testInfo.project.name === "desktop-1280") {
      await railOtt.scrollIntoViewIfNeeded();
      const kotakRail = await railOtt.boundingBox();
      expect(kotakRail).not.toBeNull();
      if (kotakRail) {
        for (let indeks = 0; indeks < 4; indeks += 1) {
          const kotakKartu = await kartuOtt.nth(indeks).boundingBox();
          expect(kotakKartu).not.toBeNull();
          if (kotakKartu) {
            expect(kotakKartu.x).toBeGreaterThanOrEqual(kotakRail.x - 2);
            expect(kotakKartu.x + kotakKartu.width).toBeLessThanOrEqual(
              kotakRail.x + kotakRail.width + 2
            );
          }
        }
        const kotakKartuKe5 = await kartuOtt.nth(4).boundingBox();
        expect(kotakKartuKe5).not.toBeNull();
        if (kotakKartuKe5) {
          expect(kotakKartuKe5.x).toBeLessThan(kotakRail.x + kotakRail.width);
          expect(kotakKartuKe5.x + kotakKartuKe5.width).toBeGreaterThan(
            kotakRail.x + kotakRail.width
          );
        }
      }

      const tombolGeserKanan = page.getByRole("button", {
        name: "Geser daftar OTT ke kanan",
      });
      await pusatkanDanKlik(tombolGeserKanan);
      await expect
        .poll(async () => railOtt.evaluate((elemen) => elemen.scrollLeft))
        .toBeGreaterThan(0);
    }

    const sectionFaq = page.locator('section[aria-labelledby="judul-faq"]');
    const tombolFaq = sectionFaq.locator("button[aria-expanded]");
    expect(await tombolFaq.count()).toBeGreaterThanOrEqual(2);

    await pusatkanDanKlik(tombolFaq.nth(0));
    await expect(tombolFaq.nth(0)).toHaveAttribute("aria-expanded", "true");
    await expect(sectionFaq.locator('button[aria-expanded="true"]')).toHaveCount(1);
    const idPanel0 = await tombolFaq.nth(0).getAttribute("aria-controls");
    await expect(page.locator(`#${idPanel0}`)).toBeVisible();

    await pusatkanDanKlik(tombolFaq.nth(1));
    await expect(tombolFaq.nth(0)).toHaveAttribute("aria-expanded", "false");
    await expect(tombolFaq.nth(1)).toHaveAttribute("aria-expanded", "true");
    await expect(sectionFaq.locator('button[aria-expanded="true"]')).toHaveCount(1);
    const idPanel1 = await tombolFaq.nth(1).getAttribute("aria-controls");
    await expect(page.locator(`#${idPanel0}`)).toBeHidden();
    await expect(page.locator(`#${idPanel1}`)).toBeVisible();

    const footer = page.locator("#footer-publik");
    await expect(footer).toContainText("1500-818");
    await expect(footer).toContainText("info@myrepublic.co.id");
    await expect(footer).not.toContainText("08898");
    await expect(footer).not.toContainText("628898");
    await expect(footer).not.toContainText("WhatsApp");
    await expect(footer.locator('a[href*="wa.me"]')).toHaveCount(0);
    await expect(footer.getByRole("link", { name: "Pengaduan 24/7" })).toHaveAttribute(
      "href",
      "/pengaduan"
    );
    await expect(footer.getByRole("link", { name: "Speed Test" })).toHaveAttribute(
      "href",
      "/speed-test"
    );

    if (testInfo.project.name === "mobile-360") {
      await verifikasiTumpukanSatuKolom(footer.locator('nav[aria-label="Navigasi Footer"] > div'));
      await verifikasiTanpaOverflowHorizontal(page);
    }

    await verifikasiSemuaGambarTampil(page);
    expect(ambilError()).toEqual([]);
  });

  test("harus membedakan 4 status lokasi di hero dan meneruskan konsultasi Hubungi Sales ke formulir daftar tanpa pilih paket ketika lokasi dicari di beranda (F1-C4)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    page.on("popup", (popup) => {
      void popup.close().catch(() => undefined);
    });

    await page.goto("/");

    const sectionHero = page.locator('section[aria-labelledby="judul-hero-utama"]');
    const inputHero = sectionHero.getByRole("textbox", {
      name: "Kota atau kecamatan",
    });
    const tombolCekHero = sectionHero.getByRole("button", {
      name: "Cek Jangkauan Lokasi",
    });

    const cariLokasiHero = async (lokasi: string) => {
      await inputHero.fill(lokasi);
      const respon = page.waitForResponse(
        (res) =>
          res.url().includes(`/api/cek-lokasi?q=${encodeURIComponent(lokasi)}`) &&
          res.status() === 200
      );
      await pusatkanDanKlik(tombolCekHero);
      await respon;
    };

    await cariLokasiHero("Jakarta Selatan");
    await expect(sectionHero).toContainText("Lokasi Anda terjangkau jaringan MyRepublic.");
    await expect(sectionHero).toContainText("Jakarta Selatan, DKI JAKARTA");
    expect(await sectionHero.locator("article").count()).toBeGreaterThan(0);

    await cariLokasiHero("Jayapura");
    await expect(sectionHero).toContainText("Lokasi belum terjangkau jaringan Fiber");
    await expect(sectionHero.getByRole("link", { name: "Hubungi Sales" })).toBeVisible();
    await expect(sectionHero.locator("article")).toHaveCount(0);

    await cariLokasiHero("Kupang");
    await expect(sectionHero).toContainText("Lokasi belum terjangkau jaringan Fiber");
    await expect(sectionHero.getByRole("link", { name: "Hubungi Sales" })).toBeVisible();
    const kartuKupang = sectionHero.locator("article");
    const jumlahKartuKupang = await kartuKupang.count();
    expect(jumlahKartuKupang).toBeGreaterThan(0);
    for (let indeks = 0; indeks < jumlahKartuKupang; indeks += 1) {
      const teksKartu = await kartuKupang.nth(indeks).innerText();
      expect(teksKartu).toContain("MyRepublic Air");
      expect(teksKartu).not.toMatch(/Internet Only|Internet \+ Streaming|Internet \+ TV|MyGamer/);
    }

    const lokasiTidakTerdaftar = "Kota Tidak Terdaftar XYZ";
    await cariLokasiHero(lokasiTidakTerdaftar);
    await expect(sectionHero).toContainText("Lokasi tidak ditemukan / belum terdaftar");
    await expect(sectionHero.locator("article")).toHaveCount(0);
    const tautanHubungiSales = sectionHero.getByRole("link", {
      name: "Hubungi Sales",
    });
    await expect(tautanHubungiSales).toBeVisible();

    await pusatkanDanKlik(tautanHubungiSales);
    await expect(page).toHaveURL(/\/daftar\?mode=hubungi-sales&lokasi=/, {
      timeout: 15000,
    });
    const urlDaftar = new URL(page.url());
    expect(urlDaftar.searchParams.get("mode")).toBe("hubungi-sales");
    expect(urlDaftar.searchParams.get("lokasi")).toBe(lokasiTidakTerdaftar);

    await page.locator("#daftar-nama").fill("Rina Marlina");
    await page.locator("#daftar-telepon").fill("081355667788");
    await page.locator("#daftar-email").fill("rina@contoh.co.id");
    await pusatkanDanKlik(page.getByRole("button", { name: "Lanjut ke Langkah 2" }));

    await expect(page.locator("#daftar-alamat")).toHaveValue(lokasiTidakTerdaftar);
    await expect(page.locator("#daftar-paket")).toHaveValue("");
    await pusatkanDanKlik(page.getByRole("button", { name: "Lanjut ke Ringkasan" }));

    const checkboxPdp = page.locator("#daftar-persetujuan-privasi");
    await checkboxPdp.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await checkboxPdp.check();
    await pusatkanDanKlik(page.getByRole("button", { name: "Kirim & Chat Sales via WhatsApp" }));

    const kartuKonfirmasi = page.locator('section[role="status"]', {
      hasText: "Percakapan WhatsApp Sales Telah Disiapkan",
    });
    await expect(kartuKonfirmasi).toBeVisible();
    const tautanWa = kartuKonfirmasi.getByRole("link", {
      name: "Buka WhatsApp Sales Sekarang",
    });
    await expect(tautanWa).toHaveAttribute("rel", "noopener noreferrer");
    const teksWa = bacaTeksWhatsApp(await tautanWa.getAttribute("href"));
    expect(teksWa).toContain(lokasiTidakTerdaftar);

    expect(ambilError()).toEqual([]);
  });

  test("harus menampilkan 9 item navigasi desktop 1440x900, segmen residensial/apartemen, dan drawer mobile-360 tanpa overflow ketika header dan rute segmen dibuka (F2-C1, F2-C2)", async ({
    page,
  }, testInfo) => {
    const ambilError = pantauErrorHalaman(page);

    if (testInfo.project.name === "desktop-1280") {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/");

      const navDesktop = page.getByRole("navigation", {
        name: "Navigasi Utama",
      });
      await expect(navDesktop).toBeVisible();
      await verifikasiDaftarTautan(navDesktop, TAUTAN_NAV_UTAMA);

      const tombolDropdownPaket = navDesktop.getByRole("button", { name: "Paket" });
      await expect(tombolDropdownPaket).toBeVisible();
      await tombolDropdownPaket.click();
      await expect(tombolDropdownPaket).toHaveAttribute("aria-expanded", "true");
      const panelDropdown = page.locator("#menu-dropdown-paket");
      await expect(panelDropdown).toBeVisible();
      await verifikasiDaftarTautan(panelDropdown, TAUTAN_DROPDOWN_PAKET);
    }

    if (testInfo.project.name === "mobile-360") {
      await page.goto("/");
      const tombolHamburger = page.getByRole("button", {
        name: "Buka menu navigasi",
      });
      await expect(tombolHamburger).toBeVisible();
      const kotakHamburger = await tombolHamburger.boundingBox();
      expect(kotakHamburger).not.toBeNull();
      if (kotakHamburger) {
        expect(kotakHamburger.width).toBeGreaterThanOrEqual(44);
        expect(kotakHamburger.height).toBeGreaterThanOrEqual(44);
      }

      await tombolHamburger.click();
      const drawer = page.locator("#drawer-navigasi-publik");
      await expect(drawer).toBeVisible();
      await expect(drawer.getByText("Paket", { exact: true })).toBeVisible();
      await verifikasiDaftarTautan(drawer, [...TAUTAN_NAV_UTAMA, ...TAUTAN_DROPDOWN_PAKET]);
      await verifikasiTanpaOverflowHorizontal(page);
    }

    await page.goto("/paket?segmen=residensial");
    await expect(
      page.locator('[role="status"]').filter({ hasText: "Paket Internet Residensial" })
    ).toBeVisible();

    await page.goto("/paket?segmen=apartemen");
    await expect(
      page.locator('[role="status"]').filter({ hasText: "Paket Internet Apartemen" })
    ).toBeVisible();

    expect(ambilError()).toEqual([]);
  });

  test("harus menampilkan 5 kartu Internet Only berharga beserta Neo tanpa harga Rupiah ketika tab Internet Only dipilih di katalog /paket (F3-C1, F3-C2)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/paket");

    const grupKategori = page.getByRole("group", { name: "Filter kategori paket" });
    await pusatkanDanKlik(grupKategori.getByRole("button", { name: /Internet Only/ }));

    const sectionKatalog = page.locator('section[aria-labelledby="judul-daftar-katalog"]');

    const paketBerharga: ReadonlyArray<[string, string, string, string]> = [
      ["Velo", "velo-internet-only", "150 Mbps", "Rp250.000"],
      ["Nexus", "nexus-internet-only", "300 Mbps", "Rp300.000"],
      ["Prime", "prime-internet-only", "500 Mbps", "Rp500.000"],
      ["Wonder", "wonder-internet-only", "750 Mbps", "Rp650.000"],
      ["Ultra", "ultra-internet-only", "1 Gbps", "Rp850.000"],
    ];

    await verifikasiDaftarKartuPaket(
      sectionKatalog,
      paketBerharga.map(([nama, , kecepatan, harga]) => [nama, kecepatan, harga])
    );

    for (const [nama, slug, kecepatan, harga] of paketBerharga) {
      const kartu = sectionKatalog
        .locator("article")
        .filter({ has: page.locator("h3", { hasText: new RegExp(`^${nama}$`) }) });
      await expect(kartu.getByRole("link", { name: "Langganan Sekarang" })).toHaveAttribute(
        "href",
        `/daftar?paket=${slug}`
      );

      const tautanWa = kartu.getByRole("link", { name: "Tanya via WhatsApp" });
      await expect(tautanWa).toHaveAttribute("rel", "noopener noreferrer");
      const teksWa = bacaTeksWhatsApp(await tautanWa.getAttribute("href"));
      expect(teksWa).toContain(nama);
      expect(teksWa).toContain("Internet Only");
      expect(teksWa).toContain(kecepatan);
      expect(teksWa).toContain(harga);
    }

    const kartuNeo = sectionKatalog
      .locator("article")
      .filter({ has: page.locator("h3", { hasText: /^Neo$/ }) });
    await expect(kartuNeo).toContainText("100 Mbps");
    await expect(kartuNeo).toContainText("Hubungi Sales untuk harga");
    await expect(kartuNeo.getByRole("link", { name: "Langganan Sekarang" })).toHaveCount(0);
    await expect(kartuNeo.getByText(/Rp\d+.*\/(bulan|30 hari)/i)).toHaveCount(0);

    const tautanWaNeo = kartuNeo.getByRole("link", {
      name: "Tanya via WhatsApp",
    });
    await expect(tautanWaNeo).toHaveAttribute("rel", "noopener noreferrer");
    const teksWaNeo = bacaTeksWhatsApp(await tautanWaNeo.getAttribute("href"));
    expect(teksWaNeo).toContain("Neo");

    expect(ambilError()).toEqual([]);
  });

  test("harus menampilkan 4 sub-tab Internet + Streaming dengan jumlah kartu, harga, label OTT tepat, dan 1 kolom di 390x844 ketika sub-tab streaming dipilih (F4-C1, F4-C2)", async ({
    page,
  }, testInfo) => {
    const ambilError = pantauErrorHalaman(page);
    if (testInfo.project.name === "mobile-360") {
      await page.setViewportSize({ width: 390, height: 844 });
    }
    await page.goto("/paket");

    const grupKategori = page.getByRole("group", { name: "Filter kategori paket" });
    await pusatkanDanKlik(grupKategori.getByRole("button", { name: /Internet \+ Streaming/ }));

    const grupSubTab = page.getByRole("group", {
      name: "Filter sub-paket Internet + Streaming",
    });
    const panelSubTab = grupSubTab.locator("..");
    const sectionKatalog = page.locator('section[aria-labelledby="judul-daftar-katalog"]');
    const kartuKatalog = sectionKatalog.locator("article");

    const konfigurasiSubTab: ReadonlyArray<{
      nama: string;
      jumlahOtt: number;
      labelWajib: readonly string[];
      paket: ReadonlyArray<readonly [string, string, string]>;
    }> = [
      {
        nama: "Star Movie",
        jumlahOtt: 4,
        labelWajib: ["Vidio Lite", "Vidio Platinum", "WeTV", "Vision+"],
        paket: [
          ["Velo", "150 Mbps", "Rp315.000"],
          ["Nexus", "300 Mbps", "Rp365.000"],
          ["Prime", "500 Mbps", "Rp565.000"],
          ["Wonder", "750 Mbps", "Rp715.000"],
          ["Ultra", "1 Gbps", "Rp915.000"],
        ],
      },
      {
        nama: "Planet Movie",
        jumlahOtt: 6,
        labelWajib: ["Vidio Lite", "Vidio Platinum", "Vision+ Premium Movies", "WeTV", "Genflix"],
        paket: [
          ["Velo", "150 Mbps", "Rp375.000"],
          ["Nexus", "300 Mbps", "Rp425.000"],
          ["Prime", "500 Mbps", "Rp625.000"],
          ["Wonder", "750 Mbps", "Rp775.000"],
          ["Ultra", "1 Gbps", "Rp975.000"],
        ],
      },
      {
        nama: "Rocket Sports",
        jumlahOtt: 3,
        labelWajib: ["Vidio Lite", "Vidio Ultimate", "Vision+ Premium Movies"],
        paket: [
          ["Velo", "150 Mbps", "Rp400.000"],
          ["Nexus", "300 Mbps", "Rp450.000"],
          ["Prime", "500 Mbps", "Rp650.000"],
          ["Wonder", "750 Mbps", "Rp800.000"],
          ["Ultra", "1 Gbps", "Rp1.000.000"],
        ],
      },
      {
        nama: "Galaxy Ultimate",
        jumlahOtt: 7,
        labelWajib: [
          "Vidio Lite",
          "Vidio Platinum",
          "Vision+ Premium Movies",
          "Vision+ Premium Sports",
          "WeTV",
          "Genflix",
        ],
        paket: [
          ["Velo", "150 Mbps", "Rp500.000"],
          ["Nexus", "300 Mbps", "Rp425.000"],
          ["Prime", "500 Mbps", "Rp625.000"],
          ["Wonder", "750 Mbps", "Rp775.000"],
          ["Ultra", "1 Gbps", "Rp975.000"],
        ],
      },
    ];

    for (const subTab of konfigurasiSubTab) {
      await pusatkanDanKlik(grupSubTab.getByRole("button", { name: subTab.nama, exact: true }));
      await expect(kartuKatalog).toHaveCount(5);
      await verifikasiDaftarKartuPaket(sectionKatalog, subTab.paket);

      const indikatorBlok = panelSubTab
        .getByText(`Termasuk OTT di ${subTab.nama}:`, { exact: true })
        .locator("..");
      const badgeOtt = indikatorBlok.locator("div > span");
      await expect(badgeOtt).toHaveCount(subTab.jumlahOtt);
      const daftarTeksBadge = await badgeOtt.allTextContents();
      for (const label of subTab.labelWajib) {
        expect(daftarTeksBadge).toContain(label);
      }
    }

    if (testInfo.project.name === "mobile-360") {
      await verifikasiTumpukanSatuKolom(kartuKatalog);
      await verifikasiTanpaOverflowHorizontal(page);
    }

    expect(ambilError()).toEqual([]);
  });

  test("harus menampilkan 5 paket Internet + TV beserta kecepatan, harga, dan detail benefit Velo ketika tab Internet + TV dan tautan detail dibuka (F5-C1, F5-C2)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/paket");

    const grupKategori = page.getByRole("group", { name: "Filter kategori paket" });
    await pusatkanDanKlik(grupKategori.getByRole("button", { name: /Internet \+ TV/ }));

    const sectionKatalog = page.locator('section[aria-labelledby="judul-daftar-katalog"]');
    const kartuTv = sectionKatalog.locator("article");
    await expect(kartuTv).toHaveCount(5);
    await verifikasiDaftarKartuPaket(sectionKatalog, [
      ["Velo", "150 Mbps", "Rp335.000"],
      ["Nexus", "300 Mbps", "Rp385.000"],
      ["Prime", "500 Mbps", "Rp585.000"],
      ["Wonder", "750 Mbps", "Rp735.000"],
      ["Ultra", "1 Gbps", "Rp935.000"],
    ]);

    for (let indeks = 0; indeks < 5; indeks += 1) {
      const kartu = kartuTv.nth(indeks);
      await expect(kartu).toContainText(/100\+\s*channel/i);
      await expect(kartu).toContainText("STB Android 14");
      await expect(kartu).toContainText(/FREE 12 BULAN Vidio Platinum/i);
      await expect(kartu).toContainText(/FREE 12 BULAN Genflix/i);
    }

    const kartuVelo = kartuTv.filter({
      has: page.locator("h3", { hasText: /^Velo$/ }),
    });
    const daftarBenefitKartu = await kartuVelo.locator("ul li span").allTextContents();

    await pusatkanDanKlik(kartuVelo.getByRole("link", { name: "Lihat Detail Paket" }));
    await expect(page).toHaveURL(/\/paket\/velo-internet-tv$/, {
      timeout: 15000,
    });

    const sectionBenefit = page.locator('section[aria-labelledby="judul-benefit-paket"]');
    await expect(sectionBenefit).toBeVisible();
    for (const benefit of daftarBenefitKartu) {
      await expect(sectionBenefit).toContainText(benefit);
    }

    expect(ambilError()).toEqual([]);
  });

  test("harus membuat tabel perbandingan /paket dapat di-scroll horizontal di mobile-360 dan mengubah baris ketika tab perbandingan dipindahkan (F9-C1, F9-C2)", async ({
    page,
  }, testInfo) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/paket");

    const sectionPerbandingan = page.locator("#perbandingan-paket");
    const regionPerbandingan = sectionPerbandingan.locator('[role="region"]');
    await regionPerbandingan.scrollIntoViewIfNeeded();

    if (testInfo.project.name === "mobile-360") {
      const infoScroll = await regionPerbandingan.evaluate((elemen) => ({
        scrollWidth: elemen.scrollWidth,
        clientWidth: elemen.clientWidth,
      }));
      expect(infoScroll.scrollWidth).toBeGreaterThan(infoScroll.clientWidth);
      await verifikasiTanpaOverflowHorizontal(page);
    }

    const bodyTabel = sectionPerbandingan.locator("tbody");

    await pusatkanDanKlik(sectionPerbandingan.getByRole("tab", { name: "Internet Only" }));
    await expect(bodyTabel).toContainText("Velo · Internet Only");

    await pusatkanDanKlik(sectionPerbandingan.getByRole("tab", { name: "Internet + Streaming" }));
    await expect(bodyTabel).toContainText("Velo · Internet + Streaming · Star Movie");
    await expect(bodyTabel).toContainText("Velo · Internet + Streaming · Planet Movie");

    await pusatkanDanKlik(sectionPerbandingan.getByRole("tab", { name: "Internet + TV" }));
    await expect(bodyTabel).toContainText("Velo · Internet + TV");

    expect(ambilError()).toEqual([]);
  });

  test("harus menghitung PPN 11 persen pada katalog dan menjaga Business 20 tanpa harga resmi ketika toggle PPN diubah (F34-C1, F32-C4)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/paket");
    await verifikasiSemuaGambarTampil(page);

    const grupKategori = page.getByRole("group", { name: "Filter kategori paket" });
    await pusatkanDanKlik(grupKategori.getByRole("button", { name: /Internet Only/ }));

    const daftarHargaPaket: ReadonlyArray<[string, string, string]> = [
      ["Velo", "Rp250.000", "Rp277.500"],
      ["Nexus", "Rp300.000", "Rp333.000"],
      ["Prime", "Rp500.000", "Rp555.000"],
      ["Wonder", "Rp650.000", "Rp721.500"],
      ["Ultra", "Rp850.000", "Rp943.500"],
    ];

    const sectionKatalog = page.locator('section[aria-labelledby="judul-daftar-katalog"]');
    const tabelPerbandingan = page.locator("#perbandingan-paket tbody");

    await verifikasiHargaKatalogDanTabel(
      sectionKatalog,
      tabelPerbandingan,
      daftarHargaPaket,
      false
    );

    const tombolTermasukPpn = page.getByRole("button", {
      name: "Total Termasuk PPN",
    });
    await pusatkanDanKlik(tombolTermasukPpn);
    await expect(tombolTermasukPpn).toHaveAttribute("aria-pressed", "true");

    await verifikasiHargaKatalogDanTabel(sectionKatalog, tabelPerbandingan, daftarHargaPaket, true);

    const tombolSebelumPpn = page.getByRole("button", { name: "Sebelum PPN" });
    await pusatkanDanKlik(tombolSebelumPpn);
    await expect(tombolSebelumPpn).toHaveAttribute("aria-pressed", "true");

    await verifikasiHargaKatalogDanTabel(
      sectionKatalog,
      tabelPerbandingan,
      daftarHargaPaket,
      false
    );

    await pusatkanDanKlik(grupKategori.getByRole("button", { name: /Business/ }));
    await pusatkanDanKlik(tombolTermasukPpn);

    const kartuBusiness20 = sectionKatalog
      .locator("article")
      .filter({ has: page.locator("h3", { hasText: /^Business 20$/ }) });
    await expect(kartuBusiness20).toContainText("Hubungi Sales untuk harga");
    await expect(kartuBusiness20).not.toContainText("Rp0");

    await page.goto("/bisnis");
    const kartuBisnis = page
      .locator("article")
      .filter({ has: page.locator("h3", { hasText: /^Business 20$/ }) });
    await expect(kartuBisnis).toContainText("Hubungi Sales untuk harga");
    await expect(kartuBisnis).not.toContainText("Rp0");
    await verifikasiSemuaGambarTampil(page);

    await page.goto("/paket/business-20");
    await expect(page.locator("body")).toContainText("Hubungi Sales untuk harga");
    await expect(page.locator("body")).not.toContainText(/Rp\s?0|NaN|null/);

    expect(ambilError()).toEqual([]);
  });

  test("harus menghitung subtotal PPN estimator, aturan Air serta MyGamer, prefill ke formulir daftar, dan menyusun tautan WhatsApp ter-decode ketika paket serta add-on dipilih (F34-C2, F34-C3)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    page.on("popup", (popup) => {
      void popup.close().catch(() => undefined);
    });

    await page.goto("/paket#rincian-tagihan");

    const sectionEstimator = page.locator("#rincian-tagihan");
    const selectPaket = sectionEstimator.locator("#pilih-paket-estimator");
    const ringkasan = sectionEstimator.locator("aside");
    const nilaiBaris = (label: RegExp) =>
      ringkasan.locator("dl > div", { has: page.locator("dt", { hasText: label }) }).locator("dd");

    await selectPaket.selectOption("velo-internet-only");

    const checkboxAndroidBox = sectionEstimator
      .locator("label", {
        has: page.locator("span", { hasText: /^Android Entertainment Box$/ }),
      })
      .getByRole("checkbox");
    await checkboxAndroidBox.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await checkboxAndroidBox.check();

    await expect(nilaiBaris(/^Subtotal sebelum PPN$/)).toHaveText("Rp335.000");
    await expect(nilaiBaris(/^PPN 11%$/)).toHaveText("Rp36.850");
    await expect(nilaiBaris(/^Total\/bulan$/)).toHaveText("Rp371.850");

    await checkboxAndroidBox.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await checkboxAndroidBox.uncheck();

    await expect(nilaiBaris(/^Subtotal sebelum PPN$/)).toHaveText("Rp250.000");
    await expect(nilaiBaris(/^PPN 11%$/)).toHaveText("Rp27.500");
    await expect(nilaiBaris(/^Total\/bulan$/)).toHaveText("Rp277.500");

    await selectPaket.selectOption("air100-hemat");
    await expect(ringkasan.locator("dt", { hasText: /^Total\/30 hari$/ })).toBeVisible();
    await expect(nilaiBaris(/^Total\/30 hari$/)).toHaveText("Rp111.000");

    await selectPaket.selectOption("velo-internet-only");
    const checkboxIpStatic = sectionEstimator
      .locator("label", {
        has: page.locator("span", { hasText: /^IP Public Static V4$/ }),
      })
      .getByRole("checkbox");
    await checkboxIpStatic.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await checkboxIpStatic.check();
    await expect(nilaiBaris(/^Subtotal sebelum PPN$/)).toHaveText("Rp300.000");

    await selectPaket.selectOption("mygamer-silver");
    await expect(checkboxIpStatic).toBeChecked();
    await expect(checkboxIpStatic).toBeDisabled();
    await expect(nilaiBaris(/^Subtotal sebelum PPN$/)).toHaveText("Rp400.000");
    await expect(nilaiBaris(/^IP Public Static V4/)).toHaveText("Rp0");
    await expect(nilaiBaris(/^PPN 11%$/)).toHaveText("Rp44.000");
    await expect(nilaiBaris(/^Total\/bulan$/)).toHaveText("Rp444.000");

    await selectPaket.selectOption("nexus-internet-only");
    await checkboxIpStatic.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await checkboxIpStatic.uncheck();
    await expect(checkboxIpStatic).not.toBeChecked();

    const checkboxVidio = sectionEstimator
      .locator("label", {
        has: page.locator("span", { hasText: /^Vidio Platinum$/ }),
      })
      .getByRole("checkbox");
    await checkboxVidio.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await checkboxVidio.check();

    const tautanDaftar = sectionEstimator.getByRole("link", {
      name: "Lanjut Daftar dengan Pilihan Ini",
    });
    await expect(tautanDaftar).toHaveAttribute(
      "href",
      "/daftar?paket=nexus-internet-only&addon=vidio-platinum"
    );
    await pusatkanDanKlik(tautanDaftar);
    await expect(page).toHaveURL(/\/daftar\?paket=nexus-internet-only&addon=vidio-platinum/, {
      timeout: 15000,
    });

    await page.locator("#daftar-nama").fill("Andi Wijaya");
    await page.locator("#daftar-telepon").fill("081234567890");
    await page.locator("#daftar-email").fill("andi@contoh.co.id");
    await pusatkanDanKlik(page.getByRole("button", { name: "Lanjut ke Langkah 2" }));

    await expect(page.locator("#daftar-paket")).toHaveValue("nexus-internet-only");
    const checkboxVidioDaftar = page
      .locator("label", {
        has: page.locator("span", { hasText: /^Vidio Platinum$/ }),
      })
      .getByRole("checkbox");
    await expect(checkboxVidioDaftar).toBeChecked();

    await page.locator("#daftar-alamat").fill("Jl. Sudirman Kav. 10, Jakarta Selatan");
    await pusatkanDanKlik(page.getByRole("button", { name: "Lanjut ke Ringkasan" }));

    const checkboxPdp = page.locator("#daftar-persetujuan-privasi");
    await checkboxPdp.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await checkboxPdp.check();
    await pusatkanDanKlik(page.getByRole("button", { name: "Kirim & Chat Sales via WhatsApp" }));

    const kartuKonfirmasi = page.locator('section[role="status"]', {
      hasText: "Percakapan WhatsApp Sales Telah Disiapkan",
    });
    await expect(kartuKonfirmasi).toBeVisible();
    const tautanWa = kartuKonfirmasi.getByRole("link", {
      name: "Buka WhatsApp Sales Sekarang",
    });
    await expect(tautanWa).toHaveAttribute("rel", "noopener noreferrer");
    const teksWa = bacaTeksWhatsApp(await tautanWa.getAttribute("href"));
    expect(teksWa).toContain("Nexus · Internet Only");
    expect(teksWa).toContain("Vidio Platinum");
    expect(teksWa).toContain("Estimasi Total/Bulan (termasuk PPN 11%): Rp371.850");

    expect(ambilError()).toEqual([]);
  });

  test("harus menampilkan 2 sampai 3 rekomendasi kuis beserta perhitungan PPN terurut dan saran zero-match ketika kriteria dipilih (F35-C1)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/paket");

    const panelKuis = page.locator('section[aria-labelledby="judul-kuis-paket"]');
    await pusatkanDanKlik(panelKuis.getByRole("button", { name: /1–5 perangkat/ }));
    await pusatkanDanKlik(panelKuis.getByRole("button", { name: /Streaming OTT/ }));
    await pusatkanDanKlik(panelKuis.getByRole("button", { name: /Maks\. Rp400\.000\/bln/ }));

    const kartuHasil = panelKuis.locator("article");
    const jumlahHasil = await kartuHasil.count();
    expect(jumlahHasil).toBeGreaterThanOrEqual(2);
    expect(jumlahHasil).toBeLessThanOrEqual(3);

    const hasilTerbaca: Array<{ kecepatanMbps: number; hargaDasar: number }> = [];
    for (let indeks = 0; indeks < jumlahHasil; indeks += 1) {
      const kartu = kartuHasil.nth(indeks);
      const teksKecepatan = await kartu.locator("span").first().innerText();
      const cocokKecepatan = teksKecepatan.match(/(\d+)\s*(Mbps|Gbps)/i);
      expect(cocokKecepatan).not.toBeNull();
      const nilaiKecepatan = Number(cocokKecepatan?.[1] ?? 0);
      const kecepatanMbps =
        cocokKecepatan?.[2].toLowerCase() === "gbps" ? nilaiKecepatan * 1000 : nilaiKecepatan;

      const teksAlasan = await kartu.locator("p").nth(0).innerText();
      const cocokAlasan = teksAlasan.match(/harga Rp([0-9.]+)\/bulan sebelum PPN/i);
      expect(cocokAlasan).not.toBeNull();
      const hargaDasar = Number((cocokAlasan?.[1] ?? "0").replace(/\./g, ""));
      expect(hargaDasar).toBeLessThanOrEqual(400000);

      const teksEstimasi = await kartu.locator("p").nth(1).innerText();
      const cocokEstimasi = teksEstimasi.match(/Estimasi termasuk PPN 11%:\s*Rp([0-9.]+)/i);
      expect(cocokEstimasi).not.toBeNull();
      const hargaDenganPpn = Number((cocokEstimasi?.[1] ?? "0").replace(/\./g, ""));
      expect(hargaDenganPpn).toBe(Math.round(hargaDasar * 1.11));

      hasilTerbaca.push({ kecepatanMbps, hargaDasar });
    }

    for (let indeks = 1; indeks < hasilTerbaca.length; indeks += 1) {
      const sebelum = hasilTerbaca[indeks - 1];
      const sekarang = hasilTerbaca[indeks];
      expect(sekarang.kecepatanMbps).toBeLessThanOrEqual(sebelum.kecepatanMbps);
      if (sekarang.kecepatanMbps === sebelum.kecepatanMbps) {
        expect(sekarang.hargaDasar).toBeGreaterThanOrEqual(sebelum.hargaDasar);
      }
    }

    await pusatkanDanKlik(panelKuis.getByRole("button", { name: "Ubah Jawaban Kuis" }));
    await pusatkanDanKlik(panelKuis.getByRole("button", { name: /1–5 perangkat/ }));
    await pusatkanDanKlik(panelKuis.getByRole("button", { name: /Streaming OTT/ }));
    await pusatkanDanKlik(panelKuis.getByRole("button", { name: /Maks\. Rp50\.000\/bln/ }));

    await expect(panelKuis.locator("article")).toHaveCount(0);
    await expect(panelKuis).toContainText(
      "Belum ada paket yang persis cocok dengan kombinasi kriteria Anda"
    );
    await expect(panelKuis).toContainText("menaikkan batas anggaran");

    expect(ambilError()).toEqual([]);
  });

  test("harus menyinkronkan filter kategori serta sortir ke URL dan menjaga Neo di akhir ketika halaman dimuat ulang (F35-C2)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/paket");

    const grupKategori = page.getByRole("group", { name: "Filter kategori paket" });
    await pusatkanDanKlik(grupKategori.getByRole("button", { name: /Internet Only/ }));

    const selectSort = page.locator("#sort-katalog-paket");
    await selectSort.selectOption("termurah");

    await expect(page).toHaveURL(/kategori=internet_only/);
    await expect(page).toHaveURL(/sort=termurah/);

    const kartuKatalog = page.locator('section[aria-labelledby="judul-daftar-katalog"] article');
    await expect(kartuKatalog).toHaveCount(6);
    await expect(kartuKatalog.first().locator("h3")).toHaveText("Velo");
    await expect(kartuKatalog.last().locator("h3")).toHaveText("Neo");
    await expect(kartuKatalog.last()).toContainText("Hubungi Sales");

    await page.reload();
    await expect(grupKategori.getByRole("button", { name: /Internet Only/ })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(selectSort).toHaveValue("termurah");
    await expect(kartuKatalog.last().locator("h3")).toHaveText("Neo");

    await selectSort.selectOption("termahal");
    await expect(page).toHaveURL(/sort=termahal/);
    await expect(kartuKatalog.first().locator("h3")).toHaveText("Ultra");
    await expect(kartuKatalog.last().locator("h3")).toHaveText("Neo");
    await expect(kartuKatalog.last()).toContainText("Hubungi Sales");

    expect(ambilError()).toEqual([]);
  });

  test("harus membatasi compare tray maksimal 3 paket dan menampilkan modal berdampingan ketika paket ke-4 dipilih (F35-C3)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/paket");

    const sectionKatalog = page.locator('section[aria-labelledby="judul-daftar-katalog"]');
    const kartu = sectionKatalog.locator("article");

    for (let indeks = 0; indeks < 3; indeks += 1) {
      await pusatkanDanKlik(
        kartu.nth(indeks).getByRole("button", { name: "Bandingkan", exact: true })
      );
    }

    const tray = page.getByRole("region", {
      name: "Daftar paket terpilih untuk dibandingkan",
    });
    await expect(tray).toBeVisible();
    await expect(tray.locator('button[aria-label^="Hapus "]')).toHaveCount(3);
    await expect(tray.getByRole("button", { name: "Bandingkan (3)" })).toBeVisible();

    await tray.getByRole("button", { name: "Bandingkan (3)" }).click();
    const modal = page.getByRole("dialog");
    await expect(modal).toBeVisible();
    await expect(modal).toContainText("Perbandingan Paket (3 paket)");
    await expect(modal.locator("th", { hasText: "Kategori & Sub-Tab" })).toBeVisible();
    await expect(modal).toContainText("atribut berbeda");

    await modal.getByRole("checkbox", { name: "Hanya perbedaan" }).check();
    await expect(modal.locator("th", { hasText: "Add-on Gratis" })).toBeHidden();
    await expect(modal.locator("th", { hasText: "Segmen" })).toBeVisible();
    await expect(modal.locator("th", { hasText: "Kecepatan" })).toBeVisible();
    await expect(modal.locator("th", { hasText: "Harga" })).toBeVisible();
    await expect(modal.locator("th", { hasText: "Aksi" })).toBeVisible();

    await modal.getByRole("checkbox", { name: "Hanya perbedaan" }).uncheck();
    await expect(modal.locator("th", { hasText: "Add-on Gratis" })).toBeVisible();

    await modal.getByRole("button", { name: "Tutup tabel perbandingan" }).click();
    await expect(modal).toBeHidden();

    await pusatkanDanKlik(kartu.nth(3).getByRole("button", { name: "Bandingkan", exact: true }));
    await expect(tray).toContainText("BATAS_BANDINGKAN_TERCAPAI");
    await expect(tray.locator('button[aria-label^="Hapus "]')).toHaveCount(3);

    expect(ambilError()).toEqual([]);
  });

  test("harus menampilkan platform streaming terbit dan menyaring direktori channel TV ketika halaman /channel-ott dibuka dan dicari (F12-C2, F35-C4)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/channel-ott");

    await expect(page.locator("#judul-rail-ott")).toContainText("10 Platform Streaming");
    const railOtt = page.getByRole("region", { name: "Daftar platform streaming OTT" });
    await expect(railOtt.locator("article")).toHaveCount(10);

    const inputCari = page.locator("#cari-channel-tv");
    const sectionDirektori = page.locator('section[aria-labelledby="judul-direktori-tv"]');
    const kartuChannel = sectionDirektori.locator("article");

    await inputCari.fill("Indosiar");
    await expect(kartuChannel).toHaveCount(2);
    await expect(sectionDirektori).toContainText("Ch. 560");
    await expect(sectionDirektori).toContainText("Ch. 808");

    await inputCari.fill("560");
    await expect(kartuChannel).toHaveCount(1);
    await expect(kartuChannel.first()).toContainText("Ch. 560");
    await expect(kartuChannel.first()).toContainText("Indosiar");

    await inputCari.fill("");
    await pusatkanDanKlik(
      page
        .getByRole("group", { name: "Filter Kelompok Nomor" })
        .getByRole("button", { name: "500-599" })
    );
    await expect(kartuChannel).toHaveCount(25);
    await expect(sectionDirektori).toContainText("Menampilkan 25 dari 145 channel TV");

    await verifikasiSemuaGambarTampil(page);
    expect(ambilError()).toEqual([]);
  });
});
