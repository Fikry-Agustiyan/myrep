import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CarouselBannerBeranda } from "@/components/banner-beranda/carousel-banner-penuh";
import {
  bandingkanPaketKatalog,
  isBannerBerandaTayang,
  pilihPaketUnggulanBeranda,
  type PaketPublik,
} from "@/lib/katalog/tipe-katalog";
import { metadataSeo, potongDeskripsiMetadata } from "@/lib/seo";

function buatPaket(ubahan: Partial<PaketPublik>): PaketPublik {
  return {
    id: ubahan.slug ?? "paket",
    slug: "paket",
    nama: "Paket",
    kategori: "internet_only",
    subTab: null,
    kecepatanMbps: 100,
    kecepatanBoosterMbps: null,
    hargaBulananIdr: 200000,
    hargaTermasukPpn: false,
    hargaCoretIdr: null,
    idealPerangkat: null,
    maksPerangkat: null,
    addonGratis: [],
    labelUnggulan: null,
    benefit: [],
    catatanPublik: null,
    sudahTerbit: true,
    sumberSekunder: false,
    ...ubahan,
  };
}

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, "scrollTo", {
    configurable: true,
    value: vi.fn(),
  });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

afterEach(cleanup);

describe("perbaikan metadata, urutan, dan sapaan", () => {
  it("harus eager hanya banner aktif, tetangga lazy", () => {
    const daftarBanner = [1, 2, 3].map((nomor) => ({
      slug: `banner-${nomor}`,
      judul: `Banner ${nomor}`,
      alt: `Gambar banner ${nomor}`,
      gambar_url: `https://cdn.example.com/banner-${nomor}.jpg`,
      tautan_tujuan: `/promo/banner-${nomor}`,
      urutan: nomor,
      sudah_terbit: true,
    }));
    vi.useFakeTimers();
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    expect(container.querySelectorAll("img")).toHaveLength(1);
    act(() => vi.advanceTimersByTime(2500));
    const gambar = [...container.querySelectorAll("img")];
    expect(gambar).toHaveLength(3);
    vi.useRealTimers();
    expect(gambar.map((item) => item.getAttribute("loading"))).toEqual(["eager", "lazy", "lazy"]);
    expect(gambar[0].getAttribute("fetchpriority")).toBe("high");
  });

  it("harus prioritas pada gambar detail promo", () => {
    const isi = readFileSync(
      resolve(process.cwd(), "src/app/(public)/promo/[slug]/page.tsx"),
      "utf8"
    );
    expect(isi).toContain('rasio="kartu"\n                prioritas');
  });

  it("harus memilih unggulan beranda dari label dulu lalu harga termurah", () => {
    const daftar = [
      buatPaket({ slug: "murah-tanpa-label", hargaBulananIdr: 100000 }),
      buatPaket({ slug: "label-mahal", labelUnggulan: "Terpopuler", hargaBulananIdr: 400000 }),
      buatPaket({ slug: "label-murah", labelUnggulan: "Pilihan", hargaBulananIdr: 300000 }),
      buatPaket({ slug: "tanpa-harga", labelUnggulan: "Baru", hargaBulananIdr: null }),
      buatPaket({ slug: "sedang-tanpa-label", hargaBulananIdr: 200000 }),
    ];
    expect(pilihPaketUnggulanBeranda(daftar).map((paket) => paket.slug)).toEqual([
      "label-murah",
      "label-mahal",
      "tanpa-harga",
    ]);
    expect(
      pilihPaketUnggulanBeranda(daftar.filter((paket) => !paket.labelUnggulan)).map(
        (paket) => paket.slug
      )
    ).toEqual(["murah-tanpa-label", "sedang-tanpa-label"]);
  });

  it("harus mengurutkan katalog kategori dulu baru kecepatan dan harga", () => {
    const daftar = [
      buatPaket({ slug: "bisnis-cepat", kategori: "business", kecepatanMbps: 1000 }),
      buatPaket({ slug: "streaming", kategori: "internet_streaming", kecepatanMbps: 50 }),
      buatPaket({ slug: "internet-cepat", kecepatanMbps: 500 }),
      buatPaket({ slug: "internet-lambat", kecepatanMbps: 50 }),
      buatPaket({ slug: "gamer", kategori: "mygamer", kecepatanMbps: 250 }),
    ];
    expect([...daftar].sort(bandingkanPaketKatalog).map((paket) => paket.slug)).toEqual([
      "internet-lambat",
      "internet-cepat",
      "streaming",
      "gamer",
      "bisnis-cepat",
    ]);
  });

  it("harus menempatkan paket tanpa harga pada posisi kecepatannya", () => {
    const daftar = [
      buatPaket({ slug: "velo", kecepatanMbps: 150, hargaBulananIdr: 250000 }),
      buatPaket({ slug: "neo", kecepatanMbps: 100, hargaBulananIdr: null }),
      buatPaket({ slug: "nexus", kecepatanMbps: 300, hargaBulananIdr: 300000 }),
      buatPaket({
        slug: "business-50",
        kategori: "business",
        kecepatanMbps: 50,
        hargaBulananIdr: 634000,
      }),
      buatPaket({
        slug: "business-20",
        kategori: "business",
        kecepatanMbps: 20,
        hargaBulananIdr: null,
      }),
    ];
    expect([...daftar].sort(bandingkanPaketKatalog).map((paket) => paket.slug)).toEqual([
      "neo",
      "velo",
      "nexus",
      "business-20",
      "business-50",
    ]);
  });

  it("harus menyembunyikan banner di luar periode tampilnya", () => {
    expect(isBannerBerandaTayang("2026-12-07", "2026-12-31", "2026-12-28")).toBe(true);
    expect(isBannerBerandaTayang("2026-12-07", "2026-12-31", "2027-01-01")).toBe(false);
    expect(isBannerBerandaTayang("2027-01-01", null, "2026-12-28")).toBe(false);
    expect(isBannerBerandaTayang(null, null, "2026-12-28")).toBe(true);
  });

  it("harus satu sumber title dan deskripsi untuk meta, open graph, dan twitter", () => {
    const deskripsiPanjang = `Promo ${"internet fiber cepat ".repeat(12)}untuk rumah Anda.`;
    const metadata = metadataSeo("/promo/contoh", {
      title: "Promo Contoh | Promo MyRepublic",
      description: deskripsiPanjang,
      images: [{ url: "https://cdn.example.com/promo contoh.jpg", alt: "Promo Contoh" }],
    });
    expect(metadata.title).toBe("Promo Contoh | Promo MyRepublic");
    expect(metadata.description).toBe(potongDeskripsiMetadata(deskripsiPanjang));
    expect(String(metadata.description).length).toBeLessThanOrEqual(155);
    expect(metadata.openGraph).toMatchObject({
      title: metadata.title,
      description: metadata.description,
    });
    expect(metadata.twitter).toMatchObject({
      card: "summary_large_image",
      title: metadata.title,
      description: metadata.description,
      images: ["https://cdn.example.com/promo%20contoh.jpg"],
    });
  });

  it("harus title pendek dan deskripsi maksimal 155 pada halaman publik", () => {
    const berkas = [
      resolve(process.cwd(), "src/app/layout.tsx"),
      ...readdirSync(resolve(process.cwd(), "src/app/(public)"), {
        recursive: true,
        encoding: "utf8",
      })
        .filter((nama) => nama.endsWith("page.tsx"))
        .map((nama) => resolve(process.cwd(), "src/app/(public)", nama)),
    ];
    for (const satuBerkas of berkas) {
      const isi = readFileSync(satuBerkas, "utf8");
      for (const cocok of isi.matchAll(/title:\s*"([^"]+)"/g)) {
        expect(cocok[1].length, satuBerkas).toBeLessThanOrEqual(60);
      }
      for (const cocok of isi.matchAll(/description:\s*\n?\s*"([^"]+)"/g)) {
        expect(cocok[1].length, satuBerkas).toBeLessThanOrEqual(155);
      }
      if (isi.includes("metadataSeo(")) {
        expect(isi.match(/title:/g), satuBerkas).toHaveLength(1);
        expect(isi.match(/description:/g), satuBerkas).toHaveLength(1);
      }
    }
  });

  it("harus menyapa Anda dan memuat font weight 500", () => {
    const berkasPublik = readdirSync(resolve(process.cwd(), "src"), {
      recursive: true,
      encoding: "utf8",
    })
      .filter((nama) => nama.endsWith(".tsx"))
      .map((nama) => resolve(process.cwd(), "src", nama));
    for (const satuBerkas of berkasPublik) {
      expect(readFileSync(satuBerkas, "utf8"), satuBerkas).not.toMatch(/\bkamu\b/i);
    }
    const font = readFileSync(resolve(process.cwd(), "src/styles/fonts.ts"), "utf8");
    expect(font).toContain('weight: ["400", "500", "600", "700"]');
  });
});
