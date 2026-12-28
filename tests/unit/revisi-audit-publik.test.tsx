import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { KartuPromo } from "@/components/kartu-promo/kartu-promo";
import { GambarLogo } from "@/components/gambar-konten/gambar-logo";
import type { PromoPublik } from "@/lib/katalog/tipe-katalog";

const baca = (p: string) => readFileSync(resolve(process.cwd(), p), "utf8");
const promo: PromoPublik = {
  id: "1",
  slug: "gratis-internet-7-bulan-air",
  nama: "Gratis Internet 7 Bulan",
  periode: "Tanya Sales untuk periode terbaru",
  periodeMulai: null,
  periodeSelesai: null,
  catatanPublik: null,
  deskripsi: "Deskripsi.",
  gambarUrl: null,
};

describe("revisi temuan audit publik", () => {
  afterEach(cleanup);
  it("promo tanpa periode tidak menampilkan CTA Ambil promo", () => {
    render(<KartuPromo promo={promo} nomorWaSales="6281234567890" />);
    expect(screen.queryByRole("link", { name: /Ambil promo/ })).toBeNull();
    expect(screen.getByText(/Periode promo belum tercantum/)).toBeTruthy();
  });
  it("promo 400 Mbps menampilkan harga dari deskripsi CMS, bukan hardcode slug", () => {
    render(
      <KartuPromo
        promo={{
          ...promo,
          slug: "bebas-buffering-400-mbps",
          periodeMulai: "2026-01-01",
          deskripsi: "Harga final Rp333.000/bulan termasuk PPN 11% dari CMS.",
        }}
        nomorWaSales="6281234567890"
      />
    );
    expect(screen.getByText(/Rp333\.000\/bulan dari CMS/)).toBeTruthy();
  });
  it("estimator menyembunyikan OTT untuk Business", () => {
    const s = baca("src/components/paket/katalog-paket-interaktif.tsx");
    expect(s).toContain('paketTerpilihEstimator.kategori === "business"');
    expect(s).toContain("item-checkbox-addon-terpilih");
  });
  it("artwork promo400 disembunyikan, copy HTML tetap, logo hilang tanpa placeholder", () => {
    const { container } = render(
      <KartuPromo
        promo={{
          ...promo,
          slug: "bebas-buffering-400-mbps",
          nama: "Bebas Buffering 400 Mbps",
          gambarUrl: null,
          periodeMulai: "2026-01-01",
          deskripsi: "Harga final Rp333.000/bulan termasuk PPN 11% dari CMS.",
        }}
        nomorWaSales="6281234567890"
      />
    );
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText(/Rp333\.000\/bulan dari CMS/)).toBeTruthy();
    cleanup();
    const logo = render(
      <GambarLogo gambarUrl={null} alt="Logo Vision+" judul="Vision+" labelKategori="OTT" />
    );
    expect(logo.container.firstChild).toBeNull();
  });
  it("MyPlay coret disembunyikan, tier dan syarat label jujur, token kontras", () => {
    expect(baca("src/app/(public)/addon/page.tsx")).toContain('item.slug === "myplay" ? null');
    expect(baca("src/components/paket/katalog-paket-interaktif.tsx")).toContain(
      'addon.slug === "myplay" ? null'
    );
    expect(baca("src/components/kartu-paket/kartu-paket.tsx")).toContain(
      "Galaxy Ultimate menambah Vision+ Premium Sports"
    );
    expect(baca("src/components/kartu-paket/kartu-paket.tsx")).toContain(
      "BusinessPro untuk kebutuhan IP public static"
    );
    const detail = baca("src/app/(public)/promo/[slug]/page.tsx");
    expect(detail).toContain("Ringkasan Promo");
    expect(detail).toContain("Syarat lengkap promo");
    expect(detail).not.toContain("Ketentuan & Ringkasan Promo");
    expect(baca("src/styles/tokens.css")).toContain("--placeholder: #4d4d4d");
  });
  it("tabel Business hanya memuat aspek berdata dan hero punya ringkasan pilihan", () => {
    const s = baca("src/app/(public)/bisnis/page.tsx");
    expect(s).not.toContain("Belum tercantum di halaman Business resmi, konfirmasi Sales");
    expect(s).toContain("Tabel ini hanya");
    expect(s).toContain("belum tercantum di halaman Business resmi, jadi konfirmasi ke Sales");
    expect(s).toContain('aria-label="Ringkasan pilihan Business"');
  });
  it("label PPN tidak ganda dan tidak ada ternary identik", () => {
    const s = baca("src/components/paket/katalog-paket-interaktif.tsx");
    expect(s).not.toContain('? "total termasuk PPN" : "total termasuk PPN"');
    expect(s).not.toMatch(/total \$\{formatRupiah\([^)]+\)\} total termasuk PPN/);
    expect(s).toContain("total termasuk PPN 11%`");
  });
  it("skeleton loading detail tersedia dan statistik memakai koma desimal", () => {
    expect(baca("src/app/(public)/paket/[slug]/loading.tsx")).toContain("aria-busy");
    expect(baca("src/app/(public)/tentang-kami/page.tsx")).toContain("1,6 juta");
  });
});
