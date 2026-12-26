import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { PANJANG_MAKSIMAL_SLUG, REGEX_SLUG } from "@/lib/validasi/slug";
import { buatDbPalsu } from "./bantu-db-palsu";

const { mockGetDb, mockBuatKlienServer, mockAmbilPengguna } = vi.hoisted(() => ({
  mockGetDb: vi.fn(),
  mockBuatKlienServer: vi.fn(),
  mockAmbilPengguna: vi.fn(),
}));

vi.mock("@/lib/drizzle", () => ({
  getDb: mockGetDb,
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: mockBuatKlienServer,
}));

vi.mock("@/lib/env-publik", () => ({
  getEnvPublik: () => ({
    NEXT_PUBLIC_SUPABASE_URL: "https://contoh.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "kunci-anon-uji",
  }),
}));

globalThis.Headers = new NextRequest("https://myrepublic.example/").headers
  .constructor as typeof Headers;

let config: typeof import("@/proxy").config;
let proxy: typeof import("@/proxy").proxy;

function buatPermintaan(path: string): NextRequest {
  return new NextRequest(`https://myrepublic.example${path}`);
}

function siapkanDb(): void {
  const palsu = buatDbPalsu({
    promo: [
      { id: "promo-terbit", slug: "promo-terbit", sudahTerbit: true },
      { id: "promo-draf", slug: "promo-draf", sudahTerbit: false },
    ],
    paket: [
      { id: "paket-terbit", slug: "paket-terbit", sudahTerbit: true },
      { id: "paket-draf", slug: "paket-draf", sudahTerbit: false },
    ],
    admin_user: [{ id: "admin-uji" }],
  });
  mockGetDb.mockReturnValue(palsu.db);
}

