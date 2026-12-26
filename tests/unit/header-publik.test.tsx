import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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

  it("menandai Beranda sebagai halaman saat ini di beranda", () => {
    keadaan.pathname = "/";
    render(<HeaderPublik nomorWaSales="6281234567890" />);
    const beranda = screen.getByRole("link", { name: /^Beranda$/ });
    expect(beranda.getAttribute("href")).toBe("/");
    expect(beranda.getAttribute("aria-current")).toBe("page");
    expect(
      screen.getByRole("link", { name: "WA Sales, chat WhatsApp Sales" }).getAttribute("href")
    ).toContain("https://wa.me/6281234567890");
  });

  it("klik kategori query dari halaman paket menutup drawer dan fokus kembali ke hamburger", () => {
    keadaan.pathname = "/paket";
    render(<HeaderPublik nomorWaSales="6281234567890" />);
    const hamburger = screen.getByRole("button", { name: "Buka menu navigasi" });
    fireEvent.click(hamburger);
    const drawer = screen.getByRole("navigation", { name: "Navigasi Mobile" });
    expect(drawer).toBeTruthy();
    const tautanDrawer = Array.from(drawer.querySelectorAll("a")).map((item) =>
      item.textContent?.trim()
    );
    expect(tautanDrawer[0]).toBe("Beranda");
    fireEvent.click(screen.getByRole("link", { name: /^Internet \+ Streaming$/ }));
    expect(screen.queryByRole("navigation", { name: "Navigasi Mobile" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Buka menu navigasi" }));
  });

  it("drawer tidak terbuka sendiri saat kembali ke pathname sebelumnya", () => {
    keadaan.pathname = "/paket";
    const { rerender } = render(<HeaderPublik nomorWaSales="6281234567890" />);
    fireEvent.click(screen.getByRole("button", { name: "Buka menu navigasi" }));
    expect(screen.getByRole("navigation", { name: "Navigasi Mobile" })).toBeTruthy();

    keadaan.pathname = "/promo";
    rerender(<HeaderPublik nomorWaSales="6281234567890" />);
    expect(screen.queryByRole("navigation", { name: "Navigasi Mobile" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "Buka menu navigasi" }).getAttribute("aria-expanded")
    ).toBe("false");

    keadaan.pathname = "/paket";
    rerender(<HeaderPublik nomorWaSales="6281234567890" />);
    expect(screen.queryByRole("navigation", { name: "Navigasi Mobile" })).toBeNull();
    const hamburger = screen.getByRole("button", { name: "Buka menu navigasi" });
    expect(hamburger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).not.toBe(hamburger);

    fireEvent.click(hamburger);
    expect(screen.getByRole("navigation", { name: "Navigasi Mobile" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Tutup menu navigasi" }));
    expect(screen.queryByRole("navigation", { name: "Navigasi Mobile" })).toBeNull();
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
