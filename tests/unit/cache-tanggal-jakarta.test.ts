import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { bannerBeranda, paket, promo } from "@/db/schema";
import { getDb } from "@/lib/drizzle";
import {
  ambilBannerBerandaTerbit,
  ambilEntriSitemapTerbit,
  ambilPromoTerbit,
  ambilTanggalHariIniTerbit,
} from "@/lib/katalog/ambil-konten-terbit";

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("@/lib/drizzle", () => ({ getDb: vi.fn() }));

const barisPromo = [
  {
    id: "00000000-0000-4000-8000-000000000301",
    slug: "promo-akhir-tahun",
    nama: "Promo Akhir Tahun",
    periode: "1 - 31 Desember 2026",
    periodeMulai: "2026-12-01",
    periodeSelesai: "2026-12-31",
    catatanPublik: null,
    deskripsi: "Promo akhir tahun.",
    gambarUrl: null,
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  },
  {
    id: "00000000-0000-4000-8000-000000000302",
    slug: "promo-awal-tahun",
    nama: "Promo Awal Tahun",
    periode: "1 - 31 Januari 2027",
    periodeMulai: "2027-01-01",
    periodeSelesai: "2027-01-31",
    catatanPublik: null,
    deskripsi: "Promo awal tahun.",
    gambarUrl: null,
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
  },
];

const barisBanner = [
  {
    id: "00000000-0000-4000-8000-000000000303",
    slug: "banner-akhir-tahun",
    judul: "Banner Akhir Tahun",
    alt: "Banner akhir tahun",
    gambarUrl: "https://sapi.myrepublic.net.id/uploads/banner-akhir-tahun.jpg",
    tautanTujuan: "/promo/promo-akhir-tahun",
    urutan: 1,
    tampilMulai: "2026-12-01",
    tampilSelesai: "2026-12-31",
  },
  {
    id: "00000000-0000-4000-8000-000000000304",
    slug: "banner-awal-tahun",
    judul: "Banner Awal Tahun",
    alt: "Banner awal tahun",
    gambarUrl: "https://sapi.myrepublic.net.id/uploads/banner-awal-tahun.jpg",
    tautanTujuan: "/promo/promo-awal-tahun",
    urutan: 2,
    tampilMulai: "2027-01-01",
    tampilSelesai: null,
  },
];

function siapkanDb(): void {
  const select = vi.fn(() => ({
    from: (tabel: unknown) => ({
      where: () => {
        const baris =
          tabel === promo
            ? barisPromo
            : tabel === bannerBeranda
              ? barisBanner
              : tabel === paket
                ? []
                : [];
        const hasil = Promise.resolve(baris) as Promise<typeof baris> & {
          orderBy: () => Promise<typeof baris>;
        };
        hasil.orderBy = () => Promise.resolve(baris);
        return hasil;
      },
    }),
  }));
  vi.mocked(getDb).mockReturnValue({ select } as unknown as ReturnType<typeof getDb>);
}

describe("lipatan tanggal Jakarta promo dan banner", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    siapkanDb();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("promo dan banner akhir tahun masih tayang 31 Desember 23.59 Jakarta lalu berganti 1 Januari 00.01", async () => {
    vi.setSystemTime(new Date("2026-12-31T16:59:00.000Z"));

    expect(await ambilTanggalHariIniTerbit()).toBe("2026-12-31");
    expect((await ambilPromoTerbit()).map((item) => item.slug)).toEqual([
      "promo-akhir-tahun",
      "promo-awal-tahun",
    ]);
    expect((await ambilBannerBerandaTerbit()).map((item) => item.slug)).toEqual([
      "banner-akhir-tahun",
    ]);
    expect((await ambilEntriSitemapTerbit()).promo.map((item) => item.slug)).toEqual([
      "promo-akhir-tahun",
    ]);

    vi.setSystemTime(new Date("2026-12-31T17:01:00.000Z"));

    expect(await ambilTanggalHariIniTerbit()).toBe("2027-01-01");
    expect((await ambilPromoTerbit()).map((item) => item.slug)).toEqual([
      "promo-awal-tahun",
      "promo-akhir-tahun",
    ]);
    expect((await ambilBannerBerandaTerbit()).map((item) => item.slug)).toEqual([
      "banner-awal-tahun",
    ]);
    expect((await ambilEntriSitemapTerbit()).promo.map((item) => item.slug)).toEqual([
      "promo-awal-tahun",
    ]);
  });

  test("tanggal Jakarta menjadi argumen fungsi tersimpan dan wrapper segar semenit", () => {
    const sumber = readFileSync(
      join(process.cwd(), "src/lib/katalog/ambil-konten-terbit.ts"),
      "utf8"
    );

    expect(sumber).toContain("ambilPromoTerbitTersimpan(ambilTanggalHariIniJakarta())");
    expect(sumber).toContain("ambilBannerBerandaTerbitTersimpan(ambilTanggalHariIniJakarta())");
    expect(sumber).toContain("ambilEntriSitemapTerbitTersimpan(ambilTanggalHariIniJakarta())");
    expect(sumber.match(/ambilTanggalHariIniJakarta\(\)/g)).toHaveLength(4);
    expect(
      sumber.match(/cacheLife\(\{ stale: 60, revalidate: 60, expire: 3600 \}\)/g)
    ).toHaveLength(4);
  });
});
