import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { buatDbPalsu, type BarisPalsu, type DbPalsu } from "./bantu-db-palsu";

const {
  mockVerifikasiAksesAdmin,
  mockGetDb,
  mockJalankanTransaksiDb,
  mockUpdateTag,
  mockRevalidatePath,
} = vi.hoisted(() => ({
  mockVerifikasiAksesAdmin: vi.fn(),
  mockGetDb: vi.fn(),
  mockJalankanTransaksiDb: vi.fn(),
  mockUpdateTag: vi.fn(),
  mockRevalidatePath: vi.fn(),
}));

vi.mock("@/lib/admin/rbac", () => ({
  verifikasiAksesAdmin: mockVerifikasiAksesAdmin,
}));

vi.mock("@/lib/drizzle", () => ({
  getDb: mockGetDb,
  jalankanTransaksiDb: mockJalankanTransaksiDb,
}));

vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  updateTag: mockUpdateTag,
  revalidatePath: mockRevalidatePath,
}));

import { revalidasiEntitas } from "@/lib/admin/revalidasi";
import { hapusPaketAdmin, simpanPaketAdmin, ubahTerbitPaketAdmin } from "@/lib/admin/aksi-paket";
import { hapusPromoAdmin, ubahTerbitPromoAdmin } from "@/lib/admin/aksi-promo";
import { ambilBannerBerandaTerbit } from "@/lib/katalog/ambil-konten-terbit";
import {
  DAFTAR_RUTE_INTERNAL_BANNER,
  ambilRuteDinamisBanner,
  isTautanTujuanBannerValid,
} from "@/lib/validasi/url-dan-formulir";
import nextConfig from "../../next.config";

const ID_BANNER = "00000000-0000-4000-8000-000000000201";
const ID_PAKET = "00000000-0000-4000-8000-000000000202";
const ID_PROMO = "00000000-0000-4000-8000-000000000203";

let palsu: DbPalsu;

function siapkanDb(awal: Record<string, BarisPalsu[]>): void {
  palsu = buatDbPalsu(awal);
  mockGetDb.mockReturnValue(palsu.db);
  mockJalankanTransaksiDb.mockImplementation(palsu.jalankanTransaksi);
}

function bannerKePaket(): BarisPalsu {
  return {
    id: ID_BANNER,
    slug: "banner-ke-paket",
    judul: "Banner Ke Paket",
    alt: "Alt banner ke paket",
    gambarUrl: "https://sapi.myrepublic.net.id/uploads/banner-ke-paket.jpg",
    tautanTujuan: "/paket/velo-internet-only",
    urutan: 1,
    sudahTerbit: true,
  };
}

function barisPaket(): BarisPalsu {
  return {
    id: ID_PAKET,
    slug: "velo-internet-only",
    nama: "Velo Internet Only",
    kategori: "internet_only",
    subTab: null,
    kecepatanMbps: 150,
    kecepatanBoosterMbps: null,
    hargaBulananIdr: 250000,
    hargaTermasukPpn: false,
    hargaCoretIdr: null,
    idealPerangkat: null,
    maksPerangkat: null,
    addonGratis: [],
    labelUnggulan: null,
    benefit: [],
    sumber: "uji",
    catatan: null,
    catatanPublik: null,
    sudahTerbit: true,
    sumberSekunder: false,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockVerifikasiAksesAdmin.mockResolvedValue({ sukses: true });
});

