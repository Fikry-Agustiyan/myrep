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

  test("harus memanggil notFound ketika database promo gagal dan slug tidak ada di seed", async () => {
    mockAmbilPromo.mockRejectedValue(new Error("database tidak tersedia"));

    await expect(
      metadataPromo({ params: Promise.resolve({ slug: "promo-tidak-ada-di-seed" }) })
    ).rejects.toThrow("TIDAK_DITEMUKAN_UJI");
    expect(mockTidakDitemukan).toHaveBeenCalledTimes(1);
  });

  test("harus memakai metadata seed promo ketika database gagal dan slug terbit ada di seed", async () => {
    mockAmbilPromo.mockRejectedValue(new Error("database tidak tersedia"));

    const metadata = await metadataPromo({
      params: Promise.resolve({ slug: "bebas-buffering-400-mbps" }),
    });

    expect(metadata.title).toContain("Promo MyRepublic Indonesia");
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
  test("harus memanggil notFound ketika slug tidak ada di seed", async () => {
    mockAmbilPaket.mockRejectedValue(new Error("database tidak tersedia"));

    await expect(
      metadataPaket({ params: Promise.resolve({ slug: "paket-tidak-ada-di-seed" }) })
    ).rejects.toThrow("TIDAK_DITEMUKAN_UJI");
    expect(mockTidakDitemukan).toHaveBeenCalledTimes(1);
  });

  test("harus memakai metadata seed ketika slug terbit ada di seed", async () => {
    mockAmbilPaket.mockRejectedValue(new Error("database tidak tersedia"));

    const metadata = await metadataPaket({
      params: Promise.resolve({ slug: "velo-internet-only" }),
    });

    expect(metadata.title).toContain("MyRepublic Indonesia");
    expect(mockTidakDitemukan).not.toHaveBeenCalled();
  });
});
