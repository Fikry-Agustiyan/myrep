import { afterEach, describe, expect, it, vi } from "vitest";
import { tanganiErrorDatabaseAdmin } from "@/lib/admin/util-aksi";
import {
  KODE_ERROR,
  PESAN_ERROR,
  buatResponsErrorDariPesan,
  petakanErrorZod,
} from "@/lib/validasi/kode-error";
import {
  FOLDER_MEDIA_RESMI,
  UKURAN_FILE_MAKS_BYTE,
  deteksiTipeGambarMagicBytes,
  petakanEkstensiKeMime,
} from "@/lib/validasi/magic-bytes";
import {
  PETA_REVALIDASI_TAG,
  ambilTagTerkait,
  ambilTargetRevalidasi,
  type TagRevalidasi,
} from "@/lib/validasi/revalidasi-peta";
import {
  buatResponsErrorValidasi,
  parseDaftarBaris,
  petakanErrorSkemaAdmin,
  skemaArtikelAdmin,
  skemaBannerBerandaAdmin,
  skemaPaketAdmin,
  skemaPromoAdmin,
  skemaResetSandiPenggunaAdmin,
  skemaTambahPenggunaAdmin,
  skemaUbahPeranPenggunaAdmin,
} from "@/lib/validasi/skema-admin";
import {
  isTautanTujuanBannerValid,
  isUrlStorageMediaProyek,
  skemaKontakSales,
  validasiNextAdmin,
} from "@/lib/validasi/url-dan-formulir";

describe("deteksiTipeGambarMagicBytes dan validasi media", () => {
  it("harus mendeteksi JPEG ketika magic bytes diawali FF D8 FF", () => {
    const bytesJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    expect(deteksiTipeGambarMagicBytes(bytesJpeg)).toBe("image/jpeg");
  });

  it("harus mendeteksi PNG ketika magic bytes sesuai header PNG", () => {
    const bytesPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    expect(deteksiTipeGambarMagicBytes(bytesPng)).toBe("image/png");
  });

  it("harus mendeteksi WebP ketika magic bytes diawali RIFF dan WEBP", () => {
    const bytesWebp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    expect(deteksiTipeGambarMagicBytes(bytesWebp)).toBe("image/webp");
  });

  it("harus mengembalikan null ketika buffer berupa SVG atau teks biasa", () => {
    const encoder = new TextEncoder();
    const bytesSvg = encoder.encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    const bytesTeks = encoder.encode("Bukan file gambar valid");
    expect(deteksiTipeGambarMagicBytes(bytesSvg)).toBeNull();
    expect(deteksiTipeGambarMagicBytes(bytesTeks)).toBeNull();
  });

  it("harus mengembalikan null ketika buffer kosong, terlalu pendek, atau header RIFF bukan WebP", () => {
    const bytesKosong = new Uint8Array([]);
    const bytesPendek = new Uint8Array([0xff, 0xd8]);
    const bytesWave = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x41, 0x56, 0x45,
    ]);
    expect(deteksiTipeGambarMagicBytes(bytesKosong)).toBeNull();
    expect(deteksiTipeGambarMagicBytes(bytesPendek)).toBeNull();
    expect(deteksiTipeGambarMagicBytes(bytesWave)).toBeNull();
  });

  it("harus memetakan ekstensi resmi dan mengembalikan null ketika ekstensi tidak didukung", () => {
    expect(petakanEkstensiKeMime("jpg")).toBe("image/jpeg");
    expect(petakanEkstensiKeMime(".JPEG")).toBe("image/jpeg");
    expect(petakanEkstensiKeMime("png")).toBe("image/png");
    expect(petakanEkstensiKeMime("webp")).toBe("image/webp");
    expect(petakanEkstensiKeMime("svg")).toBeNull();
    expect(petakanEkstensiKeMime("gif")).toBeNull();
    expect(UKURAN_FILE_MAKS_BYTE).toBe(5 * 1024 * 1024);
    expect(FOLDER_MEDIA_RESMI).toEqual(["promo", "artikel", "channel", "testimoni", "banner"]);
  });
});

