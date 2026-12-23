import { eq } from "drizzle-orm";
import { buatKlienSkrip } from "../../db/klien-skrip";
import { paket, promo } from "../../db/schema";
import { getEnvAdminAwal } from "../../src/lib/env-skrip";
import { expect, test } from "./fixture";
import { keluarAdminDiBrowser, loginAdminDiBrowser } from "./helper-admin";
import { isEnvMutasiE2eAdminLokal, pastikanEnvMutasiE2eAdminLokal } from "./helper-supabase-lokal";
import {
  bacaTeksWhatsApp,
  pantauErrorHalaman,
  pusatkanDanKlik,
  verifikasiDaftarKartuPaket,
  verifikasiSemuaGambarTampil,
  verifikasiTanpaOverflowHorizontal,
} from "./helper-publik";

const TESTIMONI_MYGAMER: ReadonlyArray<{
  nama: string;
  segmen: string;
  teks: string;
}> = [
  {
    nama: "Achmad Abrar",
    segmen: "Gamers Console",
    teks: "Buat main di PS 5 oke banget tanpa lag dan ping tinggi. Lancar terus buat main gamenya tanpa kendala.",
  },
  {
    nama: "Patria",
    segmen: "Gamers Mobile",
    teks: "Ga pernah putus sama tiba tiba keluar game gara gara pakai MyRepublic. Buat main game di smartphone atau tablet aman jaya.",
  },
  {
    nama: "Gilang Ainan",
    segmen: "Gamers PC",
    teks: "Buat main game PC bareng keluarga enak banget, tanpa lag dan putus ditengah game.",
  },
  {
    nama: "Chrisna",
    segmen: "Gamers Mobile",
    teks: "Gue ngerasa MyRepublic enak buat internetan pakai laptop maupun gaming.",
  },
  {
    nama: "Cantika Devi",
    segmen: "Gamers PC",
    teks: "Cocok MyRepublic enak buat internetan pakai apalagi di PC buat main dota.",
  },
];

const ARTIKEL_BERITA_RESMI = [
  "MyRepublic Indonesia Kembali Diakui sebagai Jaringan Terbaik dan Tercepat di Indonesia dari Ookla",
  "Cara Cek Jaringan dan Restart Modem Mandiri Hanya 1 Menit",
  "MyRepublic vs IndiHome vs Biznet 2026: Perbandingan Harga, Kecepatan & FUP",
  "WiFi Murah 2026: Internet 100 Mbps Mulai Rp100 Ribu",
  "Cara Pasang WiFi MyRepublic: Internet Cepat Tanpa Ribet Mulai 100 Ribuan",
] as const;