describe("Rantai revalidasi entitas ke updateTag dan revalidatePath", () => {
  test("harus menginvalidasi tag promo dan banner ketika entitas promo direvalidasi", () => {
    revalidasiEntitas("promo");

    expect(mockUpdateTag.mock.calls.map(([tag]) => tag)).toEqual(["promo", "banner"]);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/promo");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/promo/[slug]", "page");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
  });

  test("harus menginvalidasi tag paket dan banner ketika entitas paket direvalidasi", () => {
    revalidasiEntitas("paket");

    expect(mockUpdateTag.mock.calls.map(([tag]) => tag)).toEqual(["paket", "banner"]);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/paket");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/paket/[slug]", "page");
    expect(mockRevalidatePath).toHaveBeenCalledWith("/");
  });

  test("harus hanya menginvalidasi tag banner ketika entitas banner direvalidasi", () => {
    revalidasiEntitas("banner");

    expect(mockUpdateTag.mock.calls.map(([tag]) => tag)).toEqual(["banner"]);
    expect(mockRevalidatePath.mock.calls).toEqual([["/"]]);
  });

  test("harus menginvalidasi banner ketika promo disembunyikan dan dihapus lewat aksi admin", async () => {
    siapkanDb({
      promo: [{ id: ID_PROMO, slug: "promo-uji", nama: "Promo Uji", sudahTerbit: true }],
    });

    const hasilSembunyi = await ubahTerbitPromoAdmin(ID_PROMO, false);
    expect(hasilSembunyi.sukses).toBe(true);
    expect(mockUpdateTag.mock.calls.map(([tag]) => tag)).toEqual(["promo", "banner"]);

    vi.clearAllMocks();
    mockVerifikasiAksesAdmin.mockResolvedValue({ sukses: true });
    const hasilHapus = await hapusPromoAdmin(ID_PROMO);
    expect(hasilHapus.sukses).toBe(true);
    expect(mockUpdateTag.mock.calls.map(([tag]) => tag)).toEqual(["promo", "banner"]);
    expect(palsu.tabel.get("promo")).toHaveLength(0);
  });
});

describe("Lifecycle banner tujuan paket", () => {
  test("harus menampilkan banner ketika paket tujuan terbit lalu menyembunyikannya ketika paket disembunyikan", async () => {
    siapkanDb({ banner_beranda: [bannerKePaket()], paket: [barisPaket()], promo: [] });

    await expect(ambilBannerBerandaTerbit()).resolves.toMatchObject([
      { slug: "banner-ke-paket", tautanTujuan: "/paket/velo-internet-only" },
    ]);

    const hasil = await ubahTerbitPaketAdmin(ID_PAKET, false);
    expect(hasil.sukses).toBe(true);
    expect(mockUpdateTag.mock.calls.map(([tag]) => tag)).toEqual(["paket", "banner"]);
    await expect(ambilBannerBerandaTerbit()).resolves.toEqual([]);
  });

  test("harus menyembunyikan banner ketika slug paket tujuan diganti", async () => {
    siapkanDb({ banner_beranda: [bannerKePaket()], paket: [barisPaket()], promo: [] });
    await expect(ambilBannerBerandaTerbit()).resolves.toHaveLength(1);

    const hasil = await simpanPaketAdmin({
      id: ID_PAKET,
      slug: "velo-nama-baru",
      nama: "Velo Internet Only",
      kategori: "internet_only",
      kecepatanMbps: 150,
      kecepatanBoosterMbps: null,
      hargaBulananIdr: 250000,
      hargaCoretIdr: null,
      maksPerangkat: null,
      sudahTerbit: true,
    });

    expect(hasil.sukses).toBe(true);
    expect(mockUpdateTag.mock.calls.map(([tag]) => tag)).toEqual(["paket", "banner"]);
    await expect(ambilBannerBerandaTerbit()).resolves.toEqual([]);
  });

  test("harus menyembunyikan banner ketika paket tujuan dihapus", async () => {
    siapkanDb({ banner_beranda: [bannerKePaket()], paket: [barisPaket()], promo: [] });
    await expect(ambilBannerBerandaTerbit()).resolves.toHaveLength(1);

    const hasil = await hapusPaketAdmin(ID_PAKET);

    expect(hasil.sukses).toBe(true);
    expect(mockUpdateTag.mock.calls.map(([tag]) => tag)).toEqual(["paket", "banner"]);
    await expect(ambilBannerBerandaTerbit()).resolves.toEqual([]);
  });
});