describe("ambilTargetRevalidasi dan peta revalidasi tag", () => {
  it("harus menyediakan target revalidasi lengkap ketika memeriksa seluruh tag entitas", () => {
    const semuaTag: TagRevalidasi[] = [
      "paket",
      "promo",
      "banner",
      "channel",
      "area",
      "faq",
      "cabang",
      "artikel",
      "testimoni",
      "addon",
      "kontak-sales",
    ];
    expect(Object.keys(PETA_REVALIDASI_TAG).sort()).toEqual([...semuaTag].sort());
  });

  it("harus mengembalikan path publik paket dan sitemap ketika tag adalah paket", () => {
    expect(ambilTargetRevalidasi("paket")).toEqual([
      { path: "/paket" },
      { path: "/paket/[slug]", type: "page" },
      { path: "/" },
      { path: "/air" },
      { path: "/mygamer" },
      { path: "/bisnis" },
      { path: "/channel-ott" },
      { path: "/cek-lokasi" },
      { path: "/daftar" },
      { path: "/sitemap.xml" },
    ]);
  });

  it("harus mengembalikan path publik promo dan sitemap ketika tag adalah promo", () => {
    expect(ambilTargetRevalidasi("promo")).toEqual([
      { path: "/promo" },
      { path: "/promo/[slug]", type: "page" },
      { path: "/" },
      { path: "/sitemap.xml" },
    ]);
  });

  it("harus mengembalikan beranda ketika tag adalah banner", () => {
    expect(ambilTargetRevalidasi("banner")).toEqual([{ path: "/" }]);
  });

  it("harus mengembalikan path publik yang sesuai ketika tag adalah channel, area, faq, cabang, artikel, testimoni, atau addon", () => {
    expect(ambilTargetRevalidasi("channel")).toEqual([{ path: "/channel-ott" }, { path: "/" }]);
    expect(ambilTargetRevalidasi("area")).toEqual([
      { path: "/cek-lokasi" },
      { path: "/" },
      { path: "/cabang" },
      { path: "/tentang-kami" },
    ]);
    expect(ambilTargetRevalidasi("faq")).toEqual([
      { path: "/faq" },
      { path: "/" },
      { path: "/bantuan" },
    ]);
    expect(ambilTargetRevalidasi("cabang")).toEqual([{ path: "/cabang" }]);
    expect(ambilTargetRevalidasi("artikel")).toEqual([{ path: "/berita" }]);
    expect(ambilTargetRevalidasi("testimoni")).toEqual([{ path: "/mygamer" }]);
    expect(ambilTargetRevalidasi("addon")).toEqual([
      { path: "/addon" },
      { path: "/paket" },
      { path: "/paket/[slug]", type: "page" },
      { path: "/daftar" },
    ]);
  });

  it("harus menginvalidasi cache banner secara terarah ketika promo, paket, atau banner berubah", () => {
    expect(ambilTagTerkait("promo")).toEqual(["promo", "banner"]);
    expect(ambilTagTerkait("paket")).toEqual(["paket", "banner"]);
    expect(ambilTagTerkait("banner")).toEqual(["banner"]);
    expect(ambilTagTerkait("faq")).toEqual(["faq"]);
  });

  it("harus mengembalikan layout root ketika tag adalah kontak-sales", () => {
    expect(ambilTargetRevalidasi("kontak-sales")).toEqual([{ path: "/", type: "layout" }]);
  });
});

