import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FaqAccordion } from "@/components/faq/faq-accordion";
import { FooterPublik } from "@/components/footer-publik/footer-publik";

vi.mock("next/navigation", () => ({ usePathname: () => "/admin/faq" }));

const daftarFaq = [
  {
    id: "1",
    slug: "tagihan",
    topik: "Tagihan",
    pertanyaan: "Kapan tagihan terbit?",
    jawaban: "Setiap bulan.",
    urutan: 1,
  },
  {
    id: "2",
    slug: "instalasi",
    topik: "Instalasi",
    pertanyaan: "Berapa lama instalasi?",
    jawaban: "H+1 setelah pendaftaran.",
    urutan: 2,
  },
];

describe("faq pencarian satu kolom", () => {
  afterEach(cleanup);
  it("harus menyaring pertanyaan jawaban dan topik ketika kata kunci diketik", () => {
    render(<FaqAccordion daftarFaq={daftarFaq} tampilkanTautanSemua={false} tampilkanPencarian />);
    fireEvent.change(screen.getByLabelText("Cari pertanyaan"), { target: { value: "H+1" } });
    expect(screen.getByRole("status").textContent).toContain("Menampilkan 1 dari 2 pertanyaan");
    expect(screen.queryByText(/Kapan tagihan/)).toBeNull();
    expect(screen.getByText(/Berapa lama instalasi/)).toBeTruthy();
  });
  it("harus menampilkan keadaan kosong dan reset ketika tidak ada hasil", () => {
    render(<FaqAccordion daftarFaq={daftarFaq} tampilkanTautanSemua={false} tampilkanPencarian />);
    fireEvent.change(screen.getByLabelText("Cari pertanyaan"), { target: { value: "xyz" } });
    expect(screen.getByText(/Tidak ada pertanyaan yang cocok/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reset Pencarian" }));
    expect(screen.getByRole("status").textContent).toContain("Menampilkan 2 dari 2 pertanyaan");
    expect(document.activeElement).toBe(screen.getByLabelText("Cari pertanyaan"));
  });
  it("harus menyembunyikan keadaan kosong dan reset ketika daftar FAQ kosong tanpa pencarian", () => {
    render(<FaqAccordion daftarFaq={[]} tampilkanTautanSemua={false} tampilkanPencarian />);
    expect(screen.queryByText(/Tidak ada pertanyaan yang cocok/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Reset Pencarian" })).toBeNull();
    cleanup();
    render(<FaqAccordion daftarFaq={[]} />);
    expect(screen.queryByText(/Tidak ada pertanyaan yang cocok/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Reset Pencarian" })).toBeNull();
  });
  it("harus membuka jawaban berdasarkan id ketika hasil pencarian berubah", () => {
    render(<FaqAccordion daftarFaq={daftarFaq} tampilkanTautanSemua={false} tampilkanPencarian />);
    fireEvent.click(screen.getByRole("button", { name: /Berapa lama instalasi/ }));
    expect(screen.getByText("H+1 setelah pendaftaran.")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Berapa lama instalasi/ }).getAttribute("aria-expanded")
    ).toBe("true");
  });
});

describe("footer fungsional", () => {
  afterEach(cleanup);
  it("harus menautkan semua rute publik utama dan kembali ke atas ketika dirender", () => {
    render(<FooterPublik nomorWaSales="6281200000000" />);
    for (const [nama, href] of [
      ["Paket Rumah", "/paket"],
      ["Business", "/bisnis"],
      ["FAQ", "/faq"],
      ["Promo", "/promo"],
    ] as const) {
      expect(screen.getByRole("link", { name: nama }).getAttribute("href")).toBe(href);
    }
    expect(screen.getByRole("link", { name: "Kembali ke Atas" }).getAttribute("href")).toBe(
      "#konten-utama"
    );
    expect(screen.getByRole("link", { name: /Telepon Call Center/ }).getAttribute("href")).toBe(
      "tel:1500818"
    );
  });
});

vi.mock("@/lib/admin/aksi-auth", () => ({ keluarAdmin: vi.fn() }));
import { ShellAdminNav } from "@/components/admin/shell-admin-nav";

describe("shell admin polish", () => {
  afterEach(cleanup);
  it("harus menandai menu aktif dan target skip link ketika dirender", () => {
    const { container } = render(
      <ShellAdminNav
        sesi={{ email: "admin@contoh.id", peran: "admin" } as never}
        daftarMenu={[
          { href: "/admin", label: "Dashboard", ikon: "dashboard" },
          { href: "/admin/faq", label: "FAQ", ikon: "faq" },
        ]}
        judulHalaman="FAQ"
      >
        <p>Isi</p>
      </ShellAdminNav>
    );
    expect(screen.getByRole("link", { name: "FAQ" }).getAttribute("aria-current")).toBe("page");
    expect(container.querySelector("#konten-admin")?.getAttribute("tabindex")).toBe("-1");
    fireEvent.click(screen.getByRole("button", { name: "Buka menu admin" }));
    expect(screen.getByRole("navigation", { name: "Navigasi Admin Mobile" })).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("navigation", { name: "Navigasi Admin Mobile" })).toBeNull();
  });
});
