import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, test, vi } from "vitest";

const {
  mockVerifikasiAksesAdmin,
  mockBuatKlienService,
  mockCreateBrowserClient,
  mockCreateServerClient,
  mockCookieStore,
} = vi.hoisted(() => ({
  mockVerifikasiAksesAdmin: vi.fn(),
  mockBuatKlienService: vi.fn(),
  mockCreateBrowserClient: vi.fn(() => ({})),
  mockCreateServerClient: vi.fn(() => ({})),
  mockCookieStore: {
    getAll: vi.fn(() => []),
    set: vi.fn(),
  },
}));

vi.mock("@/lib/admin/rbac", () => ({
  verifikasiAksesAdmin: mockVerifikasiAksesAdmin,
}));

vi.mock("@/lib/supabase/klien-service", () => ({
  buatKlienSupabaseService: mockBuatKlienService,
}));

vi.mock("@supabase/ssr", () => ({
  createBrowserClient: mockCreateBrowserClient,
  createServerClient: mockCreateServerClient,
}));

vi.mock("next/headers", () => ({
  cookies: async () => mockCookieStore,
}));

import nextConfig from "../../next.config";
import { buatSignedUploadMedia, verifikasiUploadMedia } from "@/lib/admin/aksi-media";
import { buatKlienSupabaseBrowser } from "@/lib/supabase/klien-browser";
import { buatKlienSupabaseServer } from "@/lib/supabase/klien-server";
import { amankanOpsiCookie } from "@/lib/supabase/opsi-cookie";
import { ambilOriginHttpsMurni } from "@/lib/validasi/origin-situs";

function bacaBerkas(path: string): string {
  return readFileSync(resolve(process.cwd(), path), "utf8");
}

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("cookie sesi aman di produksi", () => {
  test("memaksa secure pada produksi dan mempertahankan opsi lain", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(amankanOpsiCookie({ path: "/", sameSite: "lax", secure: false })).toEqual({
      path: "/",
      sameSite: "lax",
      secure: true,
    });
    expect(amankanOpsiCookie()).toEqual({ secure: true });
  });

  test("tidak memaksa secure di luar produksi", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(amankanOpsiCookie({ path: "/" })).toEqual({ path: "/", secure: undefined });
  });

  test("klien browser dan server memakai cookieOptions secure produksi, proxy juga", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://proyek.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-uji");

    buatKlienSupabaseBrowser();
    expect(mockCreateBrowserClient).toHaveBeenCalledWith("https://proyek.supabase.co", "anon-uji", {
      cookieOptions: { secure: true },
    });

    await buatKlienSupabaseServer();
    const opsiServer = (mockCreateServerClient.mock.calls as unknown[][])[0]?.[2] as {
      cookieOptions: unknown;
      cookies: { setAll: (daftar: unknown[]) => void };
    };
    expect(opsiServer.cookieOptions).toEqual({ secure: true });
    opsiServer.cookies.setAll([{ name: "sb-uji", value: "sesi", options: { path: "/" } }]);
    expect(mockCookieStore.set).toHaveBeenCalledWith("sb-uji", "sesi", {
      path: "/",
      secure: true,
    });

    const proxy = bacaBerkas("src/proxy.ts");
    expect(proxy).toContain("cookieOptions: amankanOpsiCookie()");
    expect(proxy).toContain("respons.cookies.set(name, value, amankanOpsiCookie(options))");
  });
});

describe("header keamanan dan cache admin", () => {
  test("CSP memuat base-uri, form-action, frame-ancestors, dan object-src", async () => {
    const daftar = (await nextConfig.headers?.()) ?? [];
    const umum = daftar.find((item) => item.source === "/:path*");
    const csp = umum?.headers.find((item) => item.key === "Content-Security-Policy")?.value ?? "";
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
  });

  test("rute admin memakai Cache-Control no-store", async () => {
    const daftar = (await nextConfig.headers?.()) ?? [];
    for (const source of ["/admin/:path*", "/admin"]) {
      const aturan = daftar.find((item) => item.source === source);
      expect(aturan?.headers).toContainEqual({
        key: "Cache-Control",
        value: "no-store, max-age=0",
      });
    }
  });
});

