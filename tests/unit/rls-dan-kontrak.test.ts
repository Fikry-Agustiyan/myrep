import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { is, type SQL } from "drizzle-orm";
import { PgTable, getTableConfig, type PgPolicy } from "drizzle-orm/pg-core";
import { anonRole } from "drizzle-orm/supabase";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { cacheTag } from "next/cache";
import * as skema from "@/db/schema";
import { KODE_ERROR, PESAN_ERROR, buatResponsError } from "@/lib/validasi/kode-error";
import { isPromoAktif, isTeksPublikPromoAman } from "@/lib/validasi/promo";
import nextConfig from "../../next.config";

const {
  mockVerifikasiAksesAdmin,
  mockGetDb,
  mockJalankanTransaksiDb,
  mockRevalidasiEntitas,
  mockBuatKlienSupabaseService,
} = vi.hoisted(() => ({
  mockVerifikasiAksesAdmin: vi.fn(),
  mockGetDb: vi.fn(),
  mockJalankanTransaksiDb: vi.fn(),
  mockRevalidasiEntitas: vi.fn(),
  mockBuatKlienSupabaseService: vi.fn(),
}));

vi.mock("@/lib/admin/rbac", () => ({
  verifikasiAksesAdmin: mockVerifikasiAksesAdmin,
}));

vi.mock("@/lib/drizzle", () => ({
  getDb: mockGetDb,
  jalankanTransaksiDb: mockJalankanTransaksiDb,
}));

vi.mock("@/lib/admin/revalidasi", () => ({
  revalidasiEntitas: mockRevalidasiEntitas,
}));

vi.mock("@/lib/supabase/klien-service", () => ({
  buatKlienSupabaseService: mockBuatKlienSupabaseService,
}));

vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
}));

import {
  hapusBannerAdmin,
  pindahBannerAdmin,
  simpanBannerAdmin,
  ubahTerbitBannerAdmin,
} from "@/lib/admin/aksi-banner";
import { simpanKontakSalesAdmin } from "@/lib/admin/aksi-kontak-sales";
import { simpanPaketAdmin } from "@/lib/admin/aksi-paket";
import { ubahPeranPenggunaAdmin } from "@/lib/admin/aksi-pengguna";
import { ambilBannerBerandaTerbit } from "@/lib/katalog/ambil-konten-terbit";

function ambilSemuaTabelSkema(): PgTable[] {
  const daftarNilai: readonly unknown[] = Object.values(skema);
  return daftarNilai.filter((nilai): nilai is PgTable => is(nilai, PgTable));
}

function ambilTeksSql(ekspresi: SQL | undefined): string {
  if (!ekspresi) {
    return "";
  }
  return ekspresi.queryChunks
    .map((chunk) => {
      if (
        typeof chunk === "object" &&
        chunk !== null &&
        "value" in chunk &&
        Array.isArray((chunk as { value: unknown }).value)
      ) {
        return (chunk as { value: string[] }).value.join("");
      }
      return "";
    })
    .join("")
    .trim();
}

function isUntukAnon(policy: PgPolicy): boolean {
  if (policy.to === anonRole) {
    return true;
  }
  if (Array.isArray(policy.to)) {
    return policy.to.includes(anonRole);
  }
  return false;
}