describe("isUrlStorageMediaProyek", () => {
  const supabaseUrlAsli = process.env.NEXT_PUBLIC_SUPABASE_URL;

  afterEach(() => {
    if (supabaseUrlAsli === undefined) {
      process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321";
      expect(
        isUrlStorageMediaProyek(
          "http://127.0.0.1:54321/storage/v1/object/public/media/banner/uji.png"
        )
      ).toBe(true);
      expect(
        isUrlStorageMediaProyek(
          "http://127.0.0.1:9999/storage/v1/object/public/media/banner/uji.png"
        )
      ).toBe(false);
      expect(
        isUrlStorageMediaProyek("http://contoh.id/storage/v1/object/public/media/banner/uji.png")
      ).toBe(false);

      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    } else {
      process.env.NEXT_PUBLIC_SUPABASE_URL = supabaseUrlAsli;
    }
  });

  it("harus mengembalikan true ketika URL mengarah ke bucket media proyek Supabase dengan HTTPS", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://proyek-resmi.supabase.co";
    expect(
      isUrlStorageMediaProyek(
        "https://proyek-resmi.supabase.co/storage/v1/object/public/media/promo/banner.webp"
      )
    ).toBe(true);
  });

  it("harus menormalisasi kurung IPv6 ketika validator Storage dan konfigurasi gambar memakai loopback lokal", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://[::1]:54321";
    expect(
      isUrlStorageMediaProyek("http://[::1]:54321/storage/v1/object/public/media/banner/uji.png")
    ).toBe(true);
    expect(
      isUrlStorageMediaProyek("http://[::1]:9999/storage/v1/object/public/media/banner/uji.png")
    ).toBe(false);

    vi.resetModules();
    const konfigurasi = (await import("../../next.config")).default;
    expect(konfigurasi.images?.remotePatterns).toEqual([
      {
        protocol: "http",
        hostname: "::1",
        port: "54321",
        pathname: "/storage/v1/object/public/media/**",
      },
    ]);
    expect(konfigurasi.images?.dangerouslyAllowLocalIP).toBe(true);
  });

  it("harus mengembalikan false ketika hostname berbeda, protokol bukan HTTPS, atau env kosong", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://proyek-resmi.supabase.co";
    expect(
      isUrlStorageMediaProyek(
        "https://proyek-lain.supabase.co/storage/v1/object/public/media/promo/banner.webp"
      )
    ).toBe(false);
    expect(
      isUrlStorageMediaProyek(
        "http://proyek-resmi.supabase.co/storage/v1/object/public/media/promo/banner.webp"
      )
    ).toBe(false);
    expect(
      isUrlStorageMediaProyek(
        "https://proyek-resmi.supabase.co/storage/v1/object/public/lain/banner.webp"
      )
    ).toBe(false);
    expect(isUrlStorageMediaProyek("bukan-url")).toBe(false);

    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    expect(
      isUrlStorageMediaProyek(
        "https://proyek-resmi.supabase.co/storage/v1/object/public/media/promo/banner.webp"
      )
    ).toBe(false);
  });
});

describe("validasiNextAdmin", () => {
  it("harus mempertahankan path admin ketika parameter next sesuai REGEX_NEXT_ADMIN", () => {
    expect(validasiNextAdmin("/admin")).toBe("/admin");
    expect(validasiNextAdmin("/admin/paket")).toBe("/admin/paket");
    expect(validasiNextAdmin("/admin/kontak-sales")).toBe("/admin/kontak-sales");
  });

  it("harus mengembalikan /admin ketika parameter next mengarah ke origin eksternal atau kosong", () => {
    expect(validasiNextAdmin("//evil.com")).toBe("/admin");
    expect(validasiNextAdmin("https://evil.com/admin")).toBe("/admin");
    expect(validasiNextAdmin("/admin?redirect=//evil.com")).toBe("/admin");
    expect(validasiNextAdmin("")).toBe("/admin");
    expect(validasiNextAdmin(null)).toBe("/admin");
  });
});

describe("parseDaftarBaris", () => {
  it("harus memecah baris, memangkas spasi, dan membuang baris kosong ketika menerima teks multibaris", () => {
    expect(
      parseDaftarBaris("  Internet Unlimited \r\n\n  Include Modem \n   \r\nDL & UL 1:1 ")
    ).toEqual(["Internet Unlimited", "Include Modem", "DL & UL 1:1"]);
    expect(parseDaftarBaris("   \n  \r\n ")).toEqual([]);
  });
});