describe("origin reset sandi", () => {
  test("menerima hanya origin https murni", () => {
    expect(ambilOriginHttpsMurni("https://www.myrepublic.co.id")).toBe(
      "https://www.myrepublic.co.id"
    );
    expect(ambilOriginHttpsMurni("https://www.myrepublic.co.id/")).toBe(
      "https://www.myrepublic.co.id"
    );
    expect(ambilOriginHttpsMurni("https://contoh.id:8443")).toBe("https://contoh.id:8443");
  });

  test("menolak http, path, query, fragment, kredensial, dan nilai kosong secara fail-closed", () => {
    for (const nilai of [
      "http://www.myrepublic.co.id",
      "https://www.myrepublic.co.id/admin",
      "https://www.myrepublic.co.id/?next=/admin",
      "https://www.myrepublic.co.id/#token",
      "https://user:pass@www.myrepublic.co.id",
      "javascript:alert(1)",
      "bukan-url",
      "",
      " https://www.myrepublic.co.id",
      null,
      undefined,
    ]) {
      expect(ambilOriginHttpsMurni(nilai)).toBeNull();
    }
    const aksiPengguna = bacaBerkas("src/lib/admin/aksi-pengguna.ts");
    expect(aksiPengguna).toContain("ambilOriginHttpsMurni(getEnvPublik().NEXT_PUBLIC_SITE_URL)");
    expect(aksiPengguna.indexOf("if (!origin)")).toBeLessThan(
      aksiPengguna.indexOf("resetPasswordForEmail")
    );
  });
});

describe("audit log upload media", () => {
  test("signed upload dan verifikasi berhasil tercatat tanpa token", async () => {
    mockVerifikasiAksesAdmin.mockResolvedValue({
      sukses: true,
      sesi: { id: "admin-1", email: "admin@contoh.id", peran: "editor" },
    });
    const bytesPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    mockBuatKlienService.mockReturnValue({
      storage: {
        from: () => ({
          createSignedUploadUrl: async (pathFile: string) => ({
            data: {
              path: pathFile,
              token: "token-rahasia",
              signedUrl: "https://storage.contoh/uji",
            },
            error: null,
          }),
          list: async () => ({
            data: [{ name: "uji.png", metadata: { size: bytesPng.byteLength } }],
            error: null,
          }),
          download: async () => ({
            data: { size: bytesPng.byteLength, arrayBuffer: async () => bytesPng.buffer },
            error: null,
          }),
          remove: async () => ({ data: [], error: null }),
          getPublicUrl: () => ({
            data: {
              publicUrl: "https://proyek.supabase.co/storage/v1/object/public/media/promo/uji.png",
            },
          }),
        }),
      },
    });
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);

    const hasilSigned = await buatSignedUploadMedia({
      folder: "promo",
      ekstensi: "png",
      ukuranByte: bytesPng.byteLength,
    });
    expect(hasilSigned.sukses).toBe(true);
    const hasilVerifikasi = await verifikasiUploadMedia("promo/uji.png");
    expect(hasilVerifikasi.sukses).toBe(true);

    const catatan = info.mock.calls.map((panggilan) => String(panggilan[0])).join("\n");
    expect(catatan).toContain("media_signed_upload_dibuat");
    expect(catatan).toContain("media_verifikasi_berhasil");
    expect(catatan).toContain("admin@contoh.id");
    expect(catatan).not.toContain("token-rahasia");
  });

  test("verifikasi yang ditolak tercatat dengan kode alasan", async () => {
    mockVerifikasiAksesAdmin.mockResolvedValue({
      sukses: true,
      sesi: { id: "admin-1", email: "admin@contoh.id", peran: "admin" },
    });
    const bytesPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    mockBuatKlienService.mockReturnValue({
      storage: {
        from: () => ({
          list: async () => ({
            data: [{ name: "palsu.jpg", metadata: { size: bytesPng.byteLength } }],
            error: null,
          }),
          download: async () => ({
            data: { size: bytesPng.byteLength, arrayBuffer: async () => bytesPng.buffer },
            error: null,
          }),
          remove: async () => ({ data: [], error: null }),
          getPublicUrl: () => ({ data: { publicUrl: "https://contoh.id/palsu.jpg" } }),
        }),
      },
    });
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);

    const hasil = await verifikasiUploadMedia("promo/palsu.jpg");
    expect(hasil.sukses).toBe(false);
    const catatan = info.mock.calls.map((panggilan) => String(panggilan[0])).join("\n");
    expect(catatan).toContain("media_verifikasi_ditolak");
    expect(catatan).toContain("promo/palsu.jpg");
  });
});

describe("migrasi bucket media", () => {
  test("membatasi ukuran dan mime bucket media secara idempoten dan terdaftar di jurnal", () => {
    const migrasi = bacaBerkas("db/migrations/0004_batasi-bucket-media.sql");
    expect(migrasi).toContain("storage.buckets");
    expect(migrasi).toContain("5242880");
    expect(migrasi).toContain("'image/jpeg', 'image/png', 'image/webp'");
    expect(migrasi).toContain("ON CONFLICT (id) DO UPDATE");
    expect(migrasi).toContain("information_schema.tables");
    const jurnal = bacaBerkas("db/migrations/meta/_journal.json");
    expect(jurnal).toContain("0004_batasi-bucket-media");
  });
});
