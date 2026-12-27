import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const { mockSimpanKontakSalesAdmin } = vi.hoisted(() => ({
  mockSimpanKontakSalesAdmin: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/lib/admin/aksi-kontak-sales", () => ({
  simpanKontakSalesAdmin: mockSimpanKontakSalesAdmin,
}));

import { FormKontakSales } from "@/components/admin/form-kontak-sales";

const KONTAK_AWAL = {
  id: "kontak-1",
  kode: "utama",
  namaKontak: "Sales MyRepublic",
  nomorWa: "6281234567890",
  pesanPembukaUmum: "Halo Sales MyRepublic",
  diubahOleh: null,
  updatedAtIso: "2026-12-25T00:00:00.000Z",
};

function renderForm() {
  render(<FormKontakSales kontakAwal={KONTAK_AWAL} bisaUbah />);
}

function ubahNomor(nomor: string) {
  fireEvent.change(screen.getByLabelText("Nomor WhatsApp Aktif"), {
    target: { value: nomor },
  });
  fireEvent.click(screen.getByRole("button", { name: /Simpan Pengaturan/ }));
}

describe("konfirmasi perubahan nomor sales", () => {
  beforeEach(() => {
    mockSimpanKontakSalesAdmin.mockReset();
    mockSimpanKontakSalesAdmin.mockResolvedValue({
      sukses: true,
      data: { ...KONTAK_AWAL, nomorWa: "6281298765432" },
    });
  });

  afterEach(() => {
    cleanup();
  });

  test("perubahan nomor menampilkan nomor lama dan baru sebelum disimpan, batal tidak menyimpan", async () => {
    renderForm();
    ubahNomor("0812 9876 5432");

    const dialog = await screen.findByRole("alertdialog");
    expect(dialog.textContent).toContain("081234567890");
    expect(dialog.textContent).toContain("081298765432");
    expect(mockSimpanKontakSalesAdmin).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(mockSimpanKontakSalesAdmin).not.toHaveBeenCalled();
  });

  test("konfirmasi menyimpan nomor baru lalu menutup dialog", async () => {
    renderForm();
    ubahNomor("0812 9876 5432");

    fireEvent.click(await screen.findByRole("button", { name: "Simpan Nomor Baru" }));

    await waitFor(() => expect(mockSimpanKontakSalesAdmin).toHaveBeenCalledTimes(1));
    expect(mockSimpanKontakSalesAdmin).toHaveBeenCalledWith(
      expect.objectContaining({ nomor_wa: "0812 9876 5432" })
    );
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });

  test("nomor yang sama dalam format lokal langsung disimpan tanpa dialog", async () => {
    renderForm();
    ubahNomor("0812 3456 7890");

    await waitFor(() => expect(mockSimpanKontakSalesAdmin).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });
});