describe("skemaBannerBerandaAdmin dan tautan tujuan banner", () => {
  const bannerDasarValid = {
    slug: "promo-mgm",
    judul: "Promo MGM",
    alt: "Promo MGM",
    gambarUrl:
      "https://sapi.myrepublic.net.id/uploads/MGM_My_rep_HOME_PAGE_WEBSITE_1_c630fad967.jpg",
    tautanTujuan: "https://www.myrepublic.co.id/roketinteman",
    urutan: 1,
    sudahTerbit: true,
  };

  it("harus menerima tujuan internal tersedia dan HTTPS publik ketika banner valid", () => {
    expect(skemaBannerBerandaAdmin.safeParse(bannerDasarValid).success).toBe(true);
    expect(isTautanTujuanBannerValid("/air")).toBe(true);
    expect(isTautanTujuanBannerValid("/mygamer")).toBe(true);
    expect(
      isTautanTujuanBannerValid(
        "/promo/12-12-pesta-promo-internet-berlangganan-3-bulan-bonus-1-bulan"
      )
    ).toBe(true);
    expect(isTautanTujuanBannerValid("/paket/velo")).toBe(true);
  });

  it("harus menolak skrip, data, HTTP, localhost, IP, protocol-relative, admin, dan rute tidak dikenal ketika tujuan tidak aman", () => {
    for (const tautan of [
      "javascript:alert(1)",
      "data:text/html,halo",
      "http://www.myrepublic.co.id/roketinteman",
      "https://localhost/banner",
      "https://127.0.0.1/banner",
      "https://[::1]/banner",
      "//evil.example/banner",
      "/admin",
      "/admin/banner",
      "/halaman-tidak-ada",
      "/promo/Slug_Tidak_Valid",
      "/promo/%2e%2e/admin",
      "https://pengguna:sandi@www.myrepublic.co.id/roketinteman",
    ]) {
      expect(isTautanTujuanBannerValid(tautan), tautan).toBe(false);
    }
  });

  it("harus menolak gambar kosong, urutan tidak positif, dan alt kosong ketika banner tidak lengkap", () => {
    expect(skemaBannerBerandaAdmin.safeParse({ ...bannerDasarValid, gambarUrl: "" }).success).toBe(
      false
    );
    expect(skemaBannerBerandaAdmin.safeParse({ ...bannerDasarValid, urutan: 0 }).success).toBe(
      false
    );
    expect(skemaBannerBerandaAdmin.safeParse({ ...bannerDasarValid, alt: " " }).success).toBe(
      false
    );
  });
});

describe("skemaPaketAdmin", () => {
  const paketDasarValid = {
    slug: "velo-internet-only",
    nama: "Velo",
    kategori: "internet_only" as const,
    subTab: null,
    kecepatanMbps: 150,
    kecepatanBoosterMbps: 350,
    hargaBulananIdr: 250000,
    hargaTermasukPpn: false,
    hargaCoretIdr: null,
    idealPerangkat: "1-8 device",
    maksPerangkat: 8,
    addonGratis: ["vidio-platinum"],
    labelUnggulan: "Terpopuler",
    benefit: ["Internet UNLIMITED Tanpa FUP"],
    catatan: null,
    catatanPublik: "Hanya di area tertentu.",
    sudahTerbit: true,
    sumberSekunder: false,
  };

  it("harus menerima data paket valid dan mengisi default sumber Admin CMS ketika sumber dikosongkan", () => {
    const hasilTanpaSumber = skemaPaketAdmin.safeParse(paketDasarValid);
    expect(hasilTanpaSumber.success).toBe(true);
    if (hasilTanpaSumber.success) {
      expect(hasilTanpaSumber.data.sumber).toBe("Admin CMS");
      expect(hasilTanpaSumber.data.hargaBulananIdr).toBe(250000);
    }

    const hasilHubungiSales = skemaPaketAdmin.safeParse({
      ...paketDasarValid,
      hargaBulananIdr: null,
      sumber: "  ",
    });
    expect(hasilHubungiSales.success).toBe(true);
    if (hasilHubungiSales.success) {
      expect(hasilHubungiSales.data.sumber).toBe("Admin CMS");
      expect(hasilHubungiSales.data.hargaBulananIdr).toBeNull();
    }
  });

  it("harus menolak data paket ketika kategori, slug, kecepatan, harga, atau panjang teks tidak valid", () => {
    expect(
      skemaPaketAdmin.safeParse({ ...paketDasarValid, kategori: "kategori_asing" }).success
    ).toBe(false);
    expect(
      skemaPaketAdmin.safeParse({ ...paketDasarValid, slug: "Slug Tidak Valid!" }).success
    ).toBe(false);
    expect(skemaPaketAdmin.safeParse({ ...paketDasarValid, kecepatanMbps: 0 }).success).toBe(false);
    expect(skemaPaketAdmin.safeParse({ ...paketDasarValid, hargaBulananIdr: -1000 }).success).toBe(
      false
    );

    const terlaluPanjang = skemaPaketAdmin.safeParse({
      ...paketDasarValid,
      nama: "a".repeat(121),
    });
    expect(terlaluPanjang.success).toBe(false);
    if (!terlaluPanjang.success) {
      expect(terlaluPanjang.error.issues[0]?.message).toBe(PESAN_ERROR.TEKS_TERLALU_PANJANG);
    }
  });
});

