import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TabelPerbandingan } from "@/components/tabel-perbandingan/tabel-perbandingan";
import type { PaketPublik } from "@/lib/katalog/cakupan-lokasi";

const paket: PaketPublik = {
  id: "velo",
  slug: "velo",
  nama: "Velo",
  kategori: "internet_only",
  subTab: null,
  kecepatanMbps: 150,
  kecepatanBoosterMbps: null,
  hargaBulananIdr: 250000,
  hargaTermasukPpn: false,
  hargaCoretIdr: null,
  idealPerangkat: "1-5 perangkat",
  maksPerangkat: null,
  addonGratis: ["wetv-vip"],
  labelUnggulan: null,
  benefit: ["Unlimited", "FREE WeTV"],
  catatanPublik: null,
  sudahTerbit: true,
  sumberSekunder: false,
};

const paketNexus: PaketPublik = {
  ...paket,
  id: "nexus",
  slug: "nexus",
  nama: "Nexus",
  kecepatanMbps: 300,
  hargaBulananIdr: 300000,
};

const paketPrime: PaketPublik = {
  ...paket,
  id: "prime",
  slug: "prime",
  nama: "Prime",
  kecepatanMbps: 500,
  hargaBulananIdr: 500000,
  addonGratis: ["vidio-platinum"],
  benefit: ["Unlimited", "FREE Vidio Platinum"],
  catatanPublik: "Harga promo terbatas",
};

describe("tabel perbandingan hanya perbedaan", () => {
  afterEach(cleanup);

  it("harus menyembunyikan atribut yang sama ketika toggle hanya perbedaan dinyalakan", () => {
    render(
      <TabelPerbandingan
        daftarPaket={[paket, paketNexus, paketPrime]}
        modePpn="termasuk"
        nomorWaSales="6281234567890"
        petaNamaAddon={{ "wetv-vip": "WeTV VIP", "vidio-platinum": "Vidio Platinum" }}
      />
    );

    expect(screen.getByText("5 dari 8 atribut berbeda")).toBeTruthy();
    expect(screen.getByRole("rowheader", { name: "Segmen" })).toBeTruthy();

    fireEvent.click(screen.getByRole("checkbox", { name: "Hanya perbedaan" }));

    expect(screen.queryByRole("rowheader", { name: "Segmen" })).toBeNull();
    expect(screen.queryByRole("rowheader", { name: "Kategori & Sub-Tab" })).toBeNull();
    expect(screen.queryByRole("rowheader", { name: "Ideal Perangkat" })).toBeNull();
    expect(screen.getByRole("rowheader", { name: "Kecepatan" })).toBeTruthy();
    expect(screen.getByRole("rowheader", { name: "Harga" })).toBeTruthy();
    expect(screen.getByRole("rowheader", { name: "Add-on Gratis" })).toBeTruthy();
    expect(screen.getByRole("rowheader", { name: "Benefit" })).toBeTruthy();
    expect(screen.getByRole("rowheader", { name: "Catatan" })).toBeTruthy();
    expect(screen.getByRole("rowheader", { name: "Aksi" })).toBeTruthy();

    fireEvent.click(screen.getByRole("checkbox", { name: "Hanya perbedaan" }));

    expect(screen.getByRole("rowheader", { name: "Segmen" })).toBeTruthy();
  });

  it("harus menonaktifkan toggle ketika hanya satu paket dibandingkan", () => {
    render(
      <TabelPerbandingan daftarPaket={[paket]} modePpn="termasuk" nomorWaSales="6281234567890" />
    );

    const toggle = screen.getByRole("checkbox", { name: "Hanya perbedaan" }) as HTMLInputElement;
    expect(toggle.disabled).toBe(true);
    expect(screen.getByText("Pilih minimal 2 paket untuk melihat perbedaan.")).toBeTruthy();
    expect(screen.getByRole("rowheader", { name: "Kecepatan" })).toBeTruthy();
  });

  it("harus memberi tahu tidak ada perbedaan ketika semua atribut sama", () => {
    render(
      <TabelPerbandingan
        daftarPaket={[paket, { ...paket, id: "velo-2", slug: "velo-2", nama: "Velo Dua" }]}
        modePpn="termasuk"
        nomorWaSales="6281234567890"
      />
    );

    expect(screen.getByText("0 dari 7 atribut berbeda")).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", { name: "Hanya perbedaan" }));

    expect(screen.getByText("Tidak ada perbedaan atribut antara paket terpilih.")).toBeTruthy();
    expect(screen.queryByRole("rowheader", { name: "Kecepatan" })).toBeNull();
    expect(screen.getByRole("rowheader", { name: "Aksi" })).toBeTruthy();
  });

  it("harus menampilkan semua atribut ketika paket menyusut dari dua ke satu saat toggle menyala", () => {
    const { rerender } = render(
      <TabelPerbandingan
        daftarPaket={[paket, paketNexus]}
        modePpn="termasuk"
        nomorWaSales="6281234567890"
      />
    );
    fireEvent.click(screen.getByRole("checkbox", { name: "Hanya perbedaan" }));
    expect(screen.queryByRole("rowheader", { name: "Segmen" })).toBeNull();

    rerender(
      <TabelPerbandingan daftarPaket={[paket]} modePpn="termasuk" nomorWaSales="6281234567890" />
    );

    const toggle = screen.getByRole("checkbox", { name: "Hanya perbedaan" }) as HTMLInputElement;
    expect(toggle.checked).toBe(false);
    expect(toggle.disabled).toBe(true);
    expect(screen.getByRole("rowheader", { name: "Segmen" })).toBeTruthy();
    expect(screen.getByRole("rowheader", { name: "Kecepatan" })).toBeTruthy();
    expect(screen.queryByText("Tidak ada perbedaan atribut antara paket terpilih.")).toBeNull();
  });

  it("harus membedakan booster dan dasar PPN ketika nilai tampilnya berbeda", () => {
    render(
      <TabelPerbandingan
        daftarPaket={[
          { ...paket, kecepatanBoosterMbps: 0 },
          {
            ...paket,
            id: "velo-booster",
            slug: "velo-booster",
            nama: "Velo Booster",
            kecepatanBoosterMbps: 300,
            hargaTermasukPpn: true,
          },
        ]}
        modePpn="termasuk"
        nomorWaSales="6281234567890"
      />
    );

    expect(screen.getByText("2 dari 7 atribut berbeda")).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", { name: "Hanya perbedaan" }));
    expect(screen.getByRole("rowheader", { name: "Kecepatan" })).toBeTruthy();
    expect(screen.getByRole("rowheader", { name: "Harga" })).toBeTruthy();
    expect(screen.queryByRole("rowheader", { name: "Segmen" })).toBeNull();
  });

  it("harus menganggap urutan add-on gratis sama ketika isinya sama", () => {
    render(
      <TabelPerbandingan
        daftarPaket={[
          { ...paket, addonGratis: ["wetv-vip", "vidio-platinum"] },
          {
            ...paket,
            id: "velo-urutan",
            slug: "velo-urutan",
            nama: "Velo Urutan",
            addonGratis: ["vidio-platinum", "wetv-vip"],
            kecepatanMbps: 300,
          },
        ]}
        modePpn="termasuk"
        nomorWaSales="6281234567890"
      />
    );

    fireEvent.click(screen.getByRole("checkbox", { name: "Hanya perbedaan" }));
    expect(screen.queryByRole("rowheader", { name: "Add-on Gratis" })).toBeNull();
    expect(screen.getByRole("rowheader", { name: "Kecepatan" })).toBeTruthy();
  });
});
