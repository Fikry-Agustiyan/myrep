import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FooterPublik } from "@/components/footer-publik/footer-publik";
import { RailOtt } from "@/components/rail/rail-ott";

describe("footer dan rail hiburan beranda", () => {
  afterEach(cleanup);

  it("harus memakai copy footer netral tanpa klaim statis ketika dirender", () => {
    render(<FooterPublik />);

    expect(
      screen.getByText("MyRepublic Indonesia — Layanan internet fiber untuk rumah dan bisnis.")
    ).toBeTruthy();
    expect(screen.queryByText(/1:1 Simetris|100% Unlimited/)).toBeNull();
  });

  it("harus menampilkan judul OTT tanpa badge nomor dekoratif ketika dirender", () => {
    const daftarOtt = ["Netflix", "Disney+ Hotstar", "Vidio", "HBO GO", "Prime Video"].map(
      (nama, indeks) => ({
        id: `ott-${indeks + 1}`,
        slug: nama.toLowerCase().replace(/[^a-z]+/g, "-"),
        nama,
        tipe: "ott" as const,
        gambarUrl: null,
      })
    );

    const { container } = render(<RailOtt daftarOtt={daftarOtt} />);

    for (const item of daftarOtt) {
      expect(screen.getByRole("heading", { level: 3, name: item.nama })).toBeTruthy();
    }
    expect(container.textContent).not.toMatch(/\b0[1-5]\b/);
  });
});