describe("skemaPromoAdmin", () => {
  const promoDasarValid = {
    slug: "gaspol-11-11",
    nama: "GASPOL 11.11",
    periode: "1-30 Nov 2026",
    periodeMulai: "2026-11-01",
    periodeSelesai: "2026-11-30",
    deskripsi: "Gratis speed booster untuk pelanggan baru.",
    gambarUrl: null,
    catatan: null,
    catatanPublik: "Berlaku untuk paket Fiber tertentu.",
    sumber: "Admin CMS",
    sudahTerbit: true,
  };

  it("harus menerima promo dengan gambarUrl null atau URL HTTPS publik valid ketika semua field sesuai", () => {
    expect(skemaPromoAdmin.safeParse(promoDasarValid).success).toBe(true);
    expect(
      skemaPromoAdmin.safeParse({
        ...promoDasarValid,
        gambarUrl: "https://cdn.myrepublic.co.id/promo/banner-gaspol.webp",
      }).success
    ).toBe(true);
  });

  it("harus menolak promo ketika gambarUrl memakai http, javascript, localhost, atau placeholder image-x.png", () => {
    const daftarUrlBuruk = [
      "http://cdn.example.com/banner.png",
      "javascript:alert(1)",
      "https://localhost/banner.png",
      "https://www.myrepublic.co.id/images/image-x.png",
    ];

    for (const urlBuruk of daftarUrlBuruk) {
      const hasil = skemaPromoAdmin.safeParse({
        ...promoDasarValid,
        gambarUrl: urlBuruk,
      });
      expect(hasil.success).toBe(false);
      if (!hasil.success) {
        expect(hasil.error.issues[0]?.message).toBe(PESAN_ERROR.URL_GAMBAR_TIDAK_VALID);
      }
    }
  });

  it("harus menolak teks internal pada field publik promo ketika admin menyimpan promo", () => {
    for (const [field, perubahan] of [
      ["nama", { nama: "Catatan audit internal" }],
      ["periode", { periode: "Tidak tercantum di hasil pencarian" }],
      ["deskripsi", { deskripsi: "Kartu promo di halaman /promo, kategori Paket." }],
      ["deskripsi", { deskripsi: "Partnership, khusus calon pelanggan." }],
      ["catatanPublik", { catatanPublik: "Catatan audit internal" }],
    ] as const) {
      const hasil = skemaPromoAdmin.safeParse({ ...promoDasarValid, ...perubahan });
      expect(hasil.success).toBe(false);
      if (!hasil.success) {
        expect(hasil.error.issues.map((issue) => issue.path)).toContainEqual([field]);
      }
    }
    expect(
      skemaPromoAdmin.safeParse({
        ...promoDasarValid,
        catatan: "Ada selisih tanggal dan dicatat apa adanya",
      }).success
    ).toBe(true);
  });

  it("harus menolak promo ketika tanggal tidak valid atau periodeSelesai lebih awal dari periodeMulai", () => {
    expect(
      skemaPromoAdmin.safeParse({
        ...promoDasarValid,
        periodeMulai: "2026-02-30",
      }).success
    ).toBe(false);

    expect(
      skemaPromoAdmin.safeParse({
        ...promoDasarValid,
        periodeMulai: "2026-11-15",
        periodeSelesai: "2026-11-01",
      }).success
    ).toBe(false);
  });
});

