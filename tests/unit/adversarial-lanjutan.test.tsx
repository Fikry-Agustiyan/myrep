import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CarouselBannerBeranda } from "@/components/banner-beranda/carousel-banner-beranda";
import { FaqStatis } from "@/components/faq/faq-statis";
import { HeaderPublik } from "@/components/header-publik/header-publik";
import { KatalogPaketInteraktif } from "@/components/paket/katalog-paket-interaktif";
import { GeserRail } from "@/components/rail/geser-rail";
import { RailOtt } from "@/components/rail/rail-ott";
import type { PaketPublik } from "@/lib/katalog/tipe-katalog";
import { rekomendasiPaketKuis } from "@/lib/validasi/kuis-paket";
import ErrorPublik from "@/app/(public)/error";
import LoadingPaket from "@/app/(public)/paket/loading";

const embla = vi.hoisted(() => ({
  scrollPrev: vi.fn(),
  scrollNext: vi.fn(),
  scrollTo: vi.fn(),
}));

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("embla-carousel-react", () => ({
  default: () => [
    () => undefined,
    {
      canScrollPrev: () => true,
      canScrollNext: () => true,
      scrollPrev: embla.scrollPrev,
      scrollNext: embla.scrollNext,
      scrollTo: embla.scrollTo,
      scrollSnapList: () => [0, 1, 2],
      on: vi.fn(),
      off: vi.fn(),
    },
  ],
}));

const paketAir: PaketPublik = {
  id: "air-1",
  slug: "air-1",
  nama: "Air100 Hemat",
  kategori: "myrepublic_air",
  subTab: null,
  kecepatanMbps: 100,
  kecepatanBoosterMbps: null,
  hargaBulananIdr: 100000,
  hargaTermasukPpn: false,
  hargaCoretIdr: null,
  idealPerangkat: null,
  maksPerangkat: null,
  addonGratis: [],
  labelUnggulan: null,
  benefit: ["Unlimited"],
  catatanPublik: null,
  sudahTerbit: true,
  sumberSekunder: false,
};

function baca(jalur: string) {
  return readFileSync(resolve(process.cwd(), jalur), "utf8");
}

afterEach(() => {
  cleanup();
  document.body.style.overflow = "";
  vi.clearAllMocks();
});

