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
  { label: "Promo", href: "/promo" },
  { label: "Business", href: "/bisnis" },
  { label: "Bantuan", href: "/bantuan" },
];

const TAUTAN_DROPDOWN_PAKET: ReadonlyArray<{ label: string; href: string }> = [
  { label: "Internet Fiber", href: "/paket" },
  { label: "Internet + Streaming", href: "/paket?kategori=internet_streaming" },
  { label: "Combo TV", href: "/paket?kategori=internet_tv" },
  { label: "MyGamer", href: "/mygamer" },
  { label: "MyRepublic Air", href: "/air" },
  { label: "Add-on", href: "/addon" },
  { label: "Channel TV & OTT", href: "/channel-ott" },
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

async function verifikasiHargaKatalog(
  sectionKatalog: Locator,
  daftarHargaPaket: ReadonlyArray<readonly [string, string, string]>,
  pakaiHargaSesudahPpn: boolean
): Promise<void> {
  for (const [nama, hargaSebelum, hargaSesudah] of daftarHargaPaket) {
    const hargaTarget = pakaiHargaSesudahPpn ? hargaSesudah : hargaSebelum;
    const kartu = sectionKatalog.locator("article").filter({
      has: sectionKatalog.page().locator("h3", { hasText: new RegExp(`^${nama}\\s`) }),
    });
    await expect(kartu).toContainText(hargaTarget);
  }
}

test.describe("Beranda, Navigasi, Katalog Paket, Estimator, dan Channel OTT", () => {
  test("harus menampilkan hero tanpa popup, rail OTT 10 item, FAQ tunggal, dan footer resmi ketika beranda dibuka (F1-C1, F1-C2, F1-C3, F12-C1, F12-C2, F17-C1, F17-C2, F32-C4)", async ({
    page,
  }, testInfo) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/");

    await expect(page).toHaveTitle("MyRepublic Indonesia — Internet Fiber Unlimited");
    await expect(page.locator('[role="dialog"], [aria-modal="true"]')).toHaveCount(0);

    const h1 = page.locator("h1");
    await expect(h1).toHaveCount(1);
    await expect(h1).toContainText("Internet Fiber MyRepublic untuk Rumah dan Hiburan");
    await expect(h1).not.toContainText("#WifiTerbaik");

    const skripJsonLd = await page.locator('script[type="application/ld+json"]').allTextContents();
    const jsonLdOrganisasi = skripJsonLd
      .map((isi) => JSON.parse(isi) as Record<string, unknown>)
      .find((obj) => obj["@type"] === "Organization");
    expect(jsonLdOrganisasi).toBeDefined();
    expect(jsonLdOrganisasi?.name).toBe("MyRepublic Indonesia");
    expect(jsonLdOrganisasi?.telephone).toBe("1500-818");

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
      const trekRail = railOtt.locator("> div");
      const transformAwal = await trekRail.evaluate((elemen) => getComputedStyle(elemen).transform);
      await pusatkanDanKlik(tombolGeserKanan);
      await expect
        .poll(async () => trekRail.evaluate((elemen) => getComputedStyle(elemen).transform))
        .not.toBe(transformAwal);
    }

    const sectionFaq = page.locator('section[aria-labelledby="judul-faq"]');
    const itemFaq = sectionFaq.locator("details");
    expect(await itemFaq.count()).toBeGreaterThanOrEqual(2);

    await pusatkanDanKlik(itemFaq.nth(0).locator("summary"));
    await expect(itemFaq.nth(0)).toHaveAttribute("open", "");
    await expect(sectionFaq.locator("details[open]")).toHaveCount(1);

    await pusatkanDanKlik(itemFaq.nth(1).locator("summary"));
    await expect(itemFaq.nth(0)).not.toHaveAttribute("open", "");
    await expect(itemFaq.nth(1)).toHaveAttribute("open", "");
    await expect(sectionFaq.locator("details[open]")).toHaveCount(1);

    const footer = page.locator("#footer-publik");
    await expect(footer).toContainText("1500-818");
    await expect(footer).toContainText("info@myrepublic.co.id");
    await expect(footer).not.toContainText("08898");
    await expect(footer).not.toContainText("628898");
    const tautanWaFooter = footer.locator('a[href*="wa.me"]');
    await expect(tautanWaFooter).toHaveCount(1);
    await expect(tautanWaFooter).toHaveAttribute("rel", "noopener noreferrer");
    bacaTeksWhatsApp(await tautanWaFooter.getAttribute("href"));
    await expect(footer.getByRole("link", { name: "Bantuan", exact: true })).toHaveAttribute(
      "href",
      "/bantuan"
    );
    await expect(footer.getByRole("link", { name: "FAQ", exact: true })).toHaveAttribute(
      "href",
      "/faq"
    );
    if (testInfo.project.name === "mobile-360") {
      await verifikasiTumpukanSatuKolom(footer.locator('nav[aria-label="Navigasi Footer"] > div'));
      await verifikasiTanpaOverflowHorizontal(page);
    }

    await verifikasiSemuaGambarTampil(page);
    expect(ambilError()).toEqual([]);
  });

  test("harus menampilkan navigasi desktop 1440x900 berisi dropdown Paket, Promo, Business, Bantuan, dan WhatsApp Sales serta drawer mobile-360 tanpa overflow ketika header dan rute segmen dibuka (F2-C1, F2-C2)", async ({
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
      const tautanWaNav = navDesktop.getByRole("link", { name: "WhatsApp Sales" });
      await expect(tautanWaNav).toHaveAttribute("target", "_blank");
      await expect(tautanWaNav).toHaveAttribute("rel", "noopener noreferrer");
      bacaTeksWhatsApp(await tautanWaNav.getAttribute("href"));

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
      await verifikasiDaftarTautan(drawer, [...TAUTAN_DROPDOWN_PAKET, ...TAUTAN_NAV_UTAMA]);
      const tautanWaDrawer = drawer.getByRole("link", { name: "WhatsApp Sales" });
      await expect(tautanWaDrawer).toHaveAttribute("rel", "noopener noreferrer");
      bacaTeksWhatsApp(await tautanWaDrawer.getAttribute("href"));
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

    const hargaTermasukPpn: Record<string, string> = {
      Velo: "Rp277.500",
      Nexus: "Rp333.000",
      Prime: "Rp555.000",
      Wonder: "Rp721.500",
      Ultra: "Rp943.500",
    };
    for (const [nama, , kecepatan, harga] of paketBerharga) {
      const kartu = sectionKatalog
        .locator("article")
        .filter({ has: page.locator("h3", { hasText: new RegExp(`^${nama}\\s`) }) });
      await expect(kartu).toContainText(`Harga dasar ${harga} + PPN 11%`);

      const tautanWa = kartu.getByRole("link", { name: `Langganan via WhatsApp paket ${nama}` });
      await expect(tautanWa).toHaveAttribute("target", "_blank");
      await expect(tautanWa).toHaveAttribute("rel", "noopener noreferrer");
      const teksWa = bacaTeksWhatsApp(await tautanWa.getAttribute("href"));
      expect(teksWa).toContain(nama);
      expect(teksWa).toContain("Internet Only");
      expect(teksWa).toContain(kecepatan);
      expect(teksWa).toContain(`${hargaTermasukPpn[nama]}/bulan total termasuk PPN 11%`);
    }

    const kartuNeo = sectionKatalog
      .locator("article")
      .filter({ has: page.locator("h3", { hasText: /^Neo\s/ }) });
    await expect(kartuNeo).toContainText("100 Mbps");
    await expect(kartuNeo).toContainText("Hubungi Sales untuk harga");
    await expect(kartuNeo.getByRole("link", { name: /Langganan via WhatsApp/ })).toHaveCount(0);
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
      const badgeOtt = indikatorBlok.locator("> div > span");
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
      has: page.locator("h3", { hasText: /^Velo\s/ }),
    });
    const daftarBenefitKartu = await kartuVelo
      .locator('ul[class*="daftar-benefit"] li span')
      .allTextContents();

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

  test("harus menampilkan total termasuk PPN 11 persen beserta rincian harga dasar pada katalog dan menjaga Business 20 tanpa harga resmi (F34-C1, F32-C4)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/paket");
    await verifikasiSemuaGambarTampil(page);

    const grupKategori = page.getByRole("group", { name: "Filter kategori paket" });
    await pusatkanDanKlik(grupKategori.getByRole("button", { name: /Internet Only/ }));

    const daftarHargaPaket: ReadonlyArray<[string, string, string, string]> = [
      ["Velo", "Rp250.000", "Rp277.500", "Rp27.500"],
      ["Nexus", "Rp300.000", "Rp333.000", "Rp33.000"],
      ["Prime", "Rp500.000", "Rp555.000", "Rp55.000"],
      ["Wonder", "Rp650.000", "Rp721.500", "Rp71.500"],
      ["Ultra", "Rp850.000", "Rp943.500", "Rp93.500"],
    ];

    const sectionKatalog = page.locator('section[aria-labelledby="judul-daftar-katalog"]');

    const daftarHargaTigaKolom = daftarHargaPaket.map(
      ([nama, hargaSebelum, hargaSesudah]) => [nama, hargaSebelum, hargaSesudah] as const
    );
    await verifikasiHargaKatalog(sectionKatalog, daftarHargaTigaKolom, true);
    await verifikasiHargaKatalog(sectionKatalog, daftarHargaTigaKolom, false);
    for (const [nama, hargaSebelum, hargaSesudah, nominalPpn] of daftarHargaPaket) {
      const kartu = sectionKatalog
        .locator("article")
        .filter({ has: page.locator("h3", { hasText: new RegExp(`^${nama}\\s`) }) });
      await expect(kartu).toContainText("Termasuk PPN 11%");
      await expect(kartu).toContainText(
        `Harga dasar ${hargaSebelum} + PPN 11% (${nominalPpn}) = ${hargaSesudah}/bulan`
      );
    }

    await pusatkanDanKlik(grupKategori.getByRole("button", { name: /Business/ }));

    const kartuBusiness20 = sectionKatalog
      .locator("article")
      .filter({ has: page.locator("h3", { hasText: /^Business 20\s/ }) });
    await expect(kartuBusiness20).toContainText("Hubungi Sales untuk harga");
    await expect(kartuBusiness20).not.toContainText("Rp0");
    const tautanWaBusiness20 = kartuBusiness20.getByRole("link", { name: "Tanya via WhatsApp" });
    await expect(tautanWaBusiness20).toHaveAttribute("rel", "noopener noreferrer");
    expect(bacaTeksWhatsApp(await tautanWaBusiness20.getAttribute("href"))).toContain(
      "Business 20"
    );

    await page.goto("/bisnis");
    const kartuBisnis = page
      .locator("article")
      .filter({ has: page.locator("h3", { hasText: /^Business 20\s/ }) });
    await expect(kartuBisnis).toContainText("Hubungi Sales untuk harga");
    await expect(kartuBisnis).not.toContainText("Rp0");
    await verifikasiSemuaGambarTampil(page);

    await page.goto("/paket/business-20");
    await expect(page.locator("body")).toContainText("Hubungi Sales untuk harga");
    await expect(page.locator("body")).not.toContainText(/Rp\s?0|NaN|null/);

    expect(ambilError()).toEqual([]);
  });

  test("harus menghitung subtotal PPN estimator, aturan Air serta MyGamer, dan menyusun tautan WhatsApp Sales langsung ter-decode ketika paket serta add-on dipilih (F34-C2, F34-C3)", async ({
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

    const tautanWa = sectionEstimator.getByRole("link", {
      name: "Langganan via WhatsApp",
      exact: true,
    });
    await expect(tautanWa).toHaveAttribute("target", "_blank");
    await expect(tautanWa).toHaveAttribute("rel", "noopener noreferrer");
    await expect(page.locator("#konten-utama form")).toHaveCount(0);
    const teksWa = bacaTeksWhatsApp(await tautanWa.getAttribute("href"));
    expect(teksWa).toContain("Nexus · Internet Only");
    expect(teksWa).toContain("Vidio Platinum");
    expect(teksWa).toContain(
      "Total termasuk PPN 11%: Rp371.850/bulan (subtotal sebelum PPN Rp335.000 + PPN Rp36.850)"
    );

    expect(ambilError()).toEqual([]);
  });

  test("harus menampilkan 2 sampai 3 rekomendasi kuis beserta perhitungan PPN terurut dan saran zero-match ketika kriteria dipilih (F35-C1)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/paket");

    await pusatkanDanKlik(
      page.getByRole("button", { name: /Bantu Pilih Paket — Rekomendasi Cepat 3 Langkah/ })
    );
    const panelKuis = page.locator('section[aria-labelledby="judul-kuis-paket"]');
    await pusatkanDanKlik(panelKuis.getByRole("button", { name: /1–5 perangkat/ }));
    await pusatkanDanKlik(panelKuis.getByRole("button", { name: /Streaming OTT/ }));
    await pusatkanDanKlik(panelKuis.getByRole("button", { name: /Maks\. Rp400\.000/ }));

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
      const cocokEstimasi = teksEstimasi.match(/Total termasuk PPN 11%:\s*Rp([0-9.]+)/i);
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
    await pusatkanDanKlik(panelKuis.getByRole("button", { name: /Maks\. Rp50\.000/ }));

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
    await expect(kartuKatalog.first().locator("h3")).toContainText("Velo");
    await expect(kartuKatalog.last().locator("h3")).toContainText("Neo");
    await expect(kartuKatalog.last()).toContainText("Hubungi Sales");

    await page.reload();
    await expect(grupKategori.getByRole("button", { name: /Internet Only/ })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(selectSort).toHaveValue("termurah");
    await expect(kartuKatalog.last().locator("h3")).toContainText("Neo");

    await selectSort.selectOption("termahal");
    await expect(page).toHaveURL(/sort=termahal/);
    await expect(kartuKatalog.first().locator("h3")).toContainText("Ultra");
    await expect(kartuKatalog.last().locator("h3")).toContainText("Neo");
    await expect(kartuKatalog.last()).toContainText("Hubungi Sales");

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
        .getByRole("button", { name: "500-599", exact: true })
    );
    await expect(kartuChannel).toHaveCount(12);
    await expect(sectionDirektori).toContainText("Menampilkan 12 dari 25 channel TV");

    await verifikasiSemuaGambarTampil(page);
    expect(ambilError()).toEqual([]);
  });
});
