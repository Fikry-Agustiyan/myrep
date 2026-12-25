import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeaderPublik } from "@/components/header-publik/header-publik";
import { buttonVariants } from "@/components/ui/button";

const keadaan = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({ usePathname: () => keadaan.pathname }));

describe("header publik penanda halaman aktif", () => {
  afterEach(cleanup);

  it("menandai tautan persis sebagai halaman saat ini", () => {
    keadaan.pathname = "/promo";
    render(<HeaderPublik nomorWaSales={null} />);
    const tautan = screen.getAllByRole("link", { name: "Promo" });
    expect(tautan.length).toBeGreaterThan(0);
    for (const item of tautan) expect(item.getAttribute("aria-current")).toBe("page");
  });

  it("menandai rute turunan promo dan paket tanpa mengklaim halaman persis", () => {
    keadaan.pathname = "/promo/merdeka";
    render(<HeaderPublik nomorWaSales={null} />);
    for (const item of screen.getAllByRole("link", { name: "Promo" })) {
      expect(item.getAttribute("aria-current")).toBe("true");
    }
    cleanup();
    keadaan.pathname = "/paket/air100-hemat";
    render(<HeaderPublik nomorWaSales={null} />);
    expect(screen.getByRole("button", { name: /Paket/ }).getAttribute("aria-current")).toBe("true");
    expect(screen.getByRole("link", { name: "Promo" }).getAttribute("aria-current")).toBeNull();
  });

  it("tidak menandai apa pun di beranda", () => {
    keadaan.pathname = "/";
    const { container } = render(<HeaderPublik nomorWaSales={null} />);
    expect(container.querySelector("[aria-current]")).toBeNull();
  });
});

describe("hover tombol menurut peran", () => {
  it("secondary rest tint hover tint kuat dan chip aktif berborder primary", () => {
    const sekunder = buttonVariants({ variant: "secondary" });
    expect(sekunder).toContain("bg-secondary");
    expect(sekunder).toContain("hover:bg-[var(--primary-tint-kuat)]");
    expect(sekunder).not.toContain("hover:bg-[var(--primary-tint)]");
    const chip = buttonVariants({
      variant: "secondary",
      className: "border border-primary hover:bg-[var(--primary-tint-kuat)]",
    });
    expect(chip).toContain("hover:bg-[var(--primary-tint-kuat)]");
    expect(chip).not.toContain("hover:bg-[var(--primary-tint)]");
    expect(chip).toContain("border-primary");
  });
});