describe("skemaArtikelAdmin", () => {
  const artikelDasar = {
    slug: "pengakuan-ookla-myrepublic",
    judul: "MyRepublic Kembali Diakui Ookla",
    url: "https://www.myrepublic.co.id/pers/myrepublic-ookla",
    gambarUrl: null,
    sudahTerbit: true,
    sumber: "Admin CMS",
  };

  it("harus menerima URL artikel domain resmi myrepublic.co.id ketika memakai HTTPS", () => {
    expect(skemaArtikelAdmin.safeParse(artikelDasar).success).toBe(true);
    expect(
      skemaArtikelAdmin.safeParse({
        ...artikelDasar,
        url: "https://myrepublic.co.id/blog/tips-wifi",
      }).success
    ).toBe(true);
  });

  it("harus menolak URL artikel ketika memakai domain eksternal atau protokol HTTP", () => {
    const hasilEksternal = skemaArtikelAdmin.safeParse({
      ...artikelDasar,
      url: "https://contoh-eksternal.id/berita",
    });
    expect(hasilEksternal.success).toBe(false);
    if (!hasilEksternal.success) {
      expect(hasilEksternal.error.issues[0]?.message).toBe(PESAN_ERROR.URL_ARTIKEL_TIDAK_VALID);
    }

    const hasilHttp = skemaArtikelAdmin.safeParse({
      ...artikelDasar,
      url: "http://www.myrepublic.co.id/blog/tips-wifi",
    });
    expect(hasilHttp.success).toBe(false);
    if (!hasilHttp.success) {
      expect(hasilHttp.error.issues[0]?.message).toBe(PESAN_ERROR.URL_ARTIKEL_TIDAK_VALID);
    }
  });
});

describe("buatResponsErrorValidasi dan pemetaan error Zod", () => {
  it("harus mengembalikan DATA_TIDAK_VALID dengan pesan standar dan detail spesifik field ketika pesan issue bukan dari PESAN_ERROR", () => {
    const hasil = buatResponsErrorValidasi("Slug paket wajib diisi");
    expect(hasil).toEqual({
      kode: KODE_ERROR.DATA_TIDAK_VALID,
      pesan: PESAN_ERROR.DATA_TIDAK_VALID,
      detail: "Slug paket wajib diisi",
    });
  });

  it("harus mengembalikan kode error sesuai PESAN_ERROR tanpa detail ketika pesan issue cocok dengan PESAN_ERROR", () => {
    const hasilGambar = buatResponsErrorDariPesan(PESAN_ERROR.URL_GAMBAR_TIDAK_VALID);
    expect(hasilGambar).toEqual({
      kode: KODE_ERROR.URL_GAMBAR_TIDAK_VALID,
      pesan: PESAN_ERROR.URL_GAMBAR_TIDAK_VALID,
    });
    expect(hasilGambar.detail).toBeUndefined();

    const hasilUmum = buatResponsErrorValidasi(PESAN_ERROR.DATA_TIDAK_VALID);
    expect(hasilUmum).toEqual({
      kode: KODE_ERROR.DATA_TIDAK_VALID,
      pesan: PESAN_ERROR.DATA_TIDAK_VALID,
    });
    expect(hasilUmum.detail).toBeUndefined();
  });

  it("harus mengembalikan DATA_TIDAK_VALID tanpa detail ketika pesan issue kosong atau undefined", () => {
    expect(buatResponsErrorValidasi()).toEqual({
      kode: KODE_ERROR.DATA_TIDAK_VALID,
      pesan: PESAN_ERROR.DATA_TIDAK_VALID,
    });
    expect(buatResponsErrorDariPesan("   ")).toEqual({
      kode: KODE_ERROR.DATA_TIDAK_VALID,
      pesan: PESAN_ERROR.DATA_TIDAK_VALID,
    });
  });

  it("harus memetakan issue Zod ke error per field dengan pesan standar dan detail field ketika validasi skema gagal", () => {
    const hasilSkema = skemaPromoAdmin.safeParse({
      slug: "Slug Salah!",
      nama: "",
      periode: "Nov 2026",
      periodeMulai: null,
      periodeSelesai: null,
      deskripsi: "Deskripsi promo",
      gambarUrl: "http://tidak-aman.example/banner.png",
      catatan: null,
      catatanPublik: null,
      sumber: "Admin CMS",
      sudahTerbit: false,
    });

    expect(hasilSkema.success).toBe(false);
    if (!hasilSkema.success) {
      const petaAdmin = petakanErrorSkemaAdmin<"slug" | "nama" | "gambarUrl">(
        hasilSkema.error.issues
      );
      const petaUmum = petakanErrorZod<"slug" | "nama" | "gambarUrl">(hasilSkema.error.issues);

      expect(petaAdmin).toEqual(petaUmum);
      expect(petaAdmin.slug).toEqual({
        kode: KODE_ERROR.DATA_TIDAK_VALID,
        pesan: PESAN_ERROR.DATA_TIDAK_VALID,
        detail: "Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung",
      });
      expect(petaAdmin.nama).toEqual({
        kode: KODE_ERROR.DATA_TIDAK_VALID,
        pesan: PESAN_ERROR.DATA_TIDAK_VALID,
        detail: "Nama promo wajib diisi",
      });
      expect(petaAdmin.gambarUrl).toEqual({
        kode: KODE_ERROR.URL_GAMBAR_TIDAK_VALID,
        pesan: PESAN_ERROR.URL_GAMBAR_TIDAK_VALID,
      });
    }
  });
});