test.describe("Halaman Kategori, Layanan, Berita, FAQ, dan Smoke Rute Publik", () => {
  test("harus menampilkan 4 paket MyGamer berkecepatan serta harga resmi, IP Public Static, dan 5 testimoni utuh tanpa overflow di mobile-360 ketika /mygamer dibuka (F6-C1, F6-C2, F16-C2)", async ({
    page,
  }, testInfo) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/mygamer");

    const sectionPaket = page.locator('section[aria-labelledby="judul-paket-mygamer"]');
    const kartuPaket = sectionPaket.locator("article");
    await expect(kartuPaket).toHaveCount(4);

    await verifikasiDaftarKartuPaket(sectionPaket, [
      ["Silver", "250 Mbps", "Rp400.000"],
      ["Gold", "500 Mbps", "Rp550.000"],
      ["Diamond", "750 Mbps", "Rp700.000"],
      ["Platinum", "1 Gbps", "Rp900.000"],
    ]);

    for (const nama of ["Silver", "Gold", "Diamond", "Platinum"]) {
      const kartu = kartuPaket.filter({
        has: page.locator("h3", { hasText: new RegExp(`^${nama}$`) }),
      });
      await expect(kartu).toBeVisible();
      await expect(kartu).toContainText("IP Public Static");
    }

    const sectionTestimoni = page.locator('section[aria-labelledby="judul-testimoni-mygamer"]');
    const kartuTestimoni = sectionTestimoni.locator("article");
    await expect(kartuTestimoni).toHaveCount(5);

    for (const item of TESTIMONI_MYGAMER) {
      const kartu = kartuTestimoni.filter({
        has: page.locator("h3", { hasText: new RegExp(`^${item.nama}$`) }),
      });
      await expect(kartu).toContainText(item.segmen);
      await expect(kartu).toContainText(item.teks);
    }

    if (testInfo.project.name === "mobile-360") {
      await verifikasiTanpaOverflowHorizontal(page);
      for (let indeks = 0; indeks < 5; indeks += 1) {
        const kartu = kartuTestimoni.nth(indeks);
        const kotak = await kartu.boundingBox();
        expect(kotak).not.toBeNull();
        if (kotak) {
          expect(kotak.width).toBeLessThanOrEqual(360);
        }
        const infoTeks = await kartu.locator("blockquote").evaluate((el) => ({
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
        }));
        expect(infoTeks.scrollWidth).toBeLessThanOrEqual(infoTeks.clientWidth);
      }
    }

    await verifikasiSemuaGambarTampil(page);
    expect(ambilError()).toEqual([]);
  });

  test("harus menampilkan 3 paket MyRepublic Air 100 Mbps beserta wilayah jangkauan dan harga modem Rp850.000 ketika /air dibuka (F7-C1, F7-C2)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/air");

    const sectionPaketAir = page.locator('section[aria-labelledby="judul-paket-air"]');
    const kartuAir = sectionPaketAir.locator("article");
    await expect(kartuAir).toHaveCount(3);

    const daftarAir: ReadonlyArray<[string, string, string]> = [
      ["Air100 Hemat", "27 TV Channel", "Rp100.000"],
      ["Air100 Keluarga", "44 TV Channel", "Rp120.000"],
      ["Air100 Prima", "63 TV Channel", "Rp130.000"],
    ];

    for (const [nama, channel, harga] of daftarAir) {
      const kartu = kartuAir.filter({
        has: page.locator("h3", { hasText: new RegExp(`^${nama}$`) }),
      });
      await expect(kartu).toContainText("100 Mbps");
      await expect(kartu).toContainText(channel);
      await expect(kartu).toContainText(harga);
    }

    const sectionWilayah = page.locator('section[aria-labelledby="judul-wilayah-air"]');
    for (const wilayah of ["Sumatra", "Kalimantan", "Sulawesi", "Bali", "Nusa Tenggara"]) {
      await expect(sectionWilayah).toContainText(wilayah);
    }

    const sectionDetail = page.locator('section[aria-labelledby="judul-detail-air"]');
    await expect(sectionDetail).toContainText("Rp850.000");

    expect(ambilError()).toEqual([]);
  });

  test("harus menampilkan seluruh 6 paket Business beserta disclaimer PPN resmi dan tautan WhatsApp berisi nama paket ketika /bisnis dibuka (F8-C1, F8-C2)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/bisnis");

    const sectionBisnis = page.locator('section[aria-labelledby="judul-katalog-bisnis"]');
    const kartuBisnis = sectionBisnis.locator("article");
    await expect(kartuBisnis).toHaveCount(6);

    const hargaPaketBisnis: ReadonlyArray<[string, string | null]> = [
      ["Business 20", null],
      ["Business 50", "Rp703.740"],
      ["Business 100", "Rp1.147.740"],
      ["Business 300", "Rp2.479.740"],
      ["BusinessPro 150", "Rp2.479.740"],
      ["BusinessPro 500", "Rp6.697.740"],
    ];

    for (const [nama, hargaTermasukPpn] of hargaPaketBisnis) {
      const kartu = kartuBisnis.filter({
        has: page.locator("h3", { hasText: new RegExp(`^${nama}$`) }),
      });
      if (hargaTermasukPpn === null) {
        await expect(kartu).toContainText("Hubungi Sales untuk harga");
        await expect(kartu).not.toContainText("Rp0");
      } else {
        await expect(kartu).toContainText(hargaTermasukPpn);
        await expect(kartu).toContainText("Termasuk PPN 11%");
      }
      await expect(kartu).not.toContainText("Estimasi harga");
      const tautanHubungiSales = kartu.getByRole("link", {
        name: "Tanya via WhatsApp",
      });
      await expect(tautanHubungiSales).toHaveAttribute("rel", "noopener noreferrer");
      const teksWa = bacaTeksWhatsApp(await tautanHubungiSales.getAttribute("href"));
      expect(teksWa).toContain(nama);
    }

    expect(ambilError()).toEqual([]);
  });

  test("harus menampilkan 5 add-on perangkat, 10 add-on OTT sesuai seed-data, dan tepat 6 harga coret <del> ketika /addon dibuka (F10-C1, F10-C2)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/addon");

    const sectionPerangkat = page.locator('section[aria-labelledby="judul-addon-perangkat"]');
    const kartuPerangkat = sectionPerangkat.locator("article");
    await expect(kartuPerangkat).toHaveCount(5);

    const daftarPerangkat: ReadonlyArray<[string, string]> = [
      ["Android Entertainment Box", "Rp85.000"],
      ["Router Plus Wi-Fi single band 2,4 GHz", "Rp13.636"],
      ["IP Public Static V4", "Rp50.000"],
      ["Router Pro Wi-Fi dual band 2,4 dan 5 GHz", "Rp40.000"],
      ["Wifi Mesh - Dua Wi-Fi Router", "Rp80.000"],
    ];

    for (const [nama, harga] of daftarPerangkat) {
      const kartu = kartuPerangkat.filter({
        has: page.locator("h3", { hasText: nama }),
      });
      await expect(kartu).toContainText(harga);
    }

    const sectionOtt = page.locator('section[aria-labelledby="judul-addon-ott"]');
    const kartuOtt = sectionOtt.locator("article");
    await expect(kartuOtt).toHaveCount(10);

    const daftarOtt: ReadonlyArray<[string, string]> = [
      ["Vidio Ultimate", "Rp150.000"],
      ["Vidio Platinum Extra", "Rp50.000"],
      ["Vidio Platinum", "Rp35.000"],
      ["Myplay", "Rp20.000"],
      ["Vision+ Premium Ultimate", "Rp59.000"],
      ["Vision+ Premium Movies", "Rp30.000"],
      ["Vision+ Premium Sports", "Rp35.000"],
      ["WeTV VIP", "Rp30.000"],
      ["Bstation / Bilibili", "Rp25.000"],
      ["Genflix", "Rp19.000"],
    ];

    for (const [nama, harga] of daftarOtt) {
      const kartu = kartuOtt.filter({
        has: page.locator("h3", {
          hasText: new RegExp(`^${nama.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`),
        }),
      });
      await expect(kartu).toContainText(harga);
    }

    const elemenCoret = page.locator("del");
    await expect(elemenCoret).toHaveCount(6);
    const teksCoret = (await elemenCoret.allTextContents()).join(" ");
    for (const hargaCoret of [
      "Rp175.000",
      "Rp65.000",
      "Rp45.000",
      "Rp199.000",
      "Rp35.000",
      "Rp40.000",
    ]) {
      expect(teksCoret).toContain(hargaCoret);
    }

    expect(ambilError()).toEqual([]);
  });

  test("harus menampilkan 9 promo bersih dengan GASPOL Berakhir, Air cek periode, dan detail Bebas Buffering ketika /promo dan detailnya dibuka (F11-C1, F11-C2)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/promo");

    const kartuPromo = page.locator("#konten-utama article");
    await expect(kartuPromo).toHaveCount(9);

    const kartuGaspol = kartuPromo.filter({ hasText: "GASPOL 11.11" });
    await expect(kartuGaspol).toContainText("Sampai 30 Nov 2026");
    await expect(kartuGaspol).toContainText("Berakhir");
    await expect(kartuGaspol).not.toContainText(/selisih|dicatat apa adanya|hasil pencarian/i);
    await expect(kartuGaspol).not.toContainText("1 Okt");
    const kartuAir = kartuPromo.filter({ hasText: "Gratis Internet 7 Bulan" });
    await expect(kartuAir).toContainText("Periode belum tercantum");
    await expect(kartuAir).toContainText("Cek Periode");
    await expect(kartuAir).not.toContainText(/hasil pencarian/i);

    await pusatkanDanKlik(page.getByRole("link", { name: /Bebas Buffering/ }).first());
    await expect(page).toHaveURL(/\/promo\/bebas-buffering-400-mbps$/, {
      timeout: 15000,
    });

    const kontenDetail = page.locator("#konten-utama");
    await expect(kontenDetail).toContainText("400 Mbps Hanya 300 Ribu");
    await expect(kontenDetail).toContainText("6 Agt–31 Des 2026");

    await verifikasiSemuaGambarTampil(page);
    expect(ambilError()).toEqual([]);
  });

  test("harus menampilkan FAQ tunggal dengan klik kedua menutup kembali dan tinggi tombol >= 44px di mobile-360 ketika /faq dibuka (F15-C1, F15-C2)", async ({
    page,
  }, testInfo) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/faq");

    const sectionFaq = page.locator('section[aria-labelledby="judul-faq"]');
    const tombolFaq = sectionFaq.locator("button[aria-expanded]");
    const jumlah = await tombolFaq.count();
    expect(jumlah).toBeGreaterThanOrEqual(6);

    await expect(tombolFaq.first()).toContainText(
      "Apakah saya dapat memilih paket internet saja atau paket internet dan TV?"
    );

    await pusatkanDanKlik(tombolFaq.nth(0));
    await expect(tombolFaq.nth(0)).toHaveAttribute("aria-expanded", "true");
    await expect(sectionFaq.locator('button[aria-expanded="true"]')).toHaveCount(1);

    await pusatkanDanKlik(tombolFaq.nth(1));
    await expect(tombolFaq.nth(0)).toHaveAttribute("aria-expanded", "false");
    await expect(tombolFaq.nth(1)).toHaveAttribute("aria-expanded", "true");
    await expect(sectionFaq.locator('button[aria-expanded="true"]')).toHaveCount(1);

    await pusatkanDanKlik(tombolFaq.nth(1));
    await expect(tombolFaq.nth(1)).toHaveAttribute("aria-expanded", "false");
    await expect(sectionFaq.locator('button[aria-expanded="true"]')).toHaveCount(0);

    if (testInfo.project.name === "mobile-360") {
      for (let indeks = 0; indeks < jumlah; indeks += 1) {
        const kotak = await tombolFaq.nth(indeks).boundingBox();
        expect(kotak).not.toBeNull();
        if (kotak) {
          expect(kotak.height).toBeGreaterThanOrEqual(44);
        }
      }
      await verifikasiTanpaOverflowHorizontal(page);
    }

    expect(ambilError()).toEqual([]);
  });

  test("harus menampilkan 5 berita resmi sesuai seed-data dengan tautan myrepublic.co.id dan rel noopener noreferrer ketika /berita dibuka (F16-C1)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    await page.goto("/berita");

    const artikel = page.locator("#konten-utama article");
    await expect(artikel).toHaveCount(5);

    for (let indeks = 0; indeks < ARTIKEL_BERITA_RESMI.length; indeks += 1) {
      const judul = ARTIKEL_BERITA_RESMI[indeks];
      const kartu = artikel.filter({
        has: page.locator("h2", { hasText: judul }),
      });
      await expect(kartu).toHaveCount(1);

      const tautanJudul = kartu.locator("h2 a");
      await expect(tautanJudul).toHaveAttribute("href", /^https:\/\/www\.myrepublic\.co\.id\//);
      await expect(tautanJudul).toHaveAttribute("rel", "noopener noreferrer");

      const tautanBaca = kartu.getByRole("link", { name: "Baca Selengkapnya" });
      await expect(tautanBaca).toHaveAttribute("href", /^https:\/\/www\.myrepublic\.co\.id\//);
      await expect(tautanBaca).toHaveAttribute("rel", "noopener noreferrer");
    }

    await verifikasiSemuaGambarTampil(page);
    expect(ambilError()).toEqual([]);
  });

  test("harus memuat halaman bantuan, kebijakan privasi UU PDP, dan halaman 404 tanpa error runtime ketika rute informasi dan tidak ditemukan diakses (F18-C1, F32-C4)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);

    const responBantuan = await page.goto("/bantuan");
    expect(responBantuan?.status()).toBe(200);
    await expect(page.locator("h1")).toContainText("Pusat Bantuan MyRepublic Indonesia");
    await expect(page.locator("#konten-utama")).toContainText("1500-818");
    await expect(page.locator("#konten-utama")).toContainText("info@myrepublic.co.id");
    await verifikasiTanpaOverflowHorizontal(page);
    await verifikasiSemuaGambarTampil(page);

    const responPrivasi = await page.goto("/kebijakan-privasi");
    expect(responPrivasi?.status()).toBe(200);
    await expect(page.locator("h1")).toContainText("Kebijakan Privasi & Perlindungan Data Pribadi");
    await expect(page.locator("#konten-utama")).toContainText("UU PDP");
    await expect(page.locator("#konten-utama")).toContainText("WhatsApp (Meta)");
    await expect(page.locator("#konten-utama")).toContainText(
      "Tanpa Penyimpanan di Database Situs Web"
    );
    await verifikasiTanpaOverflowHorizontal(page);

    for (const [rute, teks] of [
      ["/promo/bebas-buffering-400-mbps", "400 Mbps Hanya 300 Ribu"],
      ["/paket/velo-internet-only", "Velo"],
    ] as const) {
      const responValid = await page.goto(rute);
      expect(responValid?.status(), rute).toBe(200);
      await expect(page.locator("#konten-utama")).toContainText(teks);
    }

    expect(ambilError()).toEqual([]);

    const daftarPageError: string[] = [];
    page.on("pageerror", (error) => {
      daftarPageError.push(error.message);
    });

    for (const rute of [
      "/promo/promo-tidak-ditemukan-uji",
      "/paket/paket-tidak-ditemukan-uji",
      "/halaman-tidak-ditemukan-uji",
    ]) {
      const respon404 = await page.goto(rute);
      expect(respon404?.status(), rute).toBe(404);
      await expect(page).toHaveTitle("Halaman Tidak Ditemukan | MyRepublic Indonesia");
      await expect(page.locator("h1")).toContainText("Halaman Tidak Ditemukan");
      await expect(page.locator("header")).toHaveCount(1);
      await expect(page.locator("footer")).toHaveCount(1);
      await expect(page.locator("#footer-publik")).toHaveCount(1);
      await expect(page.locator("main")).toHaveCount(1);
      await expect(page.locator("main#konten-utama")).toHaveCount(1);
      await expect(page.getByRole("link", { name: "Kembali ke Beranda" })).toHaveAttribute(
        "href",
        "/"
      );
      await expect(page.getByRole("link", { name: "Lihat Paket" })).toHaveAttribute(
        "href",
        "/paket"
      );
      await verifikasiTanpaOverflowHorizontal(page);
    }
    expect(daftarPageError).toEqual([]);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login\?next=%2Fadmin/);
    await expect(page.locator("#login-admin-email")).toBeVisible();
  });
  test("harus mengembalikan 404 tanpa membocorkan nama ketika slug promo dan paket masih draf di stack lokal", async ({
    page,
  }, testInfo) => {
    test.skip(
      !isEnvMutasiE2eAdminLokal(),
      "Pembuktian slug draf memerlukan stack Supabase dan database lokal yang sama"
    );
    pastikanEnvMutasiE2eAdminLokal();

    const akhiranProyek = testInfo.project.name.replace(/[^a-z0-9]+/g, "-");
    const slugPromoDraf = `promo-draf-404-${akhiranProyek}`;
    const slugPaketDraf = `paket-draf-404-${akhiranProyek}`;
    const namaPromoDraf = `Promo Draf Rahasia 404 ${akhiranProyek}`;
    const namaPaketDraf = `Paket Draf Rahasia 404 ${akhiranProyek}`;
    const { db, tutup } = buatKlienSkrip();

    try {
      await db.delete(promo).where(eq(promo.slug, slugPromoDraf));
      await db.delete(paket).where(eq(paket.slug, slugPaketDraf));
      await db.insert(promo).values({
        slug: slugPromoDraf,
        nama: namaPromoDraf,
        periode: "Periode draf uji",
        deskripsi: "Deskripsi draf yang tidak boleh tampil publik.",
        sumber: "uji-e2e",
        sudahTerbit: false,
      });
      await db.insert(paket).values({
        slug: slugPaketDraf,
        nama: namaPaketDraf,
        kategori: "internet_only",
        kecepatanMbps: 100,
        sumber: "uji-e2e",
        sudahTerbit: false,
      });

      for (const rute of [`/promo/${slugPromoDraf}`, `/paket/${slugPaketDraf}`]) {
        const respon404 = await page.goto(rute);
        expect(respon404?.status(), rute).toBe(404);
        await expect(page).toHaveTitle("Halaman Tidak Ditemukan | MyRepublic Indonesia");
        await expect(page.locator("header")).toHaveCount(1);
        await expect(page.locator("footer")).toHaveCount(1);
        await expect(page.locator("main")).toHaveCount(1);
        await expect(page.locator("body")).not.toContainText(namaPromoDraf);
        await expect(page.locator("body")).not.toContainText(namaPaketDraf);
      }
    } finally {
      try {
        await db.delete(promo).where(eq(promo.slug, slugPromoDraf));
        await db.delete(paket).where(eq(paket.slug, slugPaketDraf));
      } finally {
        await tutup();
      }
    }
  });

  test("harus mempertahankan sesi admin ketika login dan membuka dashboard di stack lokal desktop", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name !== "desktop-1280",
      "Pembuktian sesi admin 404 hanya dijalankan pada desktop-1280"
    );
    test.skip(
      !isEnvMutasiE2eAdminLokal(),
      "Pembuktian sesi admin memerlukan stack Supabase dan database lokal yang sama"
    );
    pastikanEnvMutasiE2eAdminLokal();

    const { ADMIN_AWAL_EMAIL, ADMIN_AWAL_PASSWORD } = getEnvAdminAwal();
    await loginAdminDiBrowser(page, ADMIN_AWAL_EMAIL, ADMIN_AWAL_PASSWORD, "/admin/login");
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("navigation", { name: "Navigasi Admin" })).toBeVisible();
    await keluarAdminDiBrowser(page);
  });
});