describe("adversarial lanjutan", () => {
  it("pencarian FAQ dan global-error tidak putih di atas putih", () => {
    const cssFaq = baca("src/components/faq/faq-accordion.module.css");
    expect(cssFaq).not.toContain("color: var(--rds-teal-100)");
    expect(cssFaq).toContain("color: var(--base-ink)");
    expect(cssFaq).toContain("border: 1px solid var(--border-input)");
    const globalError = baca("src/app/global-error.tsx");
    expect(globalError).not.toContain("bg-rds-teal-100 text-base-white");
    expect(globalError).toContain("bg-base-white text-base-ink");
    expect(globalError).toContain("bg-rds-primary-25 text-base-white");
  });

  it("rail dapat digeser keyboard pada viewport mobile", () => {
    render(
      <GeserRail>
        <article>
          <a href="/channel-ott">Item</a>
        </article>
      </GeserRail>
    );
    const rail = screen.getByRole("region", { name: "Daftar platform streaming OTT" });
    fireEvent.keyDown(screen.getByRole("link", { name: "Item" }), { key: "ArrowRight" });
    fireEvent.keyDown(screen.getByRole("link", { name: "Item" }), { key: "End" });
    expect(embla.scrollNext).not.toHaveBeenCalled();
    expect(embla.scrollTo).not.toHaveBeenCalled();
    fireEvent.keyDown(rail, { key: "ArrowRight" });
    expect(embla.scrollNext).toHaveBeenCalled();
    fireEvent.keyDown(rail, { key: "ArrowLeft" });
    expect(embla.scrollPrev).toHaveBeenCalled();
    fireEvent.keyDown(rail, { key: "End" });
    expect(embla.scrollTo).toHaveBeenCalledWith(2, expect.any(Boolean));
    fireEvent.keyDown(rail, { key: "Home" });
    expect(embla.scrollTo).toHaveBeenCalledWith(0, expect.any(Boolean));
  });

  it("drawer mengunci scroll, inert konten, dan menjebak Tab", () => {
    render(
      <>
        <a href="#konten-utama">Lewati ke konten utama</a>
        <HeaderPublik nomorWaSales={null} />
        <main id="konten-utama">
          <button type="button">Di belakang drawer</button>
        </main>
        <footer>Footer</footer>
      </>
    );
    const hamburger = screen.getByRole("button", { name: "Buka menu navigasi" });
    fireEvent.click(hamburger);
    expect(document.body.style.overflow).toBe("hidden");
    expect((document.getElementById("konten-utama") as HTMLElement).inert).toBe(true);
    expect((document.querySelector("footer") as HTMLElement).inert).toBe(true);
    const tautanDrawer = screen.getAllByRole("link", { name: "Bantuan" });
    const terakhir = tautanDrawer[tautanDrawer.length - 1];
    terakhir.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Tutup menu navigasi" })
    );
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(terakhir);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(document.body.style.overflow).toBe("");
    expect((document.getElementById("konten-utama") as HTMLElement).inert).toBe(false);
  });

  it("dropdown Paket ArrowUp membuka ke item terakhir dan dari tombol tidak melompat", async () => {
    render(<HeaderPublik nomorWaSales={null} />);
    const tombol = screen.getByRole("button", { name: /Paket/ });
    tombol.focus();
    fireEvent.keyDown(tombol, { key: "ArrowUp" });
    expect(tombol.getAttribute("aria-expanded")).toBe("true");
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("link", { name: "Channel TV & OTT" }))
    );
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "ArrowDown" });
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Internet Fiber" }));
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "ArrowUp" });
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Channel TV & OTT" }));
    tombol.focus();
    fireEvent.keyDown(tombol, { key: "ArrowUp" });
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Channel TV & OTT" }));
    tombol.focus();
    fireEvent.keyDown(tombol, { key: "ArrowDown" });
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Internet Fiber" }));
  });

  it("dropdown Paket mendukung panah, Escape kembali fokus, dan tutup saat fokus keluar", () => {
    render(
      <>
        <HeaderPublik nomorWaSales={null} />
        <button type="button">Luar</button>
      </>
    );
    const tombol = screen.getByRole("button", { name: /Paket/ });
    expect(tombol.getAttribute("aria-haspopup")).toBe("true");
    tombol.focus();
    fireEvent.keyDown(tombol, { key: "ArrowDown" });
    expect(tombol.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Escape" });
    expect(tombol.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(tombol);
    fireEvent.click(tombol);
    expect(screen.getByRole("link", { name: "Internet Fiber" })).toBeTruthy();
    fireEvent.blur(screen.getByRole("link", { name: "Internet Fiber" }), {
      relatedTarget: screen.getByRole("button", { name: "Luar" }),
    });
    expect(tombol.getAttribute("aria-expanded")).toBe("false");
  });

  it("dot carousel roving tabindex dan status live mati saat autoplay", () => {
    const daftarBanner = [1, 2, 3].map((indeks) => ({
      slug: `banner-${indeks}`,
      judul: `Promo ${indeks}`,
      alt: `Gambar ${indeks}`,
      gambar_url: `https://cdn.example.com/${indeks}.jpg`,
      tautan_tujuan: "/promo",
      urutan: indeks,
      sudah_terbit: true,
    }));
    render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const dot1 = screen.getByRole("button", { name: "Tampilkan banner 1: Promo 1" });
    const dot2 = screen.getByRole("button", { name: "Tampilkan banner 2: Promo 2" });
    expect(dot1.tabIndex).toBe(0);
    expect(dot2.tabIndex).toBe(-1);
    expect(screen.getByText(/Banner 1 dari 3/).getAttribute("aria-live")).toBe("off");
    fireEvent.click(screen.getByRole("button", { name: "Jeda banner otomatis" }));
    expect(screen.getByText(/Banner 1 dari 3/).getAttribute("aria-live")).toBe("polite");
  });

  it("keadaan kosong OTT dan FAQ beranda tampil sebagai status", () => {
    render(
      <>
        <RailOtt daftarOtt={[]} />
        <FaqStatis daftarFaq={[]} />
      </>
    );
    expect(screen.getByText(/Belum ada platform streaming/)).toBeTruthy();
    expect(screen.getByText(/Belum ada pertanyaan/)).toBeTruthy();
  });

  it("loading paket bukan main bersarang dan berstatus", () => {
    const { container } = render(<LoadingPaket />);
    expect(container.querySelector("main")).toBeNull();
    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.getByText(/Memuat halaman/)).toBeTruthy();
  });

  it("error publik memakai retry tanpa kode error tampil", () => {
    const retry = vi.fn();
    render(<ErrorPublik error={new Error("gagal")} retry={retry} />);
    expect(screen.queryByText(/KESALAHAN/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Coba Lagi" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("kuis memindah fokus ke judul langkah dan hasil", () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[paketAir]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={[]}
        nomorWaSales="6281234567890"
      />
    );
    fireEvent.click(screen.getByRole("button", { name: /Bantu Pilih Paket/ }));
    expect(document.activeElement?.textContent).toContain("Langkah 1 dari 3");
    fireEvent.click(screen.getByRole("button", { name: /1–5 perangkat/ }));
    expect(document.activeElement?.textContent).toContain("Langkah 2 dari 3");
    fireEvent.click(screen.getByRole("button", { name: /Keluarga/ }));
    expect(document.activeElement?.textContent).toContain("Langkah 3 dari 3");
    expect(document.activeElement?.textContent).toContain("per 30 hari untuk MyRepublic Air");
    fireEvent.click(screen.getByRole("button", { name: /Maks\. Rp250\.000/ }));
    expect(document.activeElement?.textContent).toContain("Hasil Rekomendasi Paket");
    fireEvent.click(screen.getByRole("button", { name: "1. Perangkat" }));
    expect(document.activeElement?.textContent).toContain("Langkah 1 dari 3");
    fireEvent.click(screen.getByRole("button", { name: "1. Perangkat" }));
    expect(document.activeElement?.textContent).toContain("Langkah 1 dari 3");
    fireEvent.click(screen.getByRole("button", { name: "2. Aktivitas" }));
    expect(document.activeElement?.textContent).toContain("Langkah 2 dari 3");
    fireEvent.click(screen.getByRole("button", { name: /Tutup Bantu Pilih Paket/ }));
    fireEvent.click(screen.getByRole("button", { name: /Bantu Pilih Paket/ }));
    expect(document.activeElement?.textContent).toContain("Langkah 2 dari 3");
  });

  it("alasan kuis Air memakai /30 hari dan PPN 11%", () => {
    const hasil = rekomendasiPaketKuis([paketAir], {
      jumlahPerangkat: 2,
      aktivitas: "keluarga",
      anggaranMaksIdr: 250000,
    });
    expect(hasil[0].alasan).toContain("/30 hari");
    expect(hasil[0].alasan).toContain("sebelum PPN 11%");
    expect(hasil[0].alasan).not.toContain("/bulan");
  });
});