describe("Allowlist rute banner, tujuan seed, dan CSP gambar", () => {
  test("harus cocok dengan rute statis publik nyata ketika allowlist dibandingkan ke file page", () => {
    const akarPublik = resolve(process.cwd(), "src/app/(public)");
    const ruteStatis: string[] = [];
    const ruteDinamis: string[] = [];

    function telusuri(direktori: string, awalan: string): void {
      for (const entri of readdirSync(direktori, { withFileTypes: true })) {
        if (entri.isDirectory()) {
          telusuri(join(direktori, entri.name), `${awalan}/${entri.name}`);
        } else if (entri.name === "page.tsx") {
          const rute = awalan === "" ? "/" : awalan;
          if (rute.includes("[")) {
            ruteDinamis.push(rute);
          } else {
            ruteStatis.push(rute);
          }
        }
      }
    }
    telusuri(akarPublik, "");

    expect([...DAFTAR_RUTE_INTERNAL_BANNER].sort()).toEqual(ruteStatis.sort());
    expect(ruteDinamis.sort()).toEqual(["/paket/[slug]", "/promo/[slug]"]);
    for (const rute of DAFTAR_RUTE_INTERNAL_BANNER) {
      expect(isTautanTujuanBannerValid(rute)).toBe(true);
    }
    expect(isTautanTujuanBannerValid("/admin")).toBe(false);
    expect(isTautanTujuanBannerValid("/rute-tidak-ada")).toBe(false);
  });

  test("harus memvalidasi semua tujuan banner seed dan slug dinamisnya ada serta terbit di seed", () => {
    const seed = JSON.parse(
      readFileSync(resolve(process.cwd(), "data/seed-data.json"), "utf8")
    ) as {
      banner_beranda: Array<{ slug: string; gambar_url: string; tautan_tujuan: string }>;
      promo: Array<{ slug: string; sudah_terbit: boolean }>;
      paket: Array<{ slug: string; sudah_terbit: boolean }>;
    };
    const slugPromoTerbit = new Set(
      seed.promo.filter((item) => item.sudah_terbit).map((item) => item.slug)
    );
    const slugPaketTerbit = new Set(
      seed.paket.filter((item) => item.sudah_terbit).map((item) => item.slug)
    );

    expect(seed.banner_beranda).toHaveLength(10);
    for (const banner of seed.banner_beranda) {
      expect(isTautanTujuanBannerValid(banner.tautan_tujuan), banner.slug).toBe(true);
      expect(new URL(banner.gambar_url).hostname).toBe("sapi.myrepublic.net.id");
      const dinamis = ambilRuteDinamisBanner(banner.tautan_tujuan);
      if (dinamis?.jenis === "promo") {
        expect(slugPromoTerbit.has(dinamis.slug), banner.slug).toBe(true);
      }
      if (dinamis?.jenis === "paket") {
        expect(slugPaketTerbit.has(dinamis.slug), banner.slug).toBe(true);
      }
    }
  });

  test("harus mengizinkan gambar HTTPS host banner pada CSP ketika membaca next.config nyata", async () => {
    const daftarAturan = (await nextConfig.headers?.()) ?? [];
    const aturanUmum = daftarAturan.find((item) => item.source === "/:path*");
    const headerCsp = aturanUmum?.headers.find((item) =>
      item.key.toLowerCase().includes("content-security-policy")
    );

    expect(headerCsp).toBeDefined();
    const direktifImg = headerCsp?.value
      .split(";")
      .map((bagian) => bagian.trim())
      .find((bagian) => bagian.startsWith("img-src"));
    expect(direktifImg).toBeDefined();
    const sumberImg = direktifImg?.split(/\s+/).slice(1) ?? [];
    expect(
      sumberImg.some(
        (sumber) =>
          sumber === "https:" ||
          sumber === "https://sapi.myrepublic.net.id" ||
          sumber === "https://*.myrepublic.net.id"
      )
    ).toBe(true);
    expect(sumberImg).not.toContain("'none'");
  });
});
