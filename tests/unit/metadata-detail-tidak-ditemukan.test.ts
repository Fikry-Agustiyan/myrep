import { beforeEach, describe, expect, test, vi } from "vitest";

const { mockAmbilPaket, mockAmbilPromo, mockTidakDitemukan } = vi.hoisted(() => ({
  mockAmbilPaket: vi.fn(),
  mockAmbilPromo: vi.fn(),
  mockTidakDitemukan: vi.fn(() => {
    throw new Error("TIDAK_DITEMUKAN_UJI");
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: mockTidakDitemukan,
}));

vi.mock("@/lib/katalog/ambil-konten-terbit", () => ({
  ambilAddonOttTerbit: vi.fn(),
  ambilAddonPerangkatTerbit: vi.fn(),
  ambilKontakSalesAktif: vi.fn(),
  ambilPaketBySlug: mockAmbilPaket,
  ambilPaketTerbit: vi.fn(),
  ambilPromoBySlug: mockAmbilPromo,
  ambilPromoTerbit: vi.fn(),
  ambilTanggalHariIniTerbit: vi.fn(async () =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date()),
  ),
}));

import { generateMetadata as metadataPaket } from "@/app/(public)/paket/[slug]/page";
import { generateMetadata as metadataPromo } from "@/app/(public)/promo/[slug]/page";

beforeEach(() => {
  vi.clearAllMocks();
  mockTidakDitemukan.mockImplementation(() => {
    throw new Error("TIDAK_DITEMUKAN_UJI");
  });
});

describe("metadata detail tidak ditemukan", () => {
  test("harus memanggil notFound ketika promo tidak ada atau masih draf", async () => {
    mockAmbilPromo.mockResolvedValue(null);

    await expect(
      metadataPromo({ params: Promise.resolve({ slug: "promo-draf" }) })
    ).rejects.toThrow("TIDAK_DITEMUKAN_UJI");
    expect(mockTidakDitemukan).toHaveBeenCalledTimes(1);
  });

  test("harus meneruskan error ketika database promo gagal tanpa data cadangan", async () => {
    mockAmbilPromo.mockRejectedValue(new Error("database tidak tersedia"));

    await expect(
      metadataPromo({ params: Promise.resolve({ slug: "bebas-buffering-400-mbps" }) })
    ).rejects.toThrow("database tidak tersedia");
    expect(mockTidakDitemukan).not.toHaveBeenCalled();
  });

  test("harus memanggil notFound ketika paket tidak ada atau masih draf", async () => {
    mockAmbilPaket.mockResolvedValue(null);

    await expect(
      metadataPaket({ params: Promise.resolve({ slug: "paket-draf" }) })
    ).rejects.toThrow("TIDAK_DITEMUKAN_UJI");
    expect(mockTidakDitemukan).toHaveBeenCalledTimes(1);
  });
});

describe("metadata paket ketika database gagal", () => {
  test("harus meneruskan error ketika database paket gagal tanpa data cadangan", async () => {
    mockAmbilPaket.mockRejectedValue(new Error("database tidak tersedia"));

    await expect(
      metadataPaket({ params: Promise.resolve({ slug: "velo-internet-only" }) })
    ).rejects.toThrow("database tidak tersedia");
    expect(mockTidakDitemukan).not.toHaveBeenCalled();
  });
});

describe("metadata paket dan promo kondisional", () => {
  test("harus tanpa klaim add-on gratis dan PPN ketika addon kosong dan harga null", async () => {
    mockAmbilPaket.mockResolvedValue({
      nama: "Business 20",
      kategori: "business",
      subTab: null,
      kecepatanMbps: 20,
      addonGratis: [],
      hargaBulananIdr: null,
      hargaTermasukPpn: false,
    });

    const metadata = await metadataPaket({
      params: Promise.resolve({ slug: "business-20" }),
    });

    expect(metadata.description).toContain("hubungi Sales untuk harga");
    expect(metadata.description).not.toContain("add-on gratis");
    expect(metadata.description).not.toContain("PPN");
    expect(metadata.description).not.toContain("Rp");
  });

  test("harus menyebut add-on gratis dan harga PPN ketika addon ada dan harga terisi", async () => {
    mockAmbilPaket.mockResolvedValue({
      nama: "Velo",
      kategori: "internet_only",
      subTab: null,
      kecepatanMbps: 150,
      addonGratis: ["vidio-lite"],
      hargaBulananIdr: 250000,
      hargaTermasukPpn: false,
    });

    const metadata = await metadataPaket({
      params: Promise.resolve({ slug: "velo-internet-only" }),
    });

    expect(metadata.description).toContain("add-on gratis termasuk paket");
    expect(metadata.description).toContain("Rp250.000/bulan belum termasuk PPN 11%");
  });

  test("harus memberi penanda berakhir dan noindex ketika periode promo sudah lewat", async () => {
    vi.stubEnv("SITE_ENV", "official-prod");
    try {
      mockAmbilPromo.mockResolvedValue({
        nama: "Promo Lama",
        deskripsi: "Deskripsi promo lama.",
        gambarUrl: null,
        periodeMulai: "2020-01-01",
        periodeSelesai: "2020-01-31",
      });

      const metadata = await metadataPromo({
        params: Promise.resolve({ slug: "promo-lama" }),
      });

      expect(metadata.title).toContain("(Berakhir)");
      expect(metadata.description).toContain("Promo ini sudah berakhir.");
      expect(metadata.robots).toEqual({ index: false, follow: true });
    } finally {
      vi.unstubAllEnvs();
    }
  });

  test("harus tetap index tanpa penanda ketika promo masih aktif", async () => {
    vi.stubEnv("SITE_ENV", "official-prod");
    try {
      mockAmbilPromo.mockResolvedValue({
        nama: "Promo Aktif",
        deskripsi: "Deskripsi promo aktif.",
        gambarUrl: null,
        periodeMulai: "2020-01-01",
        periodeSelesai: "2999-12-31",
      });

      const metadata = await metadataPromo({
        params: Promise.resolve({ slug: "promo-aktif" }),
      });

      expect(metadata.title).not.toContain("Berakhir");
      expect(metadata.robots).toEqual({ index: true, follow: true });
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
