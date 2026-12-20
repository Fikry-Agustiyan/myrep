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

function barisPromo(periode: string): BarisPromoAdmin {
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
  };
}

afterEach(() => {
  cleanup();
});

describe("Label periode ManajemenPromo", () => {
  test("harus menampilkan label periode sah tanpa tanggal terstruktur di tabel dan preview ketika admin mengedit promo", async () => {
    render(
      <ManajemenPromo daftarPromoAwal={[barisPromo("Selama persediaan masih ada")]} peran="admin" />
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
