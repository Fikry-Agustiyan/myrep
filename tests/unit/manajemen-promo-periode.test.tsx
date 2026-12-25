import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/lib/admin/aksi-promo", () => ({
  hapusPromoAdmin: vi.fn(),
  simpanPromoAdmin: vi.fn(),
  ubahTerbitPromoAdmin: vi.fn(),
}));

import { ManajemenPromo } from "@/components/admin/manajemen-promo";
import type { BarisPromoAdmin } from "@/lib/admin/aksi-promo";

function barisPromo(periode: string, tambahan: Partial<BarisPromoAdmin> = {}): BarisPromoAdmin {
  return {
    id: "00000000-0000-4000-8000-000000000201",
    slug: "promo-label-periode",
    nama: "Promo Label Periode",
    periode,
    periodeMulai: null,
    periodeSelesai: null,
    catatan: null,
    catatanPublik: null,
    deskripsi: "Deskripsi promo.",
    gambarUrl: null,
    sumber: "Admin CMS",
    sudahTerbit: true,
    ...tambahan,
  };
}

afterEach(() => {
  cleanup();
});

describe("Label periode ManajemenPromo", () => {
  test("harus menampilkan hitungan status promo terbit termasuk cek periode dan mengabaikan draf ketika daftar promo dirender", () => {
    render(
      <ManajemenPromo
        daftarPromoAwal={[
          barisPromo("Aktif", {
            id: "00000000-0000-4000-8000-000000000211",
            slug: "promo-aktif",
            nama: "Promo Aktif",
            periodeMulai: "2000-01-01",
            periodeSelesai: "2999-12-31",
          }),
          barisPromo("Cek periode", {
            id: "00000000-0000-4000-8000-000000000212",
            slug: "promo-cek-periode",
            nama: "Promo Cek Periode",
          }),
          barisPromo("Belum mulai", {
            id: "00000000-0000-4000-8000-000000000213",
            slug: "promo-belum-mulai",
            nama: "Promo Belum Mulai",
            periodeMulai: "2999-01-01",
            periodeSelesai: "2999-12-31",
          }),
          barisPromo("Berakhir", {
            id: "00000000-0000-4000-8000-000000000214",
            slug: "promo-berakhir",
            nama: "Promo Berakhir",
            periodeMulai: "2000-01-01",
            periodeSelesai: "2000-01-31",
          }),
          barisPromo("Draf aktif", {
            id: "00000000-0000-4000-8000-000000000215",
            slug: "promo-draf",
            nama: "Promo Draf",
            periodeMulai: "2000-01-01",
            periodeSelesai: "2999-12-31",
            sudahTerbit: false,
          }),
        ]}
        peran="admin"
        hariIniJakarta="2026-12-07"
      />
    );

    expect(
      screen.getByText(
        /Total 5 promo terdaftar \(4 terbit: 1 aktif, 1 cek periode, 1 belum mulai, 1 berakhir, 2 tayang publik\)/
      )
    ).toBeTruthy();
    expect(screen.queryByText(/promo publik hanya yang aktif/)).toBeNull();
  });

  test("harus menampilkan label periode sah tanpa tanggal terstruktur di tabel dan preview ketika admin mengedit promo", async () => {
    render(
      <ManajemenPromo
        daftarPromoAwal={[barisPromo("Selama persediaan masih ada")]}
        peran="admin"
        hariIniJakarta="2026-12-07"
      />
    );

    expect(screen.getByText("Selama persediaan masih ada")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: /Ubah|Edit/ }));

    const preview = screen.getByLabelText("Pratinjau langsung kartu promo");
    expect(within(preview).getByText("Selama persediaan masih ada")).toBeTruthy();
  });

  test("harus menyembunyikan teks periode internal lama di tabel dan preview ketika admin mengedit promo", async () => {
    render(
      <ManajemenPromo
        daftarPromoAwal={[barisPromo("Tidak tercantum di hasil pencarian")]}
        peran="admin"
        hariIniJakarta="2026-12-07"
      />
    );

    expect(screen.queryByText("Tidak tercantum di hasil pencarian")).toBeNull();
    expect(screen.getByText("Periode belum tercantum")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: /Ubah|Edit/ }));

    const preview = screen.getByLabelText("Pratinjau langsung kartu promo");
    expect(within(preview).queryByText("Tidak tercantum di hasil pencarian")).toBeNull();
    expect(within(preview).getByText("Periode belum tercantum")).toBeTruthy();
  });
});
