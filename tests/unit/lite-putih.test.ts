import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";
import { ambilTargetRevalidasi } from "@/lib/validasi/revalidasi-peta";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";

describe("kontrak lite putih", () => {
  it("harus mengalihkan rute dipangkas dan tidak menyediakan halamannya", async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    for (const source of [
      "/cek-lokasi",
      "/comparison",
      "/speed-test",
      "/berita",
      "/berita/:path*",
      "/cabang",
      "/provinsi",
      "/provinsi/:path*",
      "/daftar",
      "/pengaduan",
    ]) {
      expect(redirects).toContainEqual(expect.objectContaining({ source, statusCode: 301 }));
    }
    for (const rute of ["cek-lokasi", "speed-test", "berita", "cabang", "daftar", "pengaduan"]) {
      expect(existsSync(resolve(process.cwd(), `src/app/(public)/${rute}/page.tsx`))).toBe(false);
    }
  });

  it("harus memakai placeholder Masukkan email tanpa contoh email", () => {
    const form = readFileSync(
      resolve(process.cwd(), "src/components/admin/form-login-admin.tsx"),
      "utf8"
    );
    expect(form).toContain('placeholder="Masukkan email"');
    expect(form).not.toContain("admin@myrepublic.co.id");
  });

  it("harus merevalidasi layout dan halaman CTA ketika nomor WhatsApp CMS berubah", () => {
    const target = ambilTargetRevalidasi("kontak-sales").map((item) => item.path);
    expect(target).toEqual(
      expect.arrayContaining(["/", "/paket", "/promo", "/bisnis", "/bantuan", "/faq"])
    );
  });
  it("harus tanpa artefak fitur dipangkas dan tanpa nomor cadangan di src", () => {
    const berkas = readdirSync(resolve(process.cwd(), "src"), { recursive: true }).filter(
      (nama): nama is string => typeof nama === "string" && /\.(ts|tsx|css)$/.test(nama)
    );
    const isi = berkas
      .map((nama) => readFileSync(resolve(process.cwd(), "src", nama), "utf8"))
      .join("\n");
    expect(isi).not.toMatch(
      /6288981500818|skemaArea|skemaProvinsi|skemaCabang|skemaArtikel|skemaPendaftaran|skemaPengaduan|skemaQueryCekLokasi|perbandingan paket|tombol-bandingkan/
    );
  });

  it("harus menonaktifkan CTA WhatsApp ketika nomor CMS kosong", () => {
    expect(buatTautanWa(null, "Halo")).toBeNull();
    expect(buatTautanWa("", "Halo")).toBeNull();
    expect(buatTautanWa("081234567890", "Halo")).toContain("https://wa.me/6281234567890");
  });

  it("harus memakai nomor WhatsApp CMS perusahaan di semua lingkungan", () => {
    const isi = readFileSync(
      resolve(process.cwd(), "src/lib/katalog/ambil-konten-terbit.ts"),
      "utf8"
    );
    expect(isi).not.toContain("WA_UJI_PREVIEW");
    expect(isi).not.toMatch(/6280000000000|6281111111111/);
  });

  it("harus mengizinkan crawl publik preview agar noindex terbaca", () => {
    const sebelum = process.env.SITE_ENV;
    delete process.env.SITE_ENV;
    expect(robots()).toEqual({
      rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    });
    if (sebelum) process.env.SITE_ENV = sebelum;
  });

  it("harus mengosongkan sitemap ketika bukan official-prod", async () => {
    const sebelum = process.env.SITE_ENV;
    delete process.env.SITE_ENV;
    await expect(sitemap()).resolves.toEqual([]);
    if (sebelum) process.env.SITE_ENV = sebelum;
  });
});

describe("keamanan production lite", () => {
  it("harus memakai CSP enforce dan SEO sesuai lingkungan", async () => {
    const headers = (await nextConfig.headers?.()) ?? [];
    const semua = headers.flatMap((item) => item.headers);
    expect(semua).toContainEqual(expect.objectContaining({ key: "Content-Security-Policy" }));
    expect(semua).not.toContainEqual(
      expect.objectContaining({ key: "Content-Security-Policy-Report-Only" })
    );
    const sebelum = process.env.SITE_ENV;
    process.env.SITE_ENV = "official-prod";
    expect(robots()).toEqual(
      expect.objectContaining({
        rules: expect.objectContaining({ allow: "/", disallow: ["/admin", "/api"] }),
        sitemap: expect.stringContaining("/sitemap.xml"),
      })
    );
    if (sebelum) process.env.SITE_ENV = sebelum;
    else delete process.env.SITE_ENV;
  });
});

describe("seo official dan data publik tanpa seed", () => {
  it("harus index canonical official dan noindex preview", async () => {
    const { metadataSeo } = await import("@/lib/seo");
    const sebelum = process.env.SITE_ENV;
    process.env.SITE_ENV = "official-prod";
    expect(metadataSeo("/paket")).toMatchObject({
      alternates: { canonical: "/paket" },
      robots: { index: true, follow: true },
    });
    expect(robots()).toMatchObject({
      rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] },
    });
    delete process.env.SITE_ENV;
    expect(metadataSeo("/paket").robots).toEqual({ index: false, follow: false });
    if (sebelum) process.env.SITE_ENV = sebelum;
  });
  it("harus bebas seed-data dan checkedAt pada kode publik", () => {
    const berkas = [
      "src/app/(public)/paket/[slug]/page.tsx",
      "src/app/(public)/paket/page.tsx",
      "src/app/(public)/promo/[slug]/page.tsx",
      "src/app/(public)/tentang-kami/page.tsx",
      "src/app/sitemap.ts",
    ];
    for (const jalur of berkas) {
      const isi = readFileSync(resolve(process.cwd(), jalur), "utf8");
      expect(isi).not.toContain("seed-data");
      expect(isi).not.toContain("checkedAt");
      expect(isi).not.toContain("23 Desember 2026");
    }
  });
});
