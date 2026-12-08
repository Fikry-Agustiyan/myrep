import { expect, test } from "@playwright/test";
import {
  bacaTeksWhatsApp,
  pantauErrorHalaman,
  pusatkanDanKlik,
  verifikasiSemuaGambarTampil,
} from "./helper-publik";

interface PaketApiCekLokasi {
  kategori: string;
  nama: string;
}

interface ResponsApiCekLokasi {
  status: string;
  pesan: string;
  daftarPaket: PaketApiCekLokasi[];
}

const KASUS_API_LOKASI: ReadonlyArray<{
  kueri: string;
  status: string;
  adaFiber: boolean;
  adaAir: boolean;
  wajibPaket: boolean;
}> = [
  {
    kueri: "Jakarta Selatan",
    status: "terjangkau",
    adaFiber: true,
    adaAir: false,
    wajibPaket: true,
  },
  {
    kueri: "Medan",
    status: "terjangkau",
    adaFiber: true,
    adaAir: true,
    wajibPaket: true,
  },
  {
    kueri: "Batam",
    status: "terjangkau",
    adaFiber: true,
    adaAir: true,
    wajibPaket: true,
  },
  {
    kueri: "Kupang",
    status: "belum_terjangkau_air",
    adaFiber: false,
    adaAir: true,
    wajibPaket: true,
  },
  {
    kueri: "Jayapura",
    status: "belum_terjangkau",
    adaFiber: false,
    adaAir: false,
    wajibPaket: false,
  },
];

const KASUS_UI_CEK_CEPAT: ReadonlyArray<{
  kueri: string;
  teksWajib: readonly string[];
  kosongKartu: boolean;
}> = [
  {
    kueri: "Jakarta Selatan",
    teksWajib: [
      "Lokasi Anda terjangkau jaringan MyRepublic.",
      "Mencakup layanan internet Fiber MyRepublic.",
    ],
    kosongKartu: false,
  },
  {
    kueri: "Batam",
    teksWajib: ["Mencakup paket Fiber maupun MyRepublic Air.", "Air100 Hemat"],
    kosongKartu: false,
  },
  {
    kueri: "Kupang",
    teksWajib: [
      "Tersedia MyRepublic Air",
      "Lokasi belum terjangkau jaringan Fiber",
      "Paket MyRepublic Air Tersedia",
    ],
    kosongKartu: false,
  },
  {
    kueri: "Jayapura",
    teksWajib: ["Perlu Konfirmasi Sales", "belum terjangkau jaringan Fiber maupun MyRepublic Air"],
    kosongKartu: true,
  },
];

