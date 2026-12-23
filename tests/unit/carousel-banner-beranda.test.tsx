import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CarouselBannerBeranda,
  siapkanBannerBeranda,
  type BannerBeranda,
} from "@/components/banner-beranda/carousel-banner-beranda";

const daftarBanner: BannerBeranda[] = [
  {
    slug: "banner-kedua",
    judul: "Promo Kedua",
    alt: "Gambar promo kedua",
    gambar_url: "https://cdn.example.com/banner-kedua.jpg",
    tautan_tujuan: "https://www.myrepublic.co.id/promo-kedua",
    urutan: 2,
    sudah_terbit: true,
  },
  {
    slug: "banner-draf",
    judul: "Promo Draf",
    alt: "Gambar promo draf",
    gambar_url: "https://cdn.example.com/banner-draf.jpg",
    tautan_tujuan: "/promo/draf",
    urutan: 0,
    sudah_terbit: false,
  },
  {
    slug: "banner-pertama",
    judul: "Promo Pertama",
    alt: "Gambar promo pertama",
    gambar_url: "https://cdn.example.com/banner-pertama.jpg",
    tautan_tujuan: "/promo/pertama",
    urutan: 1,
    sudah_terbit: true,
  },
];

function tembakPointer(
  trek: HTMLDivElement,
  jenis: "pointerdown" | "pointerup" | "pointercancel",
  opsi: { isPrimary?: boolean; button?: number; pointerId?: number; pointerType?: string } = {}
) {
  const event = new Event(jenis, { bubbles: true });
  Object.defineProperties(event, {
    isPrimary: { value: opsi.isPrimary ?? true },
    button: { value: opsi.button ?? 0 },
    pointerId: { value: opsi.pointerId ?? 1 },
    pointerType: { value: opsi.pointerType ?? "mouse" },
  });
  fireEvent(trek, event);
}

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, "scrollTo", {
    configurable: true,
    value: vi.fn(),
  });
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("CarouselBannerBeranda", () => {
  it("harus menyaring banner draf dan mengurutkan banner terbit berdasarkan urutan", () => {
    expect(siapkanBannerBeranda(daftarBanner).map((banner) => banner.slug)).toEqual([
      "banner-pertama",
      "banner-kedua",
    ]);
  });

  it("harus merender banner aktif pertama dengan tautan internal dan eksternal yang aman", () => {
    render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);

    expect(screen.getByRole("link", { name: "Gambar promo pertama" })).toHaveProperty(
      "pathname",
      "/promo/pertama"
    );
    expect(screen.getByAltText("Gambar promo pertama")).toBeTruthy();
    expect(screen.queryByText("Promo Draf")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Banner berikutnya" }));

    const tautanEksternal = screen.getByRole("link", {
      name: "Gambar promo kedua (dibuka di tab baru)",
    });
    expect(tautanEksternal.getAttribute("href")).toBe("https://www.myrepublic.co.id/promo-kedua");
    expect(tautanEksternal.getAttribute("target")).toBe("_blank");
    expect(tautanEksternal.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("harus mendukung indikator dan tombol panah keyboard", () => {
    render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);

    fireEvent.click(screen.getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" }));
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" })
        .getAttribute("aria-current")
    ).toBe("true");

    fireEvent.keyDown(screen.getByLabelText("Banner pilihan MyRepublic"), { key: "ArrowLeft" });
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 1: Promo Pertama" })
        .getAttribute("aria-current")
    ).toBe("true");
  });

  it("harus mengabaikan event scroll inkremental selama navigasi programatis lalu menyinkronkan geser manual", () => {
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 1000 });
    let posisiGeser = 0;
    Object.defineProperty(trek, "scrollLeft", {
      configurable: true,
      get: () => posisiGeser,
    });

    fireEvent.click(screen.getByRole("button", { name: "Banner berikutnya" }));
    posisiGeser = 120;
    fireEvent.scroll(trek);
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" })
        .getAttribute("aria-current")
    ).toBe("true");

    posisiGeser = 1000;
    fireEvent.scroll(trek);
    posisiGeser = 0;
    fireEvent.scroll(trek);
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 1: Promo Pertama" })
        .getAttribute("aria-current")
    ).toBe("true");
    expect(screen.getByRole("group", { name: "Pilih banner" })).toBeTruthy();
  });

  it("harus menyinkronkan indeks dari posisi akhir ketika sentuhan membatalkan geser programatis", () => {
    vi.useFakeTimers();
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 390 });
    let posisiGeser = 0;
    Object.defineProperty(trek, "scrollLeft", {
      configurable: true,
      get: () => posisiGeser,
    });

    fireEvent.click(screen.getByRole("button", { name: "Banner berikutnya" }));
    posisiGeser = 80;
    tembakPointer(trek, "pointerdown", {
      isPrimary: true,
      button: 0,
      pointerId: 1,
      pointerType: "touch",
    });
    fireEvent.scroll(trek);
    tembakPointer(trek, "pointerup", {
      isPrimary: true,
      button: 0,
      pointerId: 1,
      pointerType: "touch",
    });
    act(() => {
      vi.advanceTimersByTime(250);
    });

    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 1: Promo Pertama" })
        .getAttribute("aria-current")
    ).toBe("true");
    expect(trek.scrollTo).toHaveBeenCalledWith({ left: 80, behavior: "instant" });
    expect(trek.scrollTo).toHaveBeenCalledWith({ left: 0, behavior: "smooth" });
  });

  it("harus menyinkronkan ulang indeks ketika geser programatis melewati batas waktu", () => {
    vi.useFakeTimers();
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 390 });
    let posisiGeser = 0;
    Object.defineProperty(trek, "scrollLeft", {
      configurable: true,
      get: () => posisiGeser,
    });

    fireEvent.click(screen.getByRole("button", { name: "Banner berikutnya" }));
    posisiGeser = 80;
    act(() => {
      vi.advanceTimersByTime(1750);
    });
    expect(trek.scrollTo).toHaveBeenCalledWith({ left: 390, behavior: "instant" });
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" })
        .getAttribute("aria-current")
    ).toBe("true");

    act(() => {
      vi.advanceTimersByTime(5250);
    });
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 1: Promo Pertama" })
        .getAttribute("aria-current")
    ).toBe("true");
  });

  it("harus menunda geser programatis sampai drag manual dilepas", () => {
    vi.useFakeTimers();
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 390 });
    let posisiGeser = 0;
    Object.defineProperty(trek, "scrollLeft", {
      configurable: true,
      get: () => posisiGeser,
    });
    const geser = trek.scrollTo as ReturnType<typeof vi.fn>;
    geser.mockClear();

    tembakPointer(trek, "pointerdown", { isPrimary: true, button: 0, pointerId: 1 });
    posisiGeser = 260;
    fireEvent.scroll(trek);

    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" })
        .getAttribute("aria-current")
    ).toBe("true");
    expect(geser).not.toHaveBeenCalledWith({ left: 390, behavior: "smooth" });

    tembakPointer(trek, "pointerup", { isPrimary: true, button: 0, pointerId: 1 });
    expect(geser).not.toHaveBeenCalledWith({ left: 390, behavior: "smooth" });
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(geser).toHaveBeenCalledWith({ left: 390, behavior: "smooth" });
  });

  it("harus mengabaikan klik kanan dan pointer non-primary lalu tetap menerima tombol berikutnya", () => {
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 390 });
    Object.defineProperty(trek, "scrollLeft", { configurable: true, value: 0 });
    const geser = trek.scrollTo as ReturnType<typeof vi.fn>;
    geser.mockClear();

    tembakPointer(trek, "pointerdown", { isPrimary: true, button: 2, pointerId: 2 });
    tembakPointer(trek, "pointerdown", { isPrimary: false, button: 0, pointerId: 3 });
    expect(geser).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Banner berikutnya" }));
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" })
        .getAttribute("aria-current")
    ).toBe("true");
    expect(geser).toHaveBeenCalledWith({ left: 390, behavior: "smooth" });
  });

  it("harus membatalkan state manual ketika tombol berikutnya diklik tanpa pointerup", () => {
    vi.useFakeTimers();
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 390 });
    let posisiGeser = 0;
    Object.defineProperty(trek, "scrollLeft", {
      configurable: true,
      get: () => posisiGeser,
    });

    tembakPointer(trek, "pointerdown", { isPrimary: true, button: 0, pointerId: 4 });
    posisiGeser = 40;
    fireEvent.click(screen.getByRole("button", { name: "Banner berikutnya" }));
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" })
        .getAttribute("aria-current")
    ).toBe("true");
  });

  it("harus menerima klik berikutnya kurang dari 250ms setelah touchEnd", () => {
    vi.useFakeTimers();
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 390 });
    let posisiGeser = 0;
    Object.defineProperty(trek, "scrollLeft", {
      configurable: true,
      get: () => posisiGeser,
    });

    tembakPointer(trek, "pointerdown", {
      isPrimary: true,
      button: 0,
      pointerId: 5,
      pointerType: "touch",
    });
    posisiGeser = 80;
    fireEvent.scroll(trek);
    tembakPointer(trek, "pointerup", {
      isPrimary: true,
      button: 0,
      pointerId: 5,
      pointerType: "touch",
    });
    fireEvent.click(screen.getByRole("button", { name: "Banner berikutnya" }));
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" })
        .getAttribute("aria-current")
    ).toBe("true");
  });

  it("harus menerima klik indikator kurang dari 250ms setelah wheel horizontal", () => {
    vi.useFakeTimers();
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 390 });
    let posisiGeser = 0;
    Object.defineProperty(trek, "scrollLeft", {
      configurable: true,
      get: () => posisiGeser,
    });

    fireEvent.wheel(trek, { deltaX: 80, deltaY: 4 });
    posisiGeser = 80;
    fireEvent.scroll(trek);
    fireEvent.click(screen.getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" }));
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" })
        .getAttribute("aria-current")
    ).toBe("true");
  });

  it("harus mengabaikan wheel vertikal murni ketika pengguna menggulir halaman", () => {
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 390 });
    Object.defineProperty(trek, "scrollLeft", { configurable: true, value: 0 });
    const geser = trek.scrollTo as ReturnType<typeof vi.fn>;
    geser.mockClear();

    fireEvent.wheel(trek, { deltaX: 0, deltaY: 120 });
    fireEvent.wheel(trek, { deltaX: 4, deltaY: 120 });

    expect(geser).not.toHaveBeenCalled();
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 1: Promo Pertama" })
        .getAttribute("aria-current")
    ).toBe("true");
  });

  it("harus memindahkan fokus keyboard ke tautan slide aktif ketika indeks berubah", () => {
    render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const tautanPertama = screen.getByRole("link", { name: "Gambar promo pertama" });
    tautanPertama.focus();

    fireEvent.keyDown(screen.getByLabelText("Banner pilihan MyRepublic"), { key: "ArrowRight" });

    const tautanKedua = screen.getByRole("link", {
      name: "Gambar promo kedua (dibuka di tab baru)",
    });
    expect(document.activeElement).toBe(tautanKedua);
    expect(tautanKedua.closest("article")?.getAttribute("aria-hidden")).toBe("false");
    expect(tautanPertama.closest("article")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("harus tidak merender tautan ketika tujuan banner ditolak validator bersama", () => {
    render(
      <CarouselBannerBeranda
        daftarBanner={[
          {
            ...daftarBanner[2],
            tautan_tujuan: "https://127.0.0.1/banner",
          },
        ]}
      />
    );

    expect(screen.queryByRole("link", { name: "Gambar promo pertama" })).toBeNull();
    expect(screen.getByAltText("Gambar promo pertama")).toBeTruthy();
  });

  it("harus melakukan retry korektif terbatas ketika target tidak tercapai sampai batas waktu", () => {
    vi.useFakeTimers();
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 390 });
    let posisiGeser = 0;
    Object.defineProperty(trek, "scrollLeft", {
      configurable: true,
      get: () => posisiGeser,
    });

    fireEvent.click(screen.getByRole("button", { name: "Jeda banner otomatis" }));
    tembakPointer(trek, "pointerdown", { isPrimary: true, button: 0, pointerId: 6 });
    posisiGeser = 80;
    fireEvent.scroll(trek);
    tembakPointer(trek, "pointerup", { isPrimary: true, button: 0, pointerId: 6 });
    act(() => {
      vi.advanceTimersByTime(250);
    });
    const geser = trek.scrollTo as ReturnType<typeof vi.fn>;
    geser.mockClear();
    posisiGeser = 40;
    fireEvent.scroll(trek);
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 1: Promo Pertama" })
        .getAttribute("aria-current")
    ).toBe("true");

    act(() => {
      vi.advanceTimersByTime(1750);
    });
    expect(geser).toHaveBeenCalledTimes(1);
    expect(geser).toHaveBeenCalledWith({ left: 0, behavior: "instant" });

    act(() => {
      vi.advanceTimersByTime(5250);
    });
    expect(geser).toHaveBeenCalledTimes(3);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(geser).toHaveBeenCalledTimes(3);

    posisiGeser = 390;
    fireEvent.scroll(trek);
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" })
        .getAttribute("aria-current")
    ).toBe("true");
  });

  it("harus melakukan retry korektif ketika scrollend momentum berhenti di antara slide", () => {
    vi.useFakeTimers();
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 390 });
    let posisiGeser = 0;
    Object.defineProperty(trek, "scrollLeft", {
      configurable: true,
      get: () => posisiGeser,
    });
    const geser = trek.scrollTo as ReturnType<typeof vi.fn>;
    geser.mockClear();

    fireEvent.click(screen.getByRole("button", { name: "Banner berikutnya" }));
    expect(geser).toHaveBeenCalledWith({ left: 390, behavior: "smooth" });
    geser.mockClear();
    posisiGeser = 195;
    fireEvent(trek, new Event("scrollend"));
    expect(geser).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(250);
    });

    expect(geser).toHaveBeenCalledTimes(1);
    expect(geser).toHaveBeenCalledWith({ left: 390, behavior: "instant" });
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" })
        .getAttribute("aria-current")
    ).toBe("true");
  });

  it("harus menampilkan poster cadangan ketika gambar banner gagal dimuat", () => {
    render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);

    fireEvent.error(screen.getByAltText("Gambar promo pertama"));

    expect(screen.getByRole("img", { name: "Gambar promo pertama" })).toBeTruthy();
    expect(screen.getAllByText("Promo Pertama").length).toBeGreaterThan(0);
    expect(screen.getByText("Lihat penawaran")).toBeTruthy();
  });

  it("harus memutar otomatis dan berhenti ketika pengguna menjeda", () => {
    vi.useFakeTimers();
    render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" })
        .getAttribute("aria-current")
    ).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Jeda banner otomatis" }));
    act(() => {
      vi.advanceTimersByTime(12000);
    });
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" })
        .getAttribute("aria-current")
    ).toBe("true");
  });

  it("harus membungkus putar otomatis ke banner pertama setelah banner terakhir", () => {
    vi.useFakeTimers();
    render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" })
        .getAttribute("aria-current")
    ).toBe("true");

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 1: Promo Pertama" })
        .getAttribute("aria-current")
    ).toBe("true");
  });

  it("harus tidak memutar otomatis ketika pengguna memilih gerak dikurangi", () => {
    vi.useFakeTimers();
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);

    expect(screen.queryByRole("button", { name: "Jeda banner otomatis" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Putar banner otomatis" })).toBeNull();

    act(() => {
      vi.advanceTimersByTime(12000);
    });

    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 1: Promo Pertama" })
        .getAttribute("aria-current")
    ).toBe("true");
  });

  it("harus menghentikan putar otomatis ketika gerak dikurangi berubah di tengah sesi", () => {
    vi.useFakeTimers();
    let penanganPerubahan: (() => void) | null = null;
    const kueriGerak = {
      matches: false,
      media: "(prefers-reduced-motion: reduce)",
      onchange: null,
      addEventListener: vi.fn((_jenis: string, penangan: () => void) => {
        penanganPerubahan = penangan;
      }),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    };
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockImplementation(() => kueriGerak),
    });
    render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);

    act(() => {
      vi.advanceTimersByTime(3000);
      kueriGerak.matches = true;
      penanganPerubahan?.();
      vi.advanceTimersByTime(12000);
    });

    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 1: Promo Pertama" })
        .getAttribute("aria-current")
    ).toBe("true");
    expect(screen.queryByRole("button", { name: "Jeda banner otomatis" })).toBeNull();
  });

  it("harus menunda batas waktu geser programatis selama momentum scroll masih berjalan", () => {
    vi.useFakeTimers();
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 390 });
    let posisiGeser = 0;
    Object.defineProperty(trek, "scrollLeft", {
      configurable: true,
      get: () => posisiGeser,
    });
    const geser = trek.scrollTo as ReturnType<typeof vi.fn>;

    fireEvent.click(screen.getByRole("button", { name: "Banner berikutnya" }));
    geser.mockClear();
    posisiGeser = 200;
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    fireEvent.scroll(trek);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(geser).not.toHaveBeenCalled();

    posisiGeser = 260;
    act(() => {
      vi.advanceTimersByTime(850);
    });
    expect(geser).toHaveBeenCalledWith({ left: 390, behavior: "instant" });
  });

  it("harus memakai teks alternatif sebagai nama aksesibel tautan ketika alt berbeda dari judul", () => {
    render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);

    const tautan = screen.getByRole("link", { name: "Gambar promo pertama" });
    expect(tautan.getAttribute("aria-label")).toBeNull();
    expect(screen.getByAltText("Gambar promo pertama")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Promo Pertama" })).toBeNull();
  });

  it("harus tetap menjeda putar otomatis ketika hover berakhir tetapi fokus masih di carousel", () => {
    vi.useFakeTimers();
    render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const carousel = screen.getByLabelText("Banner pilihan MyRepublic");

    fireEvent.mouseEnter(carousel);
    fireEvent.focus(screen.getByRole("button", { name: "Banner berikutnya" }));
    fireEvent.mouseLeave(carousel);
    act(() => {
      vi.advanceTimersByTime(12000);
    });
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 1: Promo Pertama" })
        .getAttribute("aria-current")
    ).toBe("true");

    fireEvent.blur(screen.getByRole("button", { name: "Banner berikutnya" }), {
      relatedTarget: document.body,
    });
    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" })
        .getAttribute("aria-current")
    ).toBe("true");
  });

  it("harus mengakhiri geser manual ketika jendela kehilangan fokus tanpa pointerup", () => {
    vi.useFakeTimers();
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 390 });
    let posisiGeser = 0;
    Object.defineProperty(trek, "scrollLeft", {
      configurable: true,
      get: () => posisiGeser,
    });

    tembakPointer(trek, "pointerdown", { isPrimary: true, button: 0, pointerId: 7 });
    posisiGeser = 260;
    fireEvent.scroll(trek);
    fireEvent.blur(window);
    act(() => {
      vi.advanceTimersByTime(250);
    });

    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 2: Promo Kedua" })
        .getAttribute("aria-current")
    ).toBe("true");
    expect(trek.scrollTo).toHaveBeenCalledWith({ left: 390, behavior: "smooth" });

    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(
      screen
        .getByRole("button", { name: "Tampilkan banner 1: Promo Pertama" })
        .getAttribute("aria-current")
    ).toBe("true");
  });

  it("harus menunggu semua jari pinch zoom terangkat sebelum finalisasi geser manual", () => {
    vi.useFakeTimers();
    const css = readFileSync(
      resolve(process.cwd(), "src/components/banner-beranda/carousel-banner-beranda.module.css"),
      "utf8"
    );
    expect(css).toContain("touch-action: pan-x pan-y pinch-zoom;");
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 390 });
    let posisiGeser = 0;
    Object.defineProperty(trek, "scrollLeft", {
      configurable: true,
      get: () => posisiGeser,
    });
    const geser = trek.scrollTo as ReturnType<typeof vi.fn>;
    geser.mockClear();

    fireEvent.touchStart(trek, { touches: [{ identifier: 1 }] });
    tembakPointer(trek, "pointerdown", {
      isPrimary: true,
      button: 0,
      pointerId: 1,
      pointerType: "touch",
    });
    fireEvent.touchStart(trek, { touches: [{ identifier: 1 }, { identifier: 2 }] });
    posisiGeser = 260;
    fireEvent.scroll(trek);
    tembakPointer(trek, "pointercancel", {
      isPrimary: true,
      button: 0,
      pointerId: 1,
      pointerType: "touch",
    });
    fireEvent.touchEnd(trek, { touches: [{ identifier: 2 }] });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(geser).not.toHaveBeenCalledWith({ left: 390, behavior: "smooth" });

    fireEvent.touchEnd(trek, { touches: [] });
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(geser).toHaveBeenCalledWith({ left: 390, behavior: "smooth" });
  });

  it("harus mengakhiri timer sentuh ketika jendela blur tanpa touchEnd", () => {
    vi.useFakeTimers();
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 390 });
    let posisiGeser = 0;
    Object.defineProperty(trek, "scrollLeft", {
      configurable: true,
      get: () => posisiGeser,
    });
    const geser = trek.scrollTo as ReturnType<typeof vi.fn>;
    geser.mockClear();

    fireEvent.touchStart(trek, { touches: [{ identifier: 1 }] });
    tembakPointer(trek, "pointerdown", {
      isPrimary: true,
      button: 0,
      pointerId: 1,
      pointerType: "touch",
    });
    posisiGeser = 260;
    fireEvent.scroll(trek);
    fireEvent.blur(window);
    act(() => {
      vi.advanceTimersByTime(250);
    });

    expect(geser).toHaveBeenCalledWith({ left: 390, behavior: "smooth" });
    expect(vi.getTimerCount()).toBeLessThanOrEqual(2);
  });

  it("harus membatalkan timer snap ketika carousel dilepas dari DOM", () => {
    vi.useFakeTimers();
    const { container, unmount } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 390 });
    let posisiGeser = 0;
    Object.defineProperty(trek, "scrollLeft", {
      configurable: true,
      get: () => posisiGeser,
    });
    const geser = trek.scrollTo as ReturnType<typeof vi.fn>;
    geser.mockClear();

    posisiGeser = 80;
    fireEvent.scroll(trek);
    unmount();
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(geser).not.toHaveBeenCalled();
  });

  it("harus menahan timer snap selama touchStart sampai sentuhan berakhir", () => {
    vi.useFakeTimers();
    const { container } = render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const trek = container.querySelector('[class*="trek-banner"]') as HTMLDivElement;
    Object.defineProperty(trek, "clientWidth", { configurable: true, value: 390 });
    let posisiGeser = 0;
    Object.defineProperty(trek, "scrollLeft", {
      configurable: true,
      get: () => posisiGeser,
    });
    const geser = trek.scrollTo as ReturnType<typeof vi.fn>;
    geser.mockClear();

    posisiGeser = 80;
    fireEvent.scroll(trek);
    fireEvent.touchStart(trek, { touches: [{ identifier: 1 }] });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(geser).not.toHaveBeenCalled();

    fireEvent.touchEnd(trek, { touches: [] });
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(geser).toHaveBeenCalledWith({ left: 0, behavior: "smooth" });
  });
});
