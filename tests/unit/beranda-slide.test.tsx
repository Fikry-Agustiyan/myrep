import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CarouselBannerBeranda } from "@/components/banner-beranda/carousel-banner-penuh";

vi.mock("@/lib/katalog/ambil-konten-terbit", () => ({
  ambilTanggalHariIniTerbit: async () => "2026-12-24",
  ambilPaketTerbit: async () => [
    {
      id: "paket-1",
      slug: "value",
      nama: "Value",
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
    },
  ],
  ambilPromoTerbit: async () => [
    {
      id: "promo-1",
      slug: "promo-satu",
      nama: "Promo Satu",
      periode: "1 - 31 Desember 2026",
      periodeMulai: null,
      periodeSelesai: null,
      catatanPublik: null,
      deskripsi: "Deskripsi promo satu.",
      gambarUrl: null,
    },
    {
      id: "promo-2",
      slug: "promo-dua",
      nama: "Promo Dua",
      periode: "1 - 31 Desember 2026",
      periodeMulai: null,
      periodeSelesai: null,
      catatanPublik: null,
      deskripsi: "Deskripsi promo dua.",
      gambarUrl: null,
    },
  ],
  ambilChannelOttTerbit: async () => [
    { id: "ott-1", slug: "vidio", nama: "Vidio", tipe: "ott", gambarUrl: null },
    { id: "ott-2", slug: "viu", nama: "Viu", tipe: "ott", gambarUrl: null },
  ],
  ambilChannelTvTerbit: async () =>
    Array.from({ length: 20 }, (_, indeks) => ({
      id: `channel-${indeks + 1}`,
      nomor: indeks + 1,
      nama: `Channel ${indeks + 1}`,
      gambarUrl: null,
    })),
  ambilFaqTerbit: async () => [
    {
      id: "faq-1",
      slug: "faq-satu",
      topik: "Berlangganan",
      pertanyaan: "Bagaimana cara berlangganan?",
      jawaban: "Hubungi Sales melalui WhatsApp.",
      urutan: 1,
    },
  ],
  ambilKontakSalesAktif: async () => ({
    kode: "utama",
    namaKontak: "Sales MyRepublic",
    nomorWa: "6281200000000",
    pesanPembukaUmum: "Halo Sales MyRepublic.",
  }),
  ambilBannerBerandaTerbit: async () => [
    {
      id: "banner-1",
      slug: "banner-satu",
      judul: "Banner Satu",
      alt: "Gambar banner satu",
      gambarUrl: "https://cdn.example.com/banner-satu.jpg",
      tautanTujuan: "/promo/promo-satu",
      urutan: 1,
    },
  ],
}));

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

describe("beranda slide", () => {
  it("harus mengurutkan banner, paket, promo, hiburan, penghargaan, FAQ, lalu ketersediaan tanpa business", async () => {
    const { default: BerandaPage } = await import("@/app/(public)/page");
    const { container } = render(await BerandaPage());

    expect(screen.getAllByRole("heading", { level: 2 }).map((judul) => judul.textContent)).toEqual([
      "Paket Rumah Unggulan",
      "Promo",
      "2 Layanan/Varian OTT",
      "20 Channel TV",
      "Penghargaan & Sertifikasi",
      "Pertanyaan yang Sering Diajukan",
      "Ketersediaan Layanan",
    ]);
    expect(screen.getByText("ISO 27001")).toBeTruthy();
    expect(screen.queryByText(/MyRepublic Business/)).toBeNull();
    expect(container.querySelector('a[href="/bisnis"]')).toBeNull();
    expect(screen.getByRole("region", { name: "Daftar promo" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Lihat Detail Promo Promo Satu" }).getAttribute("href")
    ).toBe("/promo/promo-satu");
    expect(
      screen.getByRole("link", { name: /Tanyakan ketersediaan/ }).getAttribute("href")
    ).toContain("6281200000000");
  });

  it("harus menampilkan channel sebagai slide ringkas dengan tautan detail", async () => {
    const { default: BerandaPage } = await import("@/app/(public)/page");
    render(await BerandaPage());

    expect(screen.getByRole("region", { name: "Daftar channel TV pilihan" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 3, name: "Channel 18" })).toBeTruthy();
    expect(screen.queryByRole("heading", { level: 3, name: "Channel 19" })).toBeNull();
    expect(screen.getByRole("link", { name: /Lihat Detail Channel/ }).getAttribute("href")).toBe(
      "/channel-ott"
    );
  });

  it("harus menampilkan panah sisi dan dots untuk lebih dari lima banner tanpa judul, counter, dan pause terlihat", () => {
    const daftarBanner = Array.from({ length: 7 }, (_, indeks) => ({
      slug: `banner-${indeks + 1}`,
      judul: `Banner ${indeks + 1}`,
      alt: `Gambar banner ${indeks + 1}`,
      gambar_url: `https://cdn.example.com/banner-${indeks + 1}.jpg`,
      tautan_tujuan: `/promo/banner-${indeks + 1}`,
      urutan: indeks + 1,
      sudah_terbit: true,
    }));
    render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);

    expect(screen.getByRole("button", { name: "Banner sebelumnya" }).className).toContain(
      "bottom-0.5 left-0"
    );
    expect(screen.getByRole("button", { name: "Banner sebelumnya" }).className).toContain(
      "md:left-1"
    );
    expect(screen.getByRole("button", { name: "Banner berikutnya" }).className).toContain(
      "right-14 bottom-0.5"
    );
    expect(screen.getByRole("button", { name: "Banner berikutnya" }).className).toContain(
      "md:right-1"
    );
    expect(screen.getAllByRole("button", { name: /^Tampilkan banner/ })).toHaveLength(7);
    expect(screen.getByText("Banner 1 dari 7: Banner 1").className).toBe("sr-only");
    expect(screen.getByRole("button", { name: "Jeda banner otomatis" }).className).toContain(
      "tombol-jeda"
    );
  });
});