test.describe("Cek Lokasi, Formulir Pendaftaran, Pengaduan, dan SEO/Header", () => {
  test("harus membedakan cakupan 5 kota uji pada API serta dropdown berjenjang dan input manual ketika /cek-lokasi digunakan (F14-C1, F14-C2, F32-C4)", async ({
    page,
    request,
  }) => {
    for (const kasus of KASUS_API_LOKASI) {
      const respon = await request.get(`/api/cek-lokasi?q=${encodeURIComponent(kasus.kueri)}`);
      expect(respon.status()).toBe(200);
      const data = (await respon.json()) as ResponsApiCekLokasi;
      expect(data.status).toBe(kasus.status);
      expect(data.daftarPaket.some((item) => item.kategori === "internet_only")).toBe(
        kasus.adaFiber
      );
      expect(data.daftarPaket.some((item) => item.kategori === "myrepublic_air")).toBe(
        kasus.adaAir
      );
      if (kasus.wajibPaket) {
        expect(data.daftarPaket.length).toBeGreaterThan(0);
      } else {
        expect(data.daftarPaket).toEqual([]);
      }
    }

    const ambilError = pantauErrorHalaman(page);
    await page.goto("/cek-lokasi");

    const kontenUtama = page.locator("#konten-utama");
    await expect(kontenUtama).toContainText("64 kota dan 98 kabupaten, total 162");
    await expect(kontenUtama).toContainText("34 provinsi");

    const selectProvinsi = page.locator("#pilih-provinsi");
    await expect(selectProvinsi.locator("option")).toHaveCount(35);

    await selectProvinsi.selectOption({ label: "DKI JAKARTA" });
    const selectKota = page.locator("#pilih-kota");
    await selectKota.selectOption({ label: "Jakarta Selatan" });
    const selectKecamatan = page.locator("#pilih-kecamatan");
    const daftarOpsiKecamatan = await selectKecamatan.locator("option").allTextContents();
    expect(daftarOpsiKecamatan).toContain("Cilandak");
    expect(daftarOpsiKecamatan).toContain("Kebayoran Baru");
    expect(daftarOpsiKecamatan).toContain("Tebet");
    await selectKecamatan.selectOption({ label: "Tebet" });
    await pusatkanDanKlik(page.getByRole("button", { name: "Periksa Cakupan Wilayah" }));

    const sectionHasil = page.locator('section[aria-labelledby="judul-hasil-cakupan"]');
    await expect(sectionHasil).toContainText("Lokasi Anda terjangkau jaringan MyRepublic.");
    await expect(sectionHasil).toContainText("Tebet, Jakarta Selatan, DKI JAKARTA");

    await selectProvinsi.selectOption({ label: "ACEH" });
    const inputKotaManual = page.locator("#input-kota-manual");
    await expect(inputKotaManual).toBeVisible();
    await expect(inputKotaManual).toBeEnabled();

    await selectProvinsi.selectOption({ label: "DKI JAKARTA" });
    await selectKota.selectOption("__lainnya__");
    await expect(inputKotaManual).toBeVisible();
    await expect(inputKotaManual).toBeEnabled();

    await selectKota.selectOption({ label: "Jakarta Barat" });
    const inputAlamatManual = page.locator("#input-alamat-manual");
    await expect(inputAlamatManual).toBeVisible();
    await expect(inputAlamatManual).toBeEnabled();

    const inputCepat = page.locator("#cari-lokasi-cepat");
    const tombolCek = page.getByRole("button", { name: "Cek Lokasi" });

    for (const kasus of KASUS_UI_CEK_CEPAT) {
      await inputCepat.fill(kasus.kueri);
      const responUi = page.waitForResponse(
        (respon) =>
          respon.url().includes(`/api/cek-lokasi?q=${encodeURIComponent(kasus.kueri)}`) &&
          respon.status() === 200
      );
      await pusatkanDanKlik(tombolCek);
      await responUi;

      for (const teks of kasus.teksWajib) {
        await expect(sectionHasil).toContainText(teks);
      }
      if (kasus.kosongKartu) {
        await expect(sectionHasil.locator("article")).toHaveCount(0);
      }
      await expect(inputCepat).toBeEnabled();
    }

    await page.goto("/cek-lokasi?q=Jakarta%20Selatan");
    await expect(sectionHasil).toContainText("Lokasi Anda terjangkau jaringan MyRepublic.");

    await verifikasiSemuaGambarTampil(page);
    expect(ambilError()).toEqual([]);
  });

  test("harus memvalidasi field wajib, email/HP invalid, menjaga nilai saat kembali, prefill katalog, dan menyusun tautan WhatsApp ter-decode ketika formulir daftar diisi (F13-C1, F13-C2, F13-C3, F13-C4, F18-C1, F18-C2, F32-C4)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    page.on("popup", (popup) => {
      void popup.close().catch(() => undefined);
    });

    await page.goto("/paket");
    const grupKategori = page.getByRole("group", { name: "Filter kategori paket" });
    await pusatkanDanKlik(grupKategori.getByRole("button", { name: /Internet Only/ }));
    const kartuVelo = page
      .locator('section[aria-labelledby="judul-daftar-katalog"] article')
      .filter({ has: page.locator("h3", { hasText: /^Velo$/ }) });
    await pusatkanDanKlik(kartuVelo.getByRole("link", { name: "Langganan Sekarang" }));
    await expect(page).toHaveURL(/\/daftar\?paket=velo-internet-only$/, {
      timeout: 15000,
    });

    await verifikasiSemuaGambarTampil(page);

    const form = page.locator("form");
    await expect(
      form.locator(
        'input[name*="nik" i], input[name*="ktp" i], input[name*="card" i], input[name*="kartu" i]'
      )
    ).toHaveCount(0);

    await pusatkanDanKlik(page.getByRole("button", { name: "Lanjut ke Langkah 2" }));
    await expect(page.locator("#error-daftar-nama")).toContainText("NAMA_WAJIB_DIISI");
    await expect(page.locator("#error-daftar-telepon")).toContainText("TELEPON_TIDAK_VALID");
    await expect(page.locator("#error-daftar-email")).toContainText("EMAIL_TIDAK_VALID");

    await page.locator("#daftar-nama").fill("Budi Santoso");
    await page.locator("#daftar-telepon").fill("02112345");
    await page.locator("#daftar-email").fill("budi-tanpa-domain");
    await pusatkanDanKlik(page.getByRole("button", { name: "Lanjut ke Langkah 2" }));
    await expect(page.locator("#error-daftar-telepon")).toContainText("TELEPON_TIDAK_VALID");
    await expect(page.locator("#error-daftar-email")).toContainText("EMAIL_TIDAK_VALID");

    await page.locator("#daftar-telepon").fill("081234567890");
    await page.locator("#daftar-email").fill("budi@contoh.co.id");
    await pusatkanDanKlik(page.getByRole("button", { name: "Lanjut ke Langkah 2" }));

    await expect(form).not.toContainText(/\b(NIK|KTP|Kartu Kredit|CVV)\b/i);
    await expect(page.locator("#daftar-paket")).toHaveValue("velo-internet-only");

    await pusatkanDanKlik(page.getByRole("button", { name: "Kembali ke Langkah 1" }));
    await expect(page.locator("#daftar-nama")).toHaveValue("Budi Santoso");
    await expect(page.locator("#daftar-telepon")).toHaveValue("081234567890");
    await expect(page.locator("#daftar-email")).toHaveValue("budi@contoh.co.id");

    await pusatkanDanKlik(page.getByRole("button", { name: "Lanjut ke Langkah 2" }));

    await page.locator("#daftar-paket").selectOption("");
    await pusatkanDanKlik(page.getByRole("button", { name: "Lanjut ke Ringkasan" }));
    await expect(page.locator("#error-daftar-alamat")).toContainText("ALAMAT_WAJIB_DIISI");
    await expect(page.locator("#error-daftar-paket")).toContainText("PAKET_WAJIB_DIPILIH");

    await page.locator("#daftar-alamat").fill("Jl. Kemang Raya No. 12, Jakarta Selatan");
    await page.locator("#daftar-paket").selectOption("velo-internet-only");
    await pusatkanDanKlik(page.getByRole("button", { name: "Lanjut ke Ringkasan" }));

    const tautanPrivasi = form.getByRole("link", { name: "Kebijakan Privasi" });
    await expect(tautanPrivasi).toHaveAttribute("href", "/kebijakan-privasi");

    const tombolKirim = page.getByRole("button", {
      name: "Kirim & Chat Sales via WhatsApp",
    });
    await pusatkanDanKlik(tombolKirim);
    await expect(page.locator("#daftar-persetujuan-privasi-error")).toContainText(
      "PERSETUJUAN_PRIVASI_WAJIB"
    );
    await expect(
      page.getByRole("heading", {
        name: "Percakapan WhatsApp Sales Telah Disiapkan",
      })
    ).toHaveCount(0);

    const checkboxPdp = page.locator("#daftar-persetujuan-privasi");
    await checkboxPdp.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await checkboxPdp.check();
    await pusatkanDanKlik(tombolKirim);

    const kartuKonfirmasi = page.locator('section[role="status"]', {
      hasText: "Percakapan WhatsApp Sales Telah Disiapkan",
    });
    await expect(kartuKonfirmasi).toBeVisible();
    const tautanWa = kartuKonfirmasi.getByRole("link", {
      name: "Buka WhatsApp Sales Sekarang",
    });
    await expect(tautanWa).toHaveAttribute("rel", "noopener noreferrer");

    const teksWa = bacaTeksWhatsApp(await tautanWa.getAttribute("href"));
    expect(teksWa).toContain("Nama: Budi Santoso");
    expect(teksWa).toContain("No. HP: 081234567890");
    expect(teksWa).toContain("Email: budi@contoh.co.id");
    expect(teksWa).toContain("Alamat Lengkap: Jl. Kemang Raya No. 12, Jakarta Selatan");
    expect(teksWa).toContain("Paket Dipilih: Velo · Internet Only (150 Mbps)");
    expect(teksWa).toContain("Estimasi Total/Bulan (termasuk PPN 11%): Rp277.500");

    expect(ambilError()).toEqual([]);
  });

  test("harus menampilkan profil tentang kami, speed test tanpa angka buatan, cabang Batam, dan tautan WhatsApp pengaduan ter-decode ketika halaman layanan dibuka dan dikirim (F33-C1, F33-C2)", async ({
    page,
  }) => {
    const ambilError = pantauErrorHalaman(page);
    page.on("popup", (popup) => {
      void popup.close().catch(() => undefined);
    });

    await page.goto("/tentang-kami");
    const kontenTentang = page.locator("#konten-utama");
    await expect(kontenTentang).toContainText("PT Eka Mas Republik");
    await expect(kontenTentang).toContainText("2015");
    await expect(kontenTentang).toContainText("2.000.000+ pelanggan");
    await expect(kontenTentang).toContainText("162 kota/kabupaten");

    await page.goto("/speed-test");
    const kontenSpeedTest = page.locator("#konten-utama");
    await expect(kontenSpeedTest).toContainText("Panduan Uji Kecepatan Jaringan Fiber");
    await expect(kontenSpeedTest).toContainText("4 Langkah Persiapan Pengukuran Akurat");
    const linkSpeedtestNet = kontenSpeedTest.locator('a[href="https://www.speedtest.net/"]');
    const linkFastCom = kontenSpeedTest.locator('a[href="https://fast.com/"]');
    await expect(linkSpeedtestNet).toHaveAttribute("rel", "noopener noreferrer");
    await expect(linkFastCom).toHaveAttribute("rel", "noopener noreferrer");
    const teksSpeedTest = await kontenSpeedTest.innerText();
    expect(teksSpeedTest).not.toMatch(/\b\d+\s*(mbps|gbps|ms)\b/i);

    await page.goto("/cabang");
    const kontenCabang = page.locator("#konten-utama");
    await expect(kontenCabang).toContainText("Kantor Cabang MyRepublic Batam");
    await expect(kontenCabang).toContainText("Batam");

    await page.goto("/pengaduan");
    const kontenPengaduan = page.locator("#konten-utama");
    await expect(kontenPengaduan).toContainText("1500-818");

    await page.locator("#pengaduan-nama").fill("Siti Aminah");
    await page.locator("#pengaduan-telepon").fill("081298765432");
    await page.locator("#pengaduan-kategori").selectOption("Gangguan Koneksi Internet");
    await page.locator("#pengaduan-detail").fill("Lampu LOS berkedip merah sejak pukul 09.00 WIB.");

    const tombolKirimPengaduan = page.getByRole("button", {
      name: "Kirim Pengaduan via WhatsApp",
    });
    await pusatkanDanKlik(tombolKirimPengaduan);
    await expect(page.locator("#pengaduan-persetujuan-privasi-error")).toContainText(
      "PERSETUJUAN_PRIVASI_WAJIB"
    );

    const checkboxPdpPengaduan = page.locator("#pengaduan-persetujuan-privasi");
    await checkboxPdpPengaduan.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await checkboxPdpPengaduan.check();
    await pusatkanDanKlik(tombolKirimPengaduan);

    const konfirmasiPengaduan = page.locator('section[role="status"]', {
      hasText: "Pengaduan Siap Dikirim via WhatsApp",
    });
    await expect(konfirmasiPengaduan).toBeVisible();
    await expect(konfirmasiPengaduan).toContainText(
      "Pengaduan Anda telah diteruskan ke WhatsApp resmi MyRepublic. Tim layanan pelanggan akan segera menindaklanjuti atau hubungi Call Center 1500-818."
    );
    const tautanWaPengaduan = konfirmasiPengaduan.getByRole("link", {
      name: "Buka WhatsApp Layanan Pelanggan",
    });
    await expect(tautanWaPengaduan).toHaveAttribute("rel", "noopener noreferrer");
    const teksWaPengaduan = bacaTeksWhatsApp(await tautanWaPengaduan.getAttribute("href"));
    expect(teksWaPengaduan).toContain("Siti Aminah");
    expect(teksWaPengaduan).toContain("081298765432");
    expect(teksWaPengaduan).toContain("Gangguan Koneksi Internet");
    expect(teksWaPengaduan).toContain("Lampu LOS berkedip merah sejak pukul 09.00 WIB.");

    expect(ambilError()).toEqual([]);
  });

  test("harus menyajikan robots.txt, sitemap.xml internal, JSON-LD FAQPage, header keamanan, dan X-Robots-Tag noindex ketika rute SEO serta API diminta (F32-C1, F37-C4)", async ({
    page,
    request,
  }) => {
    const responRobots = await request.get("/robots.txt");
    expect(responRobots.status()).toBe(200);
    const teksRobots = await responRobots.text();
    expect(teksRobots).toMatch(/User-Agent:\s*\*/i);
    expect(teksRobots).toMatch(/Allow:\s*\//i);
    expect(teksRobots).toMatch(/Sitemap:\s*https?:\/\/.+\/sitemap\.xml/i);

    const responSitemap = await request.get("/sitemap.xml");
    expect(responSitemap.status()).toBe(200);
    const xmlSitemap = await responSitemap.text();
    const daftarLoc = Array.from(xmlSitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (hasil) => hasil[1]);
    expect(daftarLoc.length).toBeGreaterThan(0);

    const originSitus = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://www.myrepublic.co.id")
      .origin;
    for (const urlLoc of daftarLoc) {
      expect(new URL(urlLoc).origin).toBe(originSitus);
      expect(urlLoc).not.toMatch(/\/(pers|blog)\//);
    }
    expect(daftarLoc.some((urlLoc) => urlLoc.includes("/paket/"))).toBe(true);
    expect(daftarLoc.some((urlLoc) => urlLoc.includes("/promo/"))).toBe(true);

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

    const responAdminLogin = await request.get("/admin/login");
    expect(responAdminLogin.status()).toBe(200);
    expect(responAdminLogin.headers()["x-robots-tag"]).toBe("noindex, nofollow");

    const responApiLokasi = await request.get("/api/cek-lokasi?q=Jakarta%20Selatan");
    expect(responApiLokasi.status()).toBe(200);
    expect(responApiLokasi.headers()["x-robots-tag"]).toBe("noindex, nofollow");

    expect(ambilError()).toEqual([]);
  });
});