describe("tanganiErrorDatabaseAdmin", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("harus mengembalikan kode DATA_SUDAH_ADA ketika kode error Postgres adalah 23505", () => {
    expect(tanganiErrorDatabaseAdmin({ cause: { code: "23505" } }, "ujiDuplikat").kode).toBe(
      KODE_ERROR.DATA_SUDAH_ADA
    );
  });

  it("harus mengembalikan kode DATA_TIDAK_VALID ketika kode error Postgres adalah 23503", () => {
    expect(tanganiErrorDatabaseAdmin({ cause: { code: "23503" } }, "ujiRelasi").kode).toBe(
      KODE_ERROR.DATA_TIDAK_VALID
    );
  });

  it("harus mengembalikan kode KESALAHAN_SERVER ketika error bukan 23505 atau 23503", () => {
    const spyConsole = vi.spyOn(console, "error").mockImplementation(() => {});
    const hasilServer = tanganiErrorDatabaseAdmin(new Error("Koneksi terputus"), "ujiServer");
    expect(hasilServer.kode).toBe(KODE_ERROR.KESALAHAN_SERVER);
    expect(spyConsole).toHaveBeenCalledOnce();
  });
});

describe("skemaTambahPenggunaAdmin, skemaUbahPeranPenggunaAdmin, dan skemaResetSandiPenggunaAdmin", () => {
  const uuidContoh = "550e8400-e29b-41d4-a716-446655440000";

  it("harus menormalisasi email huruf kecil serta menerima kata sandi dan peran valid ketika data tambah pengguna sesuai", () => {
    const hasil = skemaTambahPenggunaAdmin.safeParse({
      email: "  Admin.Baru@MyRepublic.CO.ID  ",
      kataSandi: "SandiAman123!",
      peran: "editor",
    });

    expect(hasil.success).toBe(true);
    if (hasil.success) {
      expect(hasil.data).toEqual({
        email: "admin.baru@myrepublic.co.id",
        kataSandi: "SandiAman123!",
        peran: "editor",
      });
    }
  });

  it("harus menolak tambah pengguna dengan pesan EMAIL_TIDAK_VALID ketika format email salah", () => {
    const hasilEmailSalah = skemaTambahPenggunaAdmin.safeParse({
      email: "bukan-email-valid",
      kataSandi: "SandiAman123!",
      peran: "viewer",
    });

    expect(hasilEmailSalah.success).toBe(false);
    if (!hasilEmailSalah.success) {
      expect(hasilEmailSalah.error.issues[0]?.message).toBe(PESAN_ERROR.EMAIL_TIDAK_VALID);
    }

    const hasilEmailKosong = skemaTambahPenggunaAdmin.safeParse({
      email: "   ",
      kataSandi: "SandiAman123!",
      peran: "viewer",
    });
    expect(hasilEmailKosong.success).toBe(false);
    if (!hasilEmailKosong.success) {
      expect(hasilEmailKosong.error.issues[0]?.message).toBe("Email pengguna wajib diisi");
    }
  });

  it("harus menolak tambah pengguna ketika kata sandi terlalu pendek, melebihi batas, atau peran tidak valid", () => {
    expect(
      skemaTambahPenggunaAdmin.safeParse({
        email: "user@myrepublic.co.id",
        kataSandi: "1234567",
        peran: "viewer",
      }).success
    ).toBe(false);

    const hasilSandiPanjang = skemaTambahPenggunaAdmin.safeParse({
      email: "user@myrepublic.co.id",
      kataSandi: "a".repeat(129),
      peran: "viewer",
    });
    expect(hasilSandiPanjang.success).toBe(false);
    if (!hasilSandiPanjang.success) {
      expect(hasilSandiPanjang.error.issues[0]?.message).toBe(PESAN_ERROR.TEKS_TERLALU_PANJANG);
    }

    expect(
      skemaTambahPenggunaAdmin.safeParse({
        email: "user@myrepublic.co.id",
        kataSandi: "SandiAman123!",
        peran: "superadmin",
      }).success
    ).toBe(false);
  });

  it("harus memvalidasi UUID dan peran ketika mengubah peran pengguna", () => {
    expect(
      skemaUbahPeranPenggunaAdmin.safeParse({
        id: uuidContoh,
        peran: "admin",
      }).success
    ).toBe(true);

    expect(
      skemaUbahPeranPenggunaAdmin.safeParse({
        id: "bukan-uuid",
        peran: "editor",
      }).success
    ).toBe(false);

    expect(
      skemaUbahPeranPenggunaAdmin.safeParse({
        id: uuidContoh,
        peran: "tamu",
      }).success
    ).toBe(false);
  });

  it("harus menerima UUID valid dan menolak ID tidak valid ketika meminta reset sandi pengguna", () => {
    expect(skemaResetSandiPenggunaAdmin.safeParse({ id: uuidContoh }).success).toBe(true);

    const hasilInvalid = skemaResetSandiPenggunaAdmin.safeParse({
      id: "id-tidak-valid",
    });
    expect(hasilInvalid.success).toBe(false);
    if (!hasilInvalid.success) {
      expect(hasilInvalid.error.issues[0]?.message).toBe(PESAN_ERROR.DATA_TIDAK_VALID);
    }
  });
});