beforeEach(async () => {
  vi.clearAllMocks();
  vi.resetModules();
  siapkanDb();
  mockAmbilPengguna.mockResolvedValue({ data: { user: null } });
  mockBuatKlienServer.mockReturnValue({
    auth: { getUser: mockAmbilPengguna },
  });
  ({ config, proxy } = await import("@/proxy"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("proxy detail promo dan paket", () => {
  test.each(["/promo/promo-terbit", "/paket/paket-terbit"])(
    "harus meneruskan slug terbit %s tanpa rewrite",
    async (path) => {
      const respons = await proxy(buatPermintaan(path));

      expect(respons.headers.get("x-middleware-rewrite")).toBeNull();
      expect(mockGetDb).toHaveBeenCalledTimes(1);
    }
  );

  test.each(["/promo/promo-draf", "/paket/paket-draf", "/promo/tidak-ada", "/paket/tidak-ada"])(
    "harus menulis ulang slug draf atau tidak ada %s ke halaman tidak ditemukan",
    async (path) => {
      const respons = await proxy(buatPermintaan(path));

      expect(respons.headers.get("x-middleware-rewrite")).toBe(
        "https://myrepublic.example/tidak-ditemukan"
      );
    }
  );

  test.each([
    "/promo/Promo_Terbit",
    "/promo/-promo-terbit",
    "/promo/promo--terbit",
    "/paket/paket%20terbit",
    `/promo/${"a".repeat(161)}`,
    "/paket/%E0%A4%A",
  ])("harus menolak format slug mustahil %s tanpa query database", async (path) => {
    const respons = await proxy(buatPermintaan(path));

    expect(respons.headers.get("x-middleware-rewrite")).toBe(
      "https://myrepublic.example/tidak-ditemukan"
    );
    expect(mockGetDb).not.toHaveBeenCalled();
  });

  test("harus fail-open ketika query database gagal", async () => {
    mockGetDb.mockImplementation(() => {
      throw new Error("database tidak tersedia");
    });

    for (let indeks = 0; indeks < 20; indeks += 1) {
      const respons = await proxy(buatPermintaan(`/promo/slug-unik-${indeks}`));
      expect(respons.headers.get("x-middleware-rewrite")).toBeNull();
    }
    expect(mockGetDb).toHaveBeenCalledTimes(1);
  });

  test("harus memakai satu refresh cache untuk banyak slug unik dalam satu masa cache", async () => {
    for (let indeks = 0; indeks < 50; indeks += 1) {
      const jenis = indeks % 2 === 0 ? "promo" : "paket";
      const respons = await proxy(buatPermintaan(`/${jenis}/slug-unik-${indeks}`));
      expect(respons.headers.get("x-middleware-rewrite")).toBe(
        "https://myrepublic.example/tidak-ditemukan"
      );
    }

    expect(mockGetDb).toHaveBeenCalledTimes(1);
  });

  test("harus mendeduplikasi refresh cache yang berjalan bersamaan", async () => {
    let selesaikanQuery: (baris: Array<{ slug: string }>) => void = () => undefined;
    const janjiBaris = new Promise<Array<{ slug: string }>>((selesai) => {
      selesaikanQuery = selesai;
    });
    const rantai: Record<string, unknown> = {};
    rantai.from = () => rantai;
    rantai.where = () => janjiBaris;
    mockGetDb.mockReturnValue({ select: vi.fn(() => rantai) });

    const janjiRespons = Promise.all(
      Array.from({ length: 20 }, (_, indeks) =>
        proxy(buatPermintaan(`/promo/slug-bersamaan-${indeks}`))
      )
    );
    expect(mockGetDb).toHaveBeenCalledTimes(1);
    selesaikanQuery([{ slug: "promo-terbit" }]);
    const daftarRespons = await janjiRespons;

    expect(
      daftarRespons.every(
        (respons) =>
          respons.headers.get("x-middleware-rewrite") ===
          "https://myrepublic.example/tidak-ditemukan"
      )
    ).toBe(true);
    expect(mockGetDb).toHaveBeenCalledTimes(1);
  });

  test("harus refresh cache setelah masa cache berakhir", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-20T00:00:00.000Z"));

    await proxy(buatPermintaan("/promo/promo-terbit"));
    await proxy(buatPermintaan("/promo/slug-unik"));
    expect(mockGetDb).toHaveBeenCalledTimes(1);

    vi.setSystemTime(new Date("2026-12-20T00:00:46.000Z"));
    await proxy(buatPermintaan("/paket/paket-terbit"));

    expect(mockGetDb).toHaveBeenCalledTimes(2);
  });

  test("harus fail-open setelah batas waktu ketika query database tidak selesai", async () => {
    vi.useFakeTimers();
    const rantai: Record<string, unknown> = {};
    rantai.from = () => rantai;
    rantai.where = () => new Promise(() => undefined);
    mockGetDb.mockReturnValue({ select: () => rantai });

    const janjiRespons = proxy(buatPermintaan("/paket/paket-terbit"));
    await vi.advanceTimersByTimeAsync(3_000);
    const respons = await janjiRespons;

    expect(respons.headers.get("x-middleware-rewrite")).toBeNull();
  });

  test.each(["getDb", "select"])(
    "harus pulih setelah backoff ketika %s melempar error sinkron",
    async (sumberError) => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-20T00:00:00.000Z"));
      if (sumberError === "getDb") {
        mockGetDb.mockImplementation(() => {
          throw new Error("database tidak tersedia");
        });
      } else {
        mockGetDb.mockReturnValue({
          select: () => {
            throw new Error("query tidak tersedia");
          },
        });
      }

      const responsGagal = await proxy(buatPermintaan("/promo/tidak-ada"));
      expect(responsGagal.headers.get("x-middleware-rewrite")).toBeNull();
      expect(mockGetDb).toHaveBeenCalledTimes(1);

      vi.setSystemTime(new Date("2026-12-20T00:00:46.000Z"));
      mockGetDb.mockReset();
      siapkanDb();
      const responsPulih = await proxy(buatPermintaan("/promo/tidak-ada"));

      expect(responsPulih.headers.get("x-middleware-rewrite")).toBe(
        "https://myrepublic.example/tidak-ditemukan"
      );
      expect(mockGetDb).toHaveBeenCalledTimes(1);
    }
  );

  test("harus menunggu database sehat yang lambat pada cold start agar slug salah tetap 404", async () => {
    vi.useFakeTimers();
    const rantai: Record<string, unknown> = {};
    rantai.from = () => rantai;
    rantai.where = () =>
      new Promise((selesai) => {
        setTimeout(() => selesai([{ slug: "promo-terbit" }]), 1_000);
      });
    mockGetDb.mockReturnValue({ select: vi.fn(() => rantai) });

    const janjiRespons = proxy(buatPermintaan("/promo/tidak-ada"));
    await vi.advanceTimersByTimeAsync(1_000);
    const respons = await janjiRespons;

    expect(respons.headers.get("x-middleware-rewrite")).toBe(
      "https://myrepublic.example/tidak-ditemukan"
    );
    expect(mockGetDb).toHaveBeenCalledTimes(1);
  });

  test("harus refresh baru setelah backoff ketika query database menggantung melewati batas waktu", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-20T00:00:00.000Z"));
    const rantai: Record<string, unknown> = {};
    rantai.from = () => rantai;
    rantai.where = () => new Promise(() => undefined);
    mockGetDb.mockReturnValue({ select: () => rantai });

    const janjiResponsMenggantung = proxy(buatPermintaan("/promo/tidak-ada"));
    await vi.advanceTimersByTimeAsync(3_000);
    const responsMenggantung = await janjiResponsMenggantung;
    expect(responsMenggantung.headers.get("x-middleware-rewrite")).toBeNull();
    expect(mockGetDb).toHaveBeenCalledTimes(1);

    vi.setSystemTime(new Date("2026-12-20T00:00:49.000Z"));
    mockGetDb.mockReset();
    siapkanDb();
    const responsPulih = await proxy(buatPermintaan("/promo/tidak-ada"));

    expect(responsPulih.headers.get("x-middleware-rewrite")).toBe(
      "https://myrepublic.example/tidak-ditemukan"
    );
    expect(mockGetDb).toHaveBeenCalledTimes(1);
  });

  test("harus memakai cache stale ketika refresh gagal setelah masa cache berakhir", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-20T00:00:00.000Z"));
    await proxy(buatPermintaan("/promo/promo-terbit"));

    vi.setSystemTime(new Date("2026-12-20T00:00:46.000Z"));
    mockGetDb.mockImplementation(() => {
      throw new Error("database tidak tersedia");
    });

    const responsTidakAda = await proxy(buatPermintaan("/promo/tidak-ada"));
    const responsTerbit = await proxy(buatPermintaan("/promo/promo-terbit"));

    expect(responsTidakAda.headers.get("x-middleware-rewrite")).toBe(
      "https://myrepublic.example/tidak-ditemukan"
    );
    expect(responsTerbit.headers.get("x-middleware-rewrite")).toBeNull();
    expect(mockGetDb).toHaveBeenCalledTimes(2);
  });

  test("harus memakai cache stale ketika refresh melewati batas waktu", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-20T00:00:00.000Z"));
    await proxy(buatPermintaan("/paket/paket-terbit"));

    vi.setSystemTime(new Date("2026-12-20T00:00:46.000Z"));
    const rantai: Record<string, unknown> = {};
    rantai.from = () => rantai;
    rantai.where = () => new Promise(() => undefined);
    mockGetDb.mockReturnValue({ select: () => rantai });

    const janjiRespons = proxy(buatPermintaan("/paket/tidak-ada"));
    await vi.advanceTimersByTimeAsync(3_000);
    const respons = await janjiRespons;

    expect(respons.headers.get("x-middleware-rewrite")).toBe(
      "https://myrepublic.example/tidak-ditemukan"
    );
    expect(mockGetDb).toHaveBeenCalledTimes(2);
  });

  test("harus memastikan seluruh slug promo dan paket seed cocok dengan regex proxy", () => {
    const seed = JSON.parse(
      readFileSync(resolve(process.cwd(), "data/seed-data.json"), "utf8")
    ) as {
      promo: Array<{ slug: string }>;
      paket: Array<{ slug: string }>;
    };
    expect(seed.promo).toHaveLength(9);
    expect(seed.paket).toHaveLength(44);
    expect(
      [...seed.promo, ...seed.paket].every(
        (item) => item.slug.length <= PANJANG_MAKSIMAL_SLUG && REGEX_SLUG.test(item.slug)
      )
    ).toBe(true);
  });

  test("harus meneruskan sesi admin dan cookie refresh ketika pengguna sudah masuk", async () => {
    mockBuatKlienServer.mockImplementation((_url, _kunci, opsi) => ({
      auth: {
        getUser: async () => {
          opsi.cookies.setAll([{ name: "sb-uji", value: "sesi-baru", options: { path: "/" } }]);
          return { data: { user: { id: "admin-uji" } } };
        },
      },
    }));
    const permintaan = new NextRequest("https://myrepublic.example/admin", {
      headers: { cookie: "sb-uji=sesi-lama" },
    });

    const respons = await proxy(permintaan);

    expect(respons.status).toBe(200);
    expect(respons.headers.get("location")).toBeNull();
    expect(respons.headers.get("set-cookie")).toContain("sb-uji=sesi-baru");
    expect(permintaan.cookies.get("sb-uji")?.value).toBe("sesi-baru");
    expect(mockGetDb).not.toHaveBeenCalled();
  });

  test("sesi admin terdaftar di login dialihkan ke dashboard", async () => {
    mockAmbilPengguna.mockResolvedValue({ data: { user: { id: "admin-uji" } } });
    const respons = await proxy(buatPermintaan("/admin/login"));
    expect(respons.status).toBe(307);
    expect(respons.headers.get("location")).toBe("https://myrepublic.example/admin");
  });

  test("sesi non-admin di login tetap di login tanpa loop", async () => {
    mockAmbilPengguna.mockResolvedValue({ data: { user: { id: "bukan-admin" } } });
    const respons = await proxy(buatPermintaan("/admin/login"));
    expect(respons.status).toBe(200);
    expect(respons.headers.get("location")).toBeNull();
  });

  test("sesi non-admin di login tetap melewati sanitasi next", async () => {
    mockAmbilPengguna.mockResolvedValue({ data: { user: { id: "bukan-admin" } } });
    const respons = await proxy(
      buatPermintaan("/admin/login?next=https%3A%2F%2Fjahat.example%2Fphishing")
    );
    expect(respons.status).toBe(307);
    expect(respons.headers.get("location")).toBe(
      "https://myrepublic.example/admin/login?next=%2Fadmin"
    );
  });

  test("harus mempertahankan matcher admin dan detail tanpa query slug untuk admin", async () => {
    expect(config.matcher).toEqual(["/admin/:path*", "/promo/:slug", "/paket/:slug"]);

    const respons = await proxy(buatPermintaan("/admin"));

    expect(respons.status).toBe(307);
    expect(respons.headers.get("location")).toBe(
      "https://myrepublic.example/admin/login?next=%2Fadmin"
    );
    expect(mockGetDb).not.toHaveBeenCalled();
    expect(mockAmbilPengguna).toHaveBeenCalledTimes(1);
  });
});