describe("Kontrak seed, skema Drizzle, RLS, header keamanan, dan RBAC Server Action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("harus memuat jumlah data tepat pada ke-10 koleksi ketika membaca data/seed-data.json (F30-C1)", () => {
    const jalurSeed = resolve(process.cwd(), "data/seed-data.json");
    const isiMentah = JSON.parse(readFileSync(jalurSeed, "utf8")) as {
      promo: unknown[];
      paket: Array<{
        slug: string;
        kecepatan_booster_mbps: number | null;
        catatan_publik: string | null;
      }>;
      banner_beranda: Array<{
        slug: string;
        judul: string;
        alt: string;
        gambar_url: string;
        tautan_tujuan: string;
        urutan: number;
        tampil_mulai: string | null;
        tampil_selesai: string | null;
        sudah_terbit: boolean;
      }>;
      addon_perangkat: unknown[];
      addon_ott: unknown[];
      channel_ott: unknown[];
      channel_tv: unknown[];
      faq: unknown[];
      testimoni: unknown[];
      kontak_sales: Record<string, unknown>;
    };

    const ringkasanJumlah = {
      paket: isiMentah.paket.length,
      promo: isiMentah.promo.length,
      banner_beranda: isiMentah.banner_beranda.length,
      addon_perangkat: isiMentah.addon_perangkat.length,
      addon_ott: isiMentah.addon_ott.length,
      channel_ott: isiMentah.channel_ott.length,
      channel_tv: isiMentah.channel_tv.length,
      faq: isiMentah.faq.length,
      testimoni: isiMentah.testimoni.length,
      kontak_sales: isiMentah.kontak_sales ? 1 : 0,
    };

    expect(Object.keys(ringkasanJumlah)).toHaveLength(10);
    expect(ringkasanJumlah).toEqual({
      paket: 44,
      promo: 9,
      banner_beranda: 10,
      addon_perangkat: 5,
      addon_ott: 10,
      channel_ott: 10,
      channel_tv: 145,
      faq: 6,
      testimoni: 5,
      kontak_sales: 1,
    });
    expect(isiMentah.banner_beranda.map((banner) => banner.urutan)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    expect(new Set(isiMentah.banner_beranda.map((banner) => banner.slug)).size).toBe(10);
    expect(isiMentah.banner_beranda.every((banner) => banner.sudah_terbit)).toBe(true);
    expect(
      isiMentah.banner_beranda.every(
        (banner) => banner.alt.length > banner.judul.length && banner.alt !== banner.judul
      )
    ).toBe(true);
    expect(
      isiMentah.banner_beranda.every((banner) => banner.gambar_url.startsWith("https://"))
    ).toBe(true);
    expect(isiMentah.paket.every((paket) => paket.kecepatan_booster_mbps === null)).toBe(true);
    const paketBySlug = new Map(isiMentah.paket.map((paket) => [paket.slug, paket]));
    expect(paketBySlug.get("velo-internet-streaming-galaxy-ultimate")?.catatan_publik).toContain(
      "lebih tinggi dari Nexus Galaxy Ultimate"
    );
    expect(paketBySlug.get("mygamer-diamond")?.catatan_publik).toContain("up to 500 Mbps");
    const bannerDesember = isiMentah.banner_beranda.filter(
      (banner) => banner.slug.includes("12-12") || banner.slug.includes("desember")
    );
    expect(bannerDesember).toHaveLength(4);
    expect(bannerDesember.every((banner) => banner.tampil_selesai === "2026-12-31")).toBe(true);
  });

  test("harus memuat promo Desember banner dan gambar Android Box ketika membaca seed promo", () => {
    const jalurSeed = resolve(process.cwd(), "data/seed-data.json");
    const isiMentah = JSON.parse(readFileSync(jalurSeed, "utf8")) as {
      banner_beranda: Array<{ slug: string; gambar_url: string }>;
      promo: Array<{
        slug: string;
        nama: string;
        deskripsi: string;
        periode: string;
        periode_mulai: string | null;
        periode_selesai: string | null;
        catatan: string | null;
        catatan_publik: string | null;
        gambar_url: string | null;
        sudah_terbit: boolean;
      }>;
    };
    const promoBySlug = new Map(isiMentah.promo.map((item) => [item.slug, item]));
    const harapanPromoDesember = [
      {
        slug: "12-12-pesta-promo-internet-berlangganan-3-bulan-bonus-1-bulan",
        periode: "12–31 Des 2026",
        periodeMulai: "2026-12-12",
        gambarUrl:
          "https://sapi.myrepublic.net.id/uploads/PROMO_12_12_GRATIS_1_BLN_WEB_BANNER_1_f2ddaabfcb.jpg",
      },
      {
        slug: "12-12-pesta-promo-internet-hanya-rp121-226-di-bulan-ke-2",
        periode: "12–31 Des 2026",
        periodeMulai: "2026-12-12",
        gambarUrl:
          "https://sapi.myrepublic.net.id/uploads/PROMO_Rp121_226_WEB_BANNER_21bd2f2147.jpg",
      },
      {
        slug: "road-to-12-12-bayar-3-dapat-4",
        periode: "7–31 Des 2026",
        periodeMulai: "2026-12-07",
        gambarUrl:
          "https://sapi.myrepublic.net.id/uploads/12_12_BAYAR_3_GET_4_WEB_BANNER_238effaee7.jpg",
      },
      {
        slug: "road-to-12-12-bayar-12-dapat-24",
        periode: "7–31 Des 2026",
        periodeMulai: "2026-12-07",
        gambarUrl:
          "https://sapi.myrepublic.net.id/uploads/12_12_BAYAR_12_GET_24_WEB_BANNER_650fda3b1b.jpg",
      },
    ];

    for (const harapan of harapanPromoDesember) {
      const item = promoBySlug.get(harapan.slug);
      expect(item).toMatchObject({
        periode: harapan.periode,
        periode_mulai: harapan.periodeMulai,
        periode_selesai: "2026-12-31",
        gambar_url: harapan.gambarUrl,
        sudah_terbit: true,
      });
      expect(item?.periode).not.toMatch(/audit|konflik|selisih|6–31/i);
      expect(item?.catatan_publik).not.toMatch(/audit|konflik|selisih|6–31/i);
    }

    for (const slug of ["road-to-12-12-bayar-3-dapat-4", "road-to-12-12-bayar-12-dapat-24"]) {
      expect(promoBySlug.get(slug)?.catatan).toContain("6–31 Des 2026");
      expect(promoBySlug.get(slug)?.catatan).toContain("7–31 Des 2026");
    }

    const isiQueryPublik = readFileSync(
      resolve(process.cwd(), "src/lib/katalog/ambil-konten-terbit.ts"),
      "utf8"
    );
    expect(isiQueryPublik).toContain("catatanPublik: promo.catatanPublik");
    expect(isiQueryPublik).not.toContain("catatan: promo.catatan");
    for (const jalurHalamanPromo of [
      "src/components/kartu-promo/kartu-promo.tsx",
      "src/app/(public)/promo/[slug]/page.tsx",
    ]) {
      const isiHalamanPromo = readFileSync(resolve(process.cwd(), jalurHalamanPromo), "utf8");
      expect(isiHalamanPromo).toContain("catatanPublik");
      expect(isiHalamanPromo).not.toMatch(/\.catatan(?!Publik)/);
    }

    const bannerAndroidBox = isiMentah.banner_beranda.find(
      (banner) => banner.slug === "promo-platinum-lite-android-box"
    );
    expect(bannerAndroidBox?.gambar_url).toBe(
      "https://sapi.myrepublic.net.id/uploads/Promo_Home_of_Speed_Web_Banner_8e5dc26229.png"
    );
    expect(promoBySlug.get("android-entertainment-box-85-ribu")?.gambar_url).toBe(
      bannerAndroidBox?.gambar_url
    );

    const hitungPromoAktif = (hariIniJakarta: string) =>
      isiMentah.promo.filter(
        (item) =>
          item.sudah_terbit &&
          isPromoAktif(item.periode_mulai, item.periode_selesai, hariIniJakarta)
      ).length;
    expect(hitungPromoAktif("2026-12-20")).toBe(7);
    expect(hitungPromoAktif("2027-01-01")).toBe(0);

    for (const item of isiMentah.promo) {
      expect(
        [item.nama, item.periode, item.deskripsi, item.catatan_publik].every(isTeksPublikPromoAman)
      ).toBe(true);
    }
    expect(promoBySlug.get("gaspol-11-11-gratis-speed-booster")).toMatchObject({
      periode: "Sampai 30 Nov 2026",
      periode_mulai: null,
      periode_selesai: "2026-11-30",
      catatan_publik: "Gratis Speed Booster selama 11 bulan untuk paket Fiber.",
    });
    expect(promoBySlug.get("gratis-internet-7-bulan-air")).toMatchObject({
      periode: "Tanya Sales untuk periode terbaru",
      periode_mulai: null,
      periode_selesai: null,
    });

    const isiSeed = readFileSync(resolve(process.cwd(), "db/seed.ts"), "utf8");
    expect(isiSeed).toContain(".onConflictDoNothing({ target: promo.slug })");
    expect(isiSeed).toContain("isNull(promo.gambarUrl)");
  });

  test("harus mendefinisikan tepat 12 tabel dan 8 index non-unique eksplisit ketika memeriksa skema Drizzle (F37-C2)", () => {
    const daftarTabel = ambilSemuaTabelSkema();
    const namaTabel = daftarTabel.map((tabel) => getTableConfig(tabel).name).sort();
    const daftarIndexNonUnique = daftarTabel
      .flatMap((tabel) =>
        getTableConfig(tabel)
          .indexes.filter((idx) => !idx.config.unique)
          .map((idx) => idx.config.name)
      )
      .sort();

    expect(daftarTabel).toHaveLength(12);
    expect(namaTabel).toEqual([
      "addon_ott",
      "addon_perangkat",
      "admin_user",
      "banner_beranda",
      "channel_ott",
      "channel_tv",
      "faq",
      "kontak_sales",
      "paket",
      "percobaan_login",
      "promo",
      "testimoni",
    ]);

    expect(daftarIndexNonUnique).toHaveLength(8);
    expect(daftarIndexNonUnique).toEqual([
      "idx_banner_beranda_sudah_terbit_urutan",
      "idx_channel_tv_sudah_terbit_nomor",
      "idx_faq_sudah_terbit_urutan",
      "idx_paket_harga_bulanan_idr",
      "idx_paket_kategori_sudah_terbit",
      "idx_paket_kecepatan_mbps",
      "idx_percobaan_login_jendela_mulai",
      "idx_promo_sudah_terbit",
    ]);
  });

  test("harus mengelompokkan kebijakan RLS anon menjadi 9 konten, 1 referensi, dan 2 privat ketika memeriksa konfigurasi pgPolicy skema Drizzle (F37-C3)", () => {
    const daftarTabel = ambilSemuaTabelSkema();
    const kontenTerbit: string[] = [];
    const referensiTerbuka: string[] = [];
    const privat: string[] = [];

    for (const tabel of daftarTabel) {
      const konfigurasi = getTableConfig(tabel);
      expect(konfigurasi.enableRLS).toBe(true);

      const kebijakanAnon = konfigurasi.policies.filter(isUntukAnon);
      for (const kebijakan of kebijakanAnon) {
        expect(kebijakan.for).toBe("select");
      }

      if (kebijakanAnon.length === 0) {
        privat.push(konfigurasi.name);
        continue;
      }

      expect(kebijakanAnon).toHaveLength(1);
      const ekspresiUsing = ambilTeksSql(kebijakanAnon[0]?.using);
      if (
        ekspresiUsing === "sudah_terbit = true" ||
        (konfigurasi.name === "banner_beranda" &&
          ekspresiUsing ===
            "sudah_terbit = true and (tampil_mulai is null or tampil_mulai <= (now() at time zone 'Asia/Jakarta')::date) and (tampil_selesai is null or tampil_selesai >= (now() at time zone 'Asia/Jakarta')::date)")
      ) {
        kontenTerbit.push(konfigurasi.name);
      } else if (ekspresiUsing === "true") {
        referensiTerbuka.push(konfigurasi.name);
      } else if (ekspresiUsing === "false") {
        privat.push(konfigurasi.name);
      } else {
        throw new Error(
          `Ekspresi kebijakan RLS anon tidak dikenali pada tabel ${konfigurasi.name}: ${ekspresiUsing}`
        );
      }
    }

    expect(kontenTerbit.sort()).toEqual([
      "addon_ott",
      "addon_perangkat",
      "banner_beranda",
      "channel_ott",
      "channel_tv",
      "faq",
      "paket",
      "promo",
      "testimoni",
    ]);
    expect(referensiTerbuka.sort()).toEqual(["kontak_sales"]);
    expect(privat.sort()).toEqual(["admin_user", "percobaan_login"]);
  });

  test("harus membuat banner_beranda dengan RLS dan seed slug idempotent ketika membaca migration serta seed", () => {
    const migrasi = readFileSync(
      resolve(process.cwd(), "db/migrations/0001_sharp_puma.sql"),
      "utf8"
    );
    const seed = readFileSync(resolve(process.cwd(), "db/seed.ts"), "utf8");

    expect(migrasi).toContain('CREATE TABLE "banner_beranda"');
    expect(migrasi).toContain('CONSTRAINT "banner_beranda_slug_unique" UNIQUE("slug")');
    expect(migrasi).toContain('ALTER TABLE "banner_beranda" ENABLE ROW LEVEL SECURITY');
    expect(migrasi).toContain(
      'CREATE POLICY "banner_beranda_baca_anon_terbit" ON "banner_beranda" AS PERMISSIVE FOR SELECT TO "anon" USING (sudah_terbit = true)'
    );
    const migrasiPeriode = readFileSync(
      resolve(process.cwd(), "db/migrations/0006_periode-tampil-banner.sql"),
      "utf8"
    );
    expect(migrasiPeriode).toContain('ADD COLUMN "tampil_selesai" date');
    expect(migrasiPeriode).toContain("promo-desember-bayar-3-dapat-4");
    expect(seed).toContain(".onConflictDoNothing({ target: bannerBeranda.slug })");
    expect(seed).toContain("if (!bannerAwal)");
    const aksiBanner = readFileSync(resolve(process.cwd(), "src/lib/admin/aksi-banner.ts"), "utf8");
    expect(aksiBanner).toContain('.for("update")');
    const cssGambar = readFileSync(
      resolve(process.cwd(), "src/components/gambar-konten/gambar-konten.module.css"),
      "utf8"
    );
    expect(cssGambar).not.toContain("linear-gradient");
    expect(cssGambar).not.toContain("inisial");
    expect(cssGambar).toMatch(/\.rasio-banner\s*\{[^}]*height: 100%/);
    const cssCarouselBanner = readFileSync(
      resolve(process.cwd(), "src/components/banner-beranda/carousel-banner-beranda.module.css"),
      "utf8"
    );
    expect(cssCarouselBanner).toMatch(/\.tautan-banner\s*\{[^}]*aspect-ratio: 4 \/ 1/);
    const manajemenBanner = readFileSync(
      resolve(process.cwd(), "src/components/admin/manajemen-banner.tsx"),
      "utf8"
    );
    expect(manajemenBanner).toContain('rasio="banner"');
  });

  test("harus mendefinisikan seluruh header keamanan dan X-Robots-Tag noindex ketika memeriksa konfigurasi next.config.ts (F37-C4)", async () => {
    const daftarAturanHeader = (await nextConfig.headers?.()) ?? [];

    const aturanUmum = daftarAturanHeader.find((item) => item.source === "/:path*");
    expect(aturanUmum).toBeDefined();
    const petaHeaderUmum = new Map(
      (aturanUmum?.headers ?? []).map((item) => [item.key, item.value])
    );

    expect(petaHeaderUmum.get("X-Frame-Options")).toBe("DENY");
    expect(petaHeaderUmum.get("X-Content-Type-Options")).toBe("nosniff");
    expect(petaHeaderUmum.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(petaHeaderUmum.get("Permissions-Policy")).toBe(
      "camera=(), microphone=(), geolocation=()"
    );

    const aturanAdmin = daftarAturanHeader.find((item) => item.source === "/admin/:path*");
    expect(aturanAdmin?.headers).toContainEqual({
      key: "X-Robots-Tag",
      value: "noindex, nofollow",
    });

    const aturanApi = daftarAturanHeader.find((item) => item.source === "/api/:path*");
    expect(aturanApi?.headers).toContainEqual({
      key: "X-Robots-Tag",
      value: "noindex, nofollow",
    });
  });

  test.each([
    ["/promo/promo-tidak-dikenal", "Promo tujuan banner tidak ditemukan atau belum diterbitkan"],
    ["/paket/paket-belum-terbit", "Paket tujuan banner tidak ditemukan atau belum diterbitkan"],
  ])(
    "harus menolak tujuan dinamis %s ketika slug tidak tersedia atau belum terbit",
    async (tautanTujuan, pesan) => {
      mockVerifikasiAksesAdmin.mockResolvedValue({ sukses: true });
      const mockInsert = vi.fn();
      mockGetDb.mockReturnValue({
        select: vi.fn(() => ({
          from: vi.fn(() => ({
            where: vi.fn(() => ({ limit: vi.fn().mockResolvedValue([]) })),
          })),
        })),
        insert: mockInsert,
      });

      const hasil = await simpanBannerAdmin({
        slug: "banner-uji-tujuan",
        judul: "Banner Uji Tujuan",
        alt: "Banner Uji Tujuan",
        gambarUrl: "https://sapi.myrepublic.net.id/uploads/banner-uji.jpg",
        tautanTujuan,
        urutan: 1,
        sudahTerbit: true,
      });

      expect(hasil).toEqual({
        sukses: false,
        error: { kode: "DATA_TIDAK_VALID", pesan: PESAN_ERROR.DATA_TIDAK_VALID, detail: pesan },
      });
      expect(mockInsert).not.toHaveBeenCalled();
      expect(mockRevalidasiEntitas).not.toHaveBeenCalled();
    }
  );

  test("harus menyimpan draf banner dengan tujuan dinamis belum tersedia ketika belum diterbitkan", async () => {
    mockVerifikasiAksesAdmin.mockResolvedValue({ sukses: true });
    const barisTersimpan = {
      id: "00000000-0000-4000-8000-000000000002",
      slug: "banner-draf-tujuan",
      judul: "Banner Draf Tujuan",
      alt: "Banner Draf Tujuan",
      gambarUrl: "https://sapi.myrepublic.net.id/uploads/banner-draf.jpg",
      tautanTujuan: "/promo/promo-belum-ada",
      urutan: 1,
      sudahTerbit: false,
    };
    const mockSelect = vi.fn();
    mockGetDb.mockReturnValue({
      select: mockSelect,
      insert: vi.fn(() => ({
        values: vi.fn(() => ({
          returning: vi.fn().mockResolvedValue([barisTersimpan]),
        })),
      })),
    });

    const hasil = await simpanBannerAdmin({
      slug: barisTersimpan.slug,
      judul: barisTersimpan.judul,
      alt: barisTersimpan.alt,
      gambarUrl: barisTersimpan.gambarUrl,
      tautanTujuan: barisTersimpan.tautanTujuan,
      urutan: 1,
      sudahTerbit: false,
    });

    expect(hasil).toEqual({ sukses: true, data: barisTersimpan });
    expect(mockSelect).not.toHaveBeenCalled();
  });

  test.each(["/promo/promo-tersedia", "/paket/paket-tersedia"])(
    "harus menerima tujuan dinamis %s ketika slug tersedia dan sudah terbit",
    async (tautanTujuan) => {
      mockVerifikasiAksesAdmin.mockResolvedValue({ sukses: true });
      const barisTersimpan = {
        id: "00000000-0000-4000-8000-000000000001",
        slug: "banner-uji-tujuan",
        judul: "Banner Uji Tujuan",
        alt: "Banner Uji Tujuan",
        gambarUrl: "https://sapi.myrepublic.net.id/uploads/banner-uji.jpg",
        tautanTujuan,
        urutan: 1,
        sudahTerbit: true,
      };
      mockGetDb.mockReturnValue({
        select: vi.fn(() => ({
          from: vi.fn(() => ({
            where: vi.fn(() => ({
              limit: vi.fn().mockResolvedValue([{ id: barisTersimpan.id }]),
            })),
          })),
        })),
        insert: vi.fn(() => ({
          values: vi.fn(() => ({
            returning: vi.fn().mockResolvedValue([barisTersimpan]),
          })),
        })),
      });

      const hasil = await simpanBannerAdmin({
        slug: barisTersimpan.slug,
        judul: barisTersimpan.judul,
        alt: barisTersimpan.alt,
        gambarUrl: barisTersimpan.gambarUrl,
        tautanTujuan,
        urutan: 1,
        sudahTerbit: true,
      });

      expect(hasil).toEqual({ sukses: true, data: barisTersimpan });
      expect(mockRevalidasiEntitas).toHaveBeenCalledWith("banner");
    }
  );

  test("harus menyembunyikan banner tujuan dinamis yang targetnya disembunyikan, dihapus, atau diganti slug ketika mengambil banner publik", async () => {
    const buatBanner = (urutan: number, slug: string, tautanTujuan: string) => ({
      id: `00000000-0000-4000-8000-${String(urutan).padStart(12, "0")}`,
      slug,
      judul: slug,
      alt: slug,
      gambarUrl: "https://sapi.myrepublic.net.id/uploads/banner-uji.jpg",
      tautanTujuan,
      urutan,
    });
    const daftarBanner = [
      buatBanner(1, "promo-valid", "/promo/promo-valid"),
      buatBanner(2, "paket-valid", "/paket/paket-valid"),
      buatBanner(3, "statis-valid", "/air"),
      buatBanner(4, "eksternal-valid", "https://www.myrepublic.co.id/roketinteman"),
      buatBanner(5, "promo-tersembunyi", "/promo/promo-tersembunyi"),
      buatBanner(6, "promo-dihapus", "/promo/promo-dihapus"),
      buatBanner(7, "promo-slug-lama", "/promo/promo-sebelum-rename"),
      buatBanner(8, "paket-tersembunyi", "/paket/paket-tersembunyi"),
      buatBanner(9, "paket-dihapus", "/paket/paket-dihapus"),
      buatBanner(10, "paket-slug-lama", "/paket/paket-sebelum-rename"),
    ];
    let panggilanSelect = 0;
    mockGetDb.mockReturnValue({
      select: vi.fn(() => {
        panggilanSelect += 1;
        if (panggilanSelect === 1) {
          return {
            from: vi.fn(() => ({
              where: vi.fn(() => ({ orderBy: vi.fn().mockResolvedValue(daftarBanner) })),
            })),
          };
        }
        return {
          from: vi.fn(() => ({
            where: vi
              .fn()
              .mockResolvedValue([{ slug: panggilanSelect === 2 ? "promo-valid" : "paket-valid" }]),
          })),
        };
      }),
    });

    const hasil = await ambilBannerBerandaTerbit();

    expect(hasil.map((banner) => banner.slug)).toEqual([
      "promo-valid",
      "paket-valid",
      "statis-valid",
    ]);
    expect(cacheTag).toHaveBeenCalledWith("banner", "promo", "paket");
  });

  test.each([
    ["/promo/promo-tersembunyi", "Promo tujuan banner tidak ditemukan atau belum diterbitkan"],
    ["/paket/paket-dihapus", "Paket tujuan banner tidak ditemukan atau belum diterbitkan"],
    ["/promo/promo-sebelum-rename", "Promo tujuan banner tidak ditemukan atau belum diterbitkan"],
  ])(
    "harus menolak menerbitkan banner %s ketika target dinamis tidak lagi tersedia",
    async (tautanTujuan, pesan) => {
      mockVerifikasiAksesAdmin.mockResolvedValue({ sukses: true });
      const mockUpdate = vi.fn();
      let panggilanSelect = 0;
      mockGetDb.mockReturnValue({
        select: vi.fn(() => ({
          from: vi.fn(() => ({
            where: vi.fn(() => ({
              limit: vi.fn().mockResolvedValue(panggilanSelect++ === 0 ? [{ tautanTujuan }] : []),
            })),
          })),
        })),
        update: mockUpdate,
      });

      const hasil = await ubahTerbitBannerAdmin("00000000-0000-4000-8000-000000000001", true);

      expect(hasil).toEqual({
        sukses: false,
        error: { kode: "DATA_TIDAK_VALID", pesan: PESAN_ERROR.DATA_TIDAK_VALID, detail: pesan },
      });
      expect(mockUpdate).not.toHaveBeenCalled();
      expect(mockRevalidasiEntitas).not.toHaveBeenCalled();
    }
  );

  test("harus tetap boleh menyembunyikan banner ketika target dinamis sudah tidak tersedia", async () => {
    mockVerifikasiAksesAdmin.mockResolvedValue({ sukses: true });
    const barisTersembunyi = {
      id: "00000000-0000-4000-8000-000000000001",
      slug: "banner-tujuan-hilang",
      judul: "Banner Tujuan Hilang",
      alt: "Banner Tujuan Hilang",
      gambarUrl: "https://sapi.myrepublic.net.id/uploads/banner-uji.jpg",
      tautanTujuan: "/promo/promo-dihapus",
      urutan: 1,
      sudahTerbit: false,
    };
    const mockSelect = vi.fn();
    mockGetDb.mockReturnValue({
      select: mockSelect,
      update: vi.fn(() => ({
        set: vi.fn(() => ({
          where: vi.fn(() => ({
            returning: vi.fn().mockResolvedValue([barisTersembunyi]),
          })),
        })),
      })),
    });

    const hasil = await ubahTerbitBannerAdmin(barisTersembunyi.id, false);

    expect(hasil).toEqual({ sukses: true, data: barisTersembunyi });
    expect(mockSelect).not.toHaveBeenCalled();
    expect(mockRevalidasiEntitas).toHaveBeenCalledWith("banner");
  });

  test("harus mengembalikan daftar kosong ketika query banner beranda gagal", async () => {
    const mockConsoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    mockGetDb.mockReturnValue({
      select: vi.fn(() => ({
        from: vi.fn(() => ({
          where: vi.fn(() => ({
            orderBy: vi.fn().mockRejectedValue(new Error("relasi banner belum tersedia")),
          })),
        })),
      })),
    });

    await expect(ambilBannerBerandaTerbit()).resolves.toEqual([]);
    expect(mockConsoleError).toHaveBeenCalledWith(
      expect.stringContaining("ambilBannerBerandaTerbit")
    );
    expect(mockConsoleError.mock.calls.flat().join(" ")).not.toContain(
      "relasi banner belum tersedia"
    );
    mockConsoleError.mockRestore();
  });

  test("harus mengembalikan AKSES_DITOLAK tanpa memanggil mutasi DB ketika verifikasiAksesAdmin menolak akses pada Server Action admin (F19-C4)", async () => {
    mockVerifikasiAksesAdmin.mockResolvedValue({
      sukses: false,
      error: buatResponsError(KODE_ERROR.AKSES_DITOLAK),
    });

    const hasilPaket = await simpanPaketAdmin({
      slug: "paket-uji",
      nama: "Paket Uji",
      kategori: "internet_only",
      kecepatanMbps: 200,
      kecepatanBoosterMbps: null,
      hargaBulananIdr: 200000,
      hargaCoretIdr: null,
      maksPerangkat: null,
    });

    expect(hasilPaket).toEqual({
      sukses: false,
      error: {
        kode: "AKSES_DITOLAK",
        pesan: PESAN_ERROR.AKSES_DITOLAK,
      },
    });
    expect(mockVerifikasiAksesAdmin).toHaveBeenCalledWith(["admin", "editor"]);

    const hasilBanner = await simpanBannerAdmin({
      slug: "banner-uji",
      judul: "Banner Uji",
      alt: "Banner Uji",
      gambarUrl: "https://sapi.myrepublic.net.id/uploads/banner-uji.jpg",
      tautanTujuan: "/promo/banner-uji",
      urutan: 1,
      sudahTerbit: false,
    });
    expect(hasilBanner.sukses).toBe(false);
    expect(mockVerifikasiAksesAdmin).toHaveBeenLastCalledWith(["admin", "editor"]);

    const hasilTerbitBanner = await ubahTerbitBannerAdmin(
      "00000000-0000-4000-8000-000000000001",
      true
    );
    expect(hasilTerbitBanner.sukses).toBe(false);

    const hasilPindahBanner = await pindahBannerAdmin(
      "00000000-0000-4000-8000-000000000001",
      "naik"
    );
    expect(hasilPindahBanner.sukses).toBe(false);

    const hasilHapusBanner = await hapusBannerAdmin("00000000-0000-4000-8000-000000000001");
    expect(hasilHapusBanner.sukses).toBe(false);

    const hasilKontak = await simpanKontakSalesAdmin({
      nama_kontak: "Sales & Layanan MyRepublic",
      nomor_wa: "6288981500818",
      pesan_pembuka_umum: "Halo Sales MyRepublic",
    });

    expect(hasilKontak).toEqual({
      sukses: false,
      error: {
        kode: "AKSES_DITOLAK",
        pesan: PESAN_ERROR.AKSES_DITOLAK,
      },
    });
    expect(mockVerifikasiAksesAdmin).toHaveBeenCalledWith(["admin"]);

    const hasilUbahPeran = await ubahPeranPenggunaAdmin({
      id: "00000000-0000-4000-8000-000000000001",
      peran: "editor",
    });

    expect(hasilUbahPeran).toEqual({
      sukses: false,
      error: {
        kode: "AKSES_DITOLAK",
        pesan: PESAN_ERROR.AKSES_DITOLAK,
      },
    });
    expect(mockVerifikasiAksesAdmin).toHaveBeenLastCalledWith(["admin"]);

    expect(mockGetDb).not.toHaveBeenCalled();
    expect(mockJalankanTransaksiDb).not.toHaveBeenCalled();
    expect(mockRevalidasiEntitas).not.toHaveBeenCalled();
    expect(mockBuatKlienSupabaseService).not.toHaveBeenCalled();
  });
});
