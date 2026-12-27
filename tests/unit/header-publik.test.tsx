import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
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

describe("drawer mobile", () => {
  afterEach(cleanup);

  it("tidak menandai Beranda di rute selain beranda", () => {
    keadaan.pathname = "/promo";
    render(<HeaderPublik nomorWaSales={null} />);
    expect(screen.getByRole("link", { name: /^Beranda$/ }).getAttribute("aria-current")).toBeNull();
  });

  it("tombol tutup di dalam drawer menutup dan fokus kembali ke hamburger", () => {
    keadaan.pathname = "/promo";
    render(<HeaderPublik nomorWaSales="6281234567890" />);
    fireEvent.click(screen.getByRole("button", { name: "Buka menu navigasi" }));
    fireEvent.click(screen.getByRole("button", { name: "Tutup menu" }));
    expect(screen.queryByRole("navigation", { name: "Navigasi Mobile" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Buka menu navigasi" }));
  });

  it("membuat WA bar mobile inert saat drawer terbuka dan Escape menutup dengan fokus hamburger", () => {
    keadaan.pathname = "/promo";
    render(<HeaderPublik nomorWaSales="6281234567890" />);
    fireEvent.click(screen.getByRole("button", { name: "Buka menu navigasi" }));
    const waBar = document.querySelector<HTMLElement>("#wa-navbar-mobile");
    expect(waBar?.inert).toBe(true);
    expect(screen.getByRole("button", { name: "Tutup menu navigasi" }).inert).not.toBe(true);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("navigation", { name: "Navigasi Mobile" })).toBeNull();
    expect(waBar?.inert).toBe(false);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Buka menu navigasi" }));
  });

  it("mengunci scroll html dan body saat drawer terbuka lalu memulihkannya", () => {
    keadaan.pathname = "/promo";
    document.documentElement.style.overflow = "auto";
    document.body.style.overflow = "scroll";
    try {
      render(<HeaderPublik nomorWaSales="6281234567890" />);
      fireEvent.click(screen.getByRole("button", { name: "Buka menu navigasi" }));
      expect(document.documentElement.style.overflow).toBe("hidden");
      expect(document.body.style.overflow).toBe("hidden");
      fireEvent.click(screen.getByRole("button", { name: "Tutup menu navigasi" }));
      expect(document.documentElement.style.overflow).toBe("auto");
      expect(document.body.style.overflow).toBe("scroll");
    } finally {
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    }
  });

  it("klik modifier dan klik tengah tautan drawer tidak menutup drawer", () => {
    keadaan.pathname = "/paket";
    render(<HeaderPublik nomorWaSales="6281234567890" />);
    fireEvent.click(screen.getByRole("button", { name: "Buka menu navigasi" }));
    const tautan = screen.getByRole("link", { name: /^Internet \+ Streaming$/ });
    for (const opsi of [
      { ctrlKey: true },
      { metaKey: true },
      { shiftKey: true },
      { altKey: true },
      { button: 1 },
    ]) {
      fireEvent.click(tautan, opsi);
      expect(screen.getByRole("navigation", { name: "Navigasi Mobile" })).toBeTruthy();
    }
  });

  it("popstate menutup drawer tanpa memindahkan fokus ke hamburger", () => {
    keadaan.pathname = "/paket";
    render(<HeaderPublik nomorWaSales="6281234567890" />);
    fireEvent.click(screen.getByRole("button", { name: "Buka menu navigasi" }));
    expect(screen.getByRole("navigation", { name: "Navigasi Mobile" })).toBeTruthy();
    act(() => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(screen.queryByRole("navigation", { name: "Navigasi Mobile" })).toBeNull();
    expect(document.activeElement).not.toBe(
      screen.getByRole("button", { name: "Buka menu navigasi" })
    );
  });

  it("resize ke desktop menutup drawer dan fokus pindah ke logo", () => {
    keadaan.pathname = "/promo";
    let cocokDesktop = false;
    let pendengar: (() => void) | undefined;
    const matchMediaAsli = window.matchMedia;
    window.matchMedia = ((kueri: string) => ({
      get matches() {
        return cocokDesktop;
      },
      media: kueri,
      onchange: null,
      addEventListener: (_jenis: string, callback: () => void) => {
        pendengar = callback;
      },
      removeEventListener: () => {
        pendengar = undefined;
      },
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
    try {
      render(<HeaderPublik nomorWaSales="6281234567890" />);
      fireEvent.click(screen.getByRole("button", { name: "Buka menu navigasi" }));
      expect(screen.getByRole("navigation", { name: "Navigasi Mobile" })).toBeTruthy();
      cocokDesktop = true;
      act(() => pendengar?.());
      expect(screen.queryByRole("navigation", { name: "Navigasi Mobile" })).toBeNull();
      expect(document.activeElement).toBe(screen.getByRole("link", { name: "Beranda MyRepublic" }));
    } finally {
      window.matchMedia = matchMediaAsli;
    }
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
