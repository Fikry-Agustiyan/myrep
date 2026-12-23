import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";
import { ambilTargetRevalidasi } from "@/lib/validasi/revalidasi-peta";

describe("kontrak lite putih", () => {
  it("harus mengalihkan rute dipangkas dan tidak menyediakan halamannya", async () => {
    const redirects = (await nextConfig.redirects?.()) ?? [];
    for (const source of ["/cek-lokasi", "/speed-test", "/berita", "/cabang", "/daftar"]) {
      expect(redirects).toContainEqual(expect.objectContaining({ source, permanent: true }));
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
});
