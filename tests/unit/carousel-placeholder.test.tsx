import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CarouselBannerBeranda } from "@/components/banner-beranda/carousel-banner-beranda";
import type { BannerBeranda } from "@/components/banner-beranda/persiapan-banner";

const daftarBanner: BannerBeranda[] = [
  {
    slug: "dicabut",
    judul: "Hanya 300 Ribu",
    alt: "Banner dicabut",
    gambar_url: "https://cdn.example.com/dicabut.jpg",
    tautan_tujuan: "/promo/dicabut",
    urutan: 0,
    sudah_terbit: true,
  },
  {
    slug: "pertama",
    judul: "Promo Pertama",
    alt: "Gambar promo pertama",
    gambar_url: "https://cdn.example.com/pertama.jpg",
    tautan_tujuan: "/promo/pertama",
    urutan: 1,
    sudah_terbit: true,
  },
  {
    slug: "kedua",
    judul: "Promo Kedua",
    alt: "Gambar promo kedua",
    gambar_url: "https://cdn.example.com/kedua.jpg",
    tautan_tujuan: "/promo/kedua",
    urutan: 2,
    sudah_terbit: true,
  },
];

afterEach(cleanup);

describe("placeholder carousel banner", () => {
  it("memakai filter penuh, label jumlah tayang, dan kontrol sejak awal", () => {
    render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    expect(screen.getByLabelText("1 dari 2: Promo Pertama")).toBeTruthy();
    expect(screen.queryByText("Hanya 300 Ribu")).toBeNull();
    expect(document.querySelectorAll("article img")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Banner berikutnya" }));
    expect(screen.getByLabelText("2 dari 2: Promo Kedua")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Jeda banner otomatis" }));
    expect(screen.getByRole("button", { name: "Putar banner otomatis" })).toBeTruthy();
  });
});