describe("skemaKontakSales", () => {
  const kontakDasar = {
    nama_kontak: "Sales & Layanan MyRepublic",
    nomor_wa: "6288981500818",
    pesan_pembuka_umum:
      "Halo Sales MyRepublic, saya ingin bertanya mengenai layanan dan promo internet MyRepublic.",
  };

  it("harus menormalisasi nomor 08... dan +628... menjadi 628... ketika format nomor WhatsApp valid", () => {
    const dariNolDelapan = skemaKontakSales.safeParse({
      ...kontakDasar,
      nomor_wa: "0889-8150-0818",
    });
    expect(dariNolDelapan.success).toBe(true);
    if (dariNolDelapan.success) {
      expect(dariNolDelapan.data.nomor_wa).toBe("6288981500818");
    }

    const dariPlusEnamDua = skemaKontakSales.safeParse({
      ...kontakDasar,
      nomor_wa: "+62 812 3456 7890",
    });
    expect(dariPlusEnamDua.success).toBe(true);
    if (dariPlusEnamDua.success) {
      expect(dariPlusEnamDua.data.nomor_wa).toBe("6281234567890");
    }
  });

  it("harus menolak nomor WhatsApp dengan pesan NOMOR_WA_TIDAK_VALID ketika format nomor tidak sesuai", () => {
    const daftarNomorBuruk = ["12345", "07123456789", "628012345678", "08123", "bukan-nomor", ""];

    for (const nomorBuruk of daftarNomorBuruk) {
      const hasil = skemaKontakSales.safeParse({
        ...kontakDasar,
        nomor_wa: nomorBuruk,
      });
      expect(hasil.success).toBe(false);
      if (!hasil.success) {
        expect(hasil.error.issues[0]?.message).toBe(PESAN_ERROR.NOMOR_WA_TIDAK_VALID);
      }
    }
  });

  it("harus menolak nama kontak atau pesan pembuka kosong ketika field wajib tidak diisi", () => {
    const namaKosong = skemaKontakSales.safeParse({
      ...kontakDasar,
      nama_kontak: "   ",
    });
    expect(namaKosong.success).toBe(false);
    if (!namaKosong.success) {
      expect(namaKosong.error.issues[0]?.message).toBe(PESAN_ERROR.NAMA_WAJIB_DIISI);
    }

    const pesanKosong = skemaKontakSales.safeParse({
      ...kontakDasar,
      pesan_pembuka_umum: "  ",
    });
    expect(pesanKosong.success).toBe(false);
    if (!pesanKosong.success) {
      expect(pesanKosong.error.issues[0]?.message).toBe(PESAN_ERROR.DATA_TIDAK_VALID);
    }
  });
});
