import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("@/lib/katalog/ambil-konten-terbit", () => ({
  ambilKontakSalesAktif: async () => ({
    kode: "utama",
    namaKontak: "Sales",
    nomorWa: "6281200000000",
    pesanPembukaUmum: "Halo",
  }),
}));
import HalamanTidakDitemukanPublik, { metadata as metadataPublik } from "@/app/(public)/not-found";
import HalamanTidakDitemukan, { metadata as metadataRoot } from "@/app/not-found";

beforeAll(() => {
  Object.defineProperty(window, "IntersectionObserver", {
    configurable: true,
    value: class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  });
});

afterEach(() => {
  cleanup();
});

describe("halaman tidak ditemukan", () => {
  it("harus menampilkan konten dan tautan pulih tanpa chrome ketika dirender di layout publik", () => {
    const { container } = render(<HalamanTidakDitemukanPublik />);

    expect(screen.getByRole("heading", { name: "Halaman Tidak Ditemukan" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Kembali ke Beranda" }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("link", { name: "Lihat Paket" }).getAttribute("href")).toBe("/paket");
    expect(container.querySelectorAll("header")).toHaveLength(0);
    expect(container.querySelectorAll("footer")).toHaveLength(0);
    expect(container.querySelectorAll("main")).toHaveLength(0);
  });

  it("harus menampilkan tepat satu header dan footer ketika rute tidak dikenal dirender dari root", async () => {
    const { container } = render(await HalamanTidakDitemukan());

    expect(screen.getByRole("heading", { name: "Halaman Tidak Ditemukan" })).toBeTruthy();
    expect(container.querySelectorAll("header")).toHaveLength(1);
    expect(container.querySelectorAll("footer")).toHaveLength(1);
    expect(container.querySelectorAll("#footer-publik")).toHaveLength(1);
    expect(container.querySelectorAll("main")).toHaveLength(1);
    expect(container.querySelectorAll("main#konten-utama")).toHaveLength(1);
  });

  it("harus memakai title khusus halaman tidak ditemukan pada root dan layout publik", () => {
    expect(metadataRoot.title).toBe("Halaman Tidak Ditemukan | MyRepublic Indonesia");
    expect(metadataPublik.title).toBe("Halaman Tidak Ditemukan | MyRepublic Indonesia");
  });
});
