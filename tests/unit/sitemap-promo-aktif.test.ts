import { describe, expect, test, vi } from "vitest";
import { paket, promo } from "@/db/schema";
import { getDb } from "@/lib/drizzle";
import { ambilEntriSitemapTerbit } from "@/lib/katalog/ambil-konten-terbit";

vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("@/lib/drizzle", () => ({ getDb: vi.fn() }));

describe("entri sitemap promo", () => {
  test("harus hanya memuat promo aktif ketika promo berakhir, belum mulai, dan tanpa periode ikut terbit", async () => {
    const diperbarui = new Date("2026-12-01T00:00:00.000Z");
    const barisPaket = [{ slug: "velo-internet-only", updatedAt: diperbarui }];
    const barisPromo = [
      {
        slug: "promo-aktif",
        updatedAt: diperbarui,
        periodeMulai: "2020-01-01",
        periodeSelesai: "2999-12-31",
      },
      {
        slug: "promo-berakhir",
        updatedAt: diperbarui,
        periodeMulai: "2020-01-01",
        periodeSelesai: "2020-01-31",
      },
      {
        slug: "promo-belum-mulai",
        updatedAt: diperbarui,
        periodeMulai: "2999-01-01",
        periodeSelesai: "2999-12-31",
      },
      {
        slug: "promo-tanpa-periode",
        updatedAt: diperbarui,
        periodeMulai: null,
        periodeSelesai: null,
      },
    ];
    const select = vi.fn(() => ({
      from: (tabel: unknown) => ({
        where: () =>
          Promise.resolve(tabel === paket ? barisPaket : tabel === promo ? barisPromo : []),
      }),
    }));
    vi.mocked(getDb).mockReturnValue({ select } as unknown as ReturnType<typeof getDb>);

    const entri = await ambilEntriSitemapTerbit();

    expect(entri.paket).toEqual(barisPaket);
    expect(entri.promo).toEqual([{ slug: "promo-aktif", updatedAt: diperbarui }]);
  });
});
