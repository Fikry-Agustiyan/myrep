import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CarouselBannerBeranda } from "@/components/banner-beranda/carousel-banner-beranda";
import { FaqAccordion } from "@/components/faq/faq-accordion";
import { HeaderPublik } from "@/components/header-publik/header-publik";
import { KatalogPaketInteraktif } from "@/components/paket/katalog-paket-interaktif";
import { CtaWa } from "@/components/whatsapp/cta-wa";
import type { PaketPublik } from "@/lib/katalog/tipe-katalog";
import { hitungEstimasiTagihan } from "@/lib/validasi/harga-dan-ppn";
import { rekomendasiPaketKuis } from "@/lib/validasi/kuis-paket";
import AddonPage from "@/app/(public)/addon/page";
import { StripPenghargaan } from "@/components/penghargaan/strip-penghargaan";
import { sumberGambarLangsung } from "@/lib/katalog/gambar-resmi";
import { metadataSeo } from "@/lib/seo";

vi.mock("next/navigation", () => ({ usePathname: () => "/admin/faq" }));
vi.mock("@/lib/admin/aksi-auth", () => ({ keluarAdmin: vi.fn() }));
vi.mock("@/lib/katalog/ambil-konten-terbit", () => ({
  ambilAddonPerangkatTerbit: async () => [],
  ambilAddonOttTerbit: async () => [],
  ambilKontakSalesAktif: async () => ({ nomorWa: "6281234567890" }),
}));

import { ShellAdminNav } from "@/components/admin/shell-admin-nav";

function pasangMatchMedia() {
  const keadaan = new Map<string, { matches: boolean; pendengar: Set<() => void> }>();
  window.matchMedia = vi.fn((query: string) => {
    if (!keadaan.has(query)) {
      keadaan.set(query, { matches: false, pendengar: new Set() });
    }
    const kini = keadaan.get(query) as { matches: boolean; pendengar: Set<() => void> };
    return {
      get matches() {
        return kini.matches;
      },
      media: query,
      onchange: null,
      addEventListener: (_jenis: string, fn: () => void) => kini.pendengar.add(fn),
      removeEventListener: (_jenis: string, fn: () => void) => kini.pendengar.delete(fn),
      addListener: (fn: () => void) => kini.pendengar.add(fn),
      removeListener: (fn: () => void) => kini.pendengar.delete(fn),
      dispatchEvent: () => false,
    } as unknown as MediaQueryList;
  });
  return (query: string, matches: boolean) => {
    const kini = keadaan.get(query);
    if (!kini) {
      return;
    }
    kini.matches = matches;
    act(() => {
      kini.pendengar.forEach((fn) => fn());
    });
  };
}

const paketDasar: PaketPublik = {
  id: "paket-1",
  slug: "paket-1",
  nama: "Paket 01",
  kategori: "internet_only",
  subTab: null,
  kecepatanMbps: 100,
  kecepatanBoosterMbps: null,
  hargaBulananIdr: 250000,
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

const duaPuluhPaket: PaketPublik[] = Array.from({ length: 20 }, (_, indeks) => ({
  ...paketDasar,
  id: `paket-${indeks + 1}`,
  slug: `paket-${indeks + 1}`,
  nama: `Paket ${String(indeks + 1).padStart(2, "0")}`,
}));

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

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
});

describe("temuan adversarial", () => {
  it("strip dot carousel terbatas dan dapat digeser dengan target 44px untuk 10 banner", () => {
    pasangMatchMedia();
    Object.defineProperty(HTMLElement.prototype, "scrollTo", {
      configurable: true,
      value: vi.fn(),
    });
    const daftarBanner = Array.from({ length: 10 }, (_, indeks) => ({
      slug: `banner-${indeks + 1}`,
      judul: `Promo ${indeks + 1}`,
      alt: `Gambar promo ${indeks + 1}`,
      gambar_url: `https://cdn.example.com/banner-${indeks + 1}.jpg`,
      tautan_tujuan: "/promo",
      urutan: indeks + 1,
      sudah_terbit: true,
    }));
    render(<CarouselBannerBeranda daftarBanner={daftarBanner} />);
    const strip = screen.getByRole("group", { name: "Pilih banner" });
    expect(strip.className).toContain("overflow-x-auto");
    expect(strip.className).toContain("right-[6.5rem]");
    expect(strip.className).toContain("md:max-w-[calc(100%-7rem)]");
    const dotTerakhir = screen.getByRole("button", { name: "Tampilkan banner 10: Promo 10" });
    expect(dotTerakhir.className).toContain("h-11");
    expect(dotTerakhir.className).toContain("min-w-11");
    expect(dotTerakhir.className).toContain("shrink-0");
    const geserStrip = vi.fn();
    Object.defineProperty(strip, "clientWidth", { configurable: true, value: 168 });
    Object.defineProperty(strip, "scrollWidth", { configurable: true, value: 440 });
    Object.defineProperty(strip, "scrollTo", { configurable: true, value: geserStrip });
    Object.defineProperty(dotTerakhir, "offsetLeft", { configurable: true, value: 396 });
    Object.defineProperty(dotTerakhir, "offsetWidth", { configurable: true, value: 44 });
    fireEvent.click(dotTerakhir);
    expect(geserStrip).toHaveBeenCalled();
  });

  it("pagination reset ke halaman 1 ketika filter berubah setelah deep-link", () => {
    pasangMatchMedia();
    render(
      <KatalogPaketInteraktif
        daftarPaket={duaPuluhPaket}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={[]}
        nomorWaSales="6281234567890"
        halamanAwal="3"
      />
    );
    expect(screen.getByText("Halaman 3 dari 4")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Cari paket internet"), {
      target: { value: "Paket 1" },
    });
    expect(screen.getByText("Halaman 1 dari 2")).toBeTruthy();
    expect(screen.getByRole("heading", { name: /^Paket 10 / })).toBeTruthy();
  });

  it("pagination menjaga item pertama ketika resize melewati breakpoint", () => {
    const ubahMedia = pasangMatchMedia();
    render(
      <KatalogPaketInteraktif
        daftarPaket={duaPuluhPaket}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={[]}
        nomorWaSales="6281234567890"
        halamanAwal="3"
      />
    );
    expect(screen.getByText("Halaman 3 dari 4")).toBeTruthy();
    ubahMedia("(min-width: 1024px)", true);
    expect(screen.getByText("Halaman 2 dari 2")).toBeTruthy();
    expect(screen.getByRole("heading", { name: /^Paket 13 / })).toBeTruthy();
    ubahMedia("(min-width: 1024px)", false);
    expect(screen.getByText("Halaman 3 dari 4")).toBeTruthy();
    expect(screen.getByRole("heading", { name: /^Paket 13 / })).toBeTruthy();
  });

  it("tombol halaman masuk riwayat dan Back memulihkan halaman", async () => {
    pasangMatchMedia();
    render(
      <KatalogPaketInteraktif
        daftarPaket={duaPuluhPaket}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={[]}
        nomorWaSales="6281234567890"
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Berikutnya" }));
    expect(screen.getByText("Halaman 2 dari 4")).toBeTruthy();
    expect(window.location.search).toContain("halaman=2");
    window.history.back();
    await waitFor(() => expect(screen.getByText("Halaman 1 dari 4")).toBeTruthy());
  });

  it("hash FAQ membuka accordion dan klik topik mereset pencarian", () => {
    window.history.replaceState(null, "", "/faq#faq-2");
    render(
      <>
        <a href="#faq-2">Topik Instalasi</a>
        <FaqAccordion daftarFaq={daftarFaq} tampilkanTautanSemua={false} tampilkanPencarian />
      </>
    );
    expect(
      screen.getByRole("button", { name: /Berapa lama instalasi/ }).getAttribute("aria-expanded")
    ).toBe("true");
    fireEvent.change(screen.getByLabelText("Cari pertanyaan"), { target: { value: "tagihan" } });
    expect(screen.queryByText(/Berapa lama instalasi/)).toBeNull();
    fireEvent.click(screen.getByRole("link", { name: "Topik Instalasi" }));
    expect((screen.getByLabelText("Cari pertanyaan") as HTMLInputElement).value).toBe("");
    expect(
      screen.getByRole("button", { name: /Berapa lama instalasi/ }).getAttribute("aria-expanded")
    ).toBe("true");
  });

  it("CTA WhatsApp nonaktif tidak menerima hover dan labelnya terbaca", () => {
    render(
      <CtaWa href={null} className="tombol-primary" aria-label="Hubungi Sales via WhatsApp">
        Hubungi Sales
      </CtaWa>
    );
    const elemen = screen.getByRole("link", { name: "Hubungi Sales via WhatsApp" });
    expect(elemen.getAttribute("aria-disabled")).toBe("true");
    const globals = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf8");
    expect(globals).toContain('[data-cta-wa-nonaktif="true"] {\n  pointer-events: none;');
    expect(globals).not.toContain("background-color: inherit");
  });

  it("drawer publik tertutup dan fokus pindah ke logo ketika resize ke desktop", () => {
    const ubahMedia = pasangMatchMedia();
    render(<HeaderPublik nomorWaSales={null} />);
    fireEvent.click(screen.getByRole("button", { name: "Buka menu navigasi" }));
    expect(screen.getByRole("navigation", { name: "Navigasi Mobile" })).toBeTruthy();
    ubahMedia("(min-width: 1280px)", true);
    expect(screen.queryByRole("navigation", { name: "Navigasi Mobile" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Beranda MyRepublic" }));
  });

  it("drawer admin tertutup dan fokus pindah ke sidebar ketika resize ke desktop", () => {
    const ubahMedia = pasangMatchMedia();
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
    fireEvent.click(screen.getByRole("button", { name: "Buka menu admin" }));
    expect(screen.getByRole("navigation", { name: "Navigasi Admin Mobile" })).toBeTruthy();
    ubahMedia("(min-width: 1024px)", true);
    expect(screen.queryByRole("navigation", { name: "Navigasi Admin Mobile" })).toBeNull();
    expect(container.querySelector("aside")?.contains(document.activeElement)).toBe(true);
  });

  it("keadaan kosong addon dan FAQ memberi pesan serta CTA", async () => {
    render(await AddonPage());
    expect(screen.getByText(/Belum ada pilihan add-on perangkat/)).toBeTruthy();
    expect(screen.getByText(/Belum ada pilihan add-on streaming OTT/)).toBeTruthy();
    const cta = screen.getAllByRole("link", { name: /Tanya via WhatsApp Sales/ });
    expect(cta).toHaveLength(2);
    expect(cta[0].getAttribute("href")).toContain("https://wa.me/6281234567890");
    cleanup();
    render(<FaqAccordion daftarFaq={[]} tampilkanTautanSemua={false} tampilkanPencarian />);
    expect(screen.getByText(/Belum ada pertanyaan yang diterbitkan/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Buka Pusat Bantuan" }).getAttribute("href")).toBe(
      "/bantuan"
    );
    expect(screen.queryByLabelText("Cari pertanyaan")).toBeNull();
  });

  it("tie-break kuis dan subtotal estimator memakai dasar PPN yang sama", () => {
    const hasilKuis = rekomendasiPaketKuis(
      [
        {
          slug: "belum-ppn",
          nama: "Belum PPN",
          kategori: "internet_only",
          subTab: null,
          kecepatanMbps: 100,
          hargaBulananIdr: 290000,
          hargaTermasukPpn: false,
          maksPerangkat: null,
          sudahTerbit: true,
          sumberSekunder: false,
        },
        {
          slug: "termasuk-ppn",
          nama: "Termasuk PPN",
          kategori: "internet_only",
          subTab: null,
          kecepatanMbps: 100,
          hargaBulananIdr: 300000,
          hargaTermasukPpn: true,
          maksPerangkat: null,
          sudahTerbit: true,
          sumberSekunder: false,
        },
      ],
      { jumlahPerangkat: 2, aktivitas: "wfh", anggaranMaksIdr: 400000 }
    );
    expect(hasilKuis.map((item) => item.paket.slug)).toEqual(["termasuk-ppn", "belum-ppn"]);

    const hasil = hitungEstimasiTagihan(
      { kategori: "business", hargaBulananIdr: 315240, hargaTermasukPpn: true, addonGratis: [] },
      [{ slug: "ip-public-static", hargaBulananIdr: 50000, hargaTermasukPpn: false }]
    );
    expect(hasil.subtotal).toBe(334000);
    expect(hasil.ppn).toBe(36740);
    expect(hasil.subtotal + hasil.ppn).toBe(hasil.total);
    expect(hasil.total).toBe(370740);
  });

  it("metadataSeo selalu memberi og:url dan og:image", () => {
    const bawaan = metadataSeo("/paket", { title: "Paket", description: "Deskripsi" });
    expect(bawaan.openGraph).toMatchObject({
      url: "/paket",
      title: "Paket",
      siteName: "MyRepublic Indonesia",
      locale: "id_ID",
      type: "website",
    });
    expect(bawaan.openGraph?.images).toEqual([
      expect.objectContaining({ url: "/opengraph-image", width: 1200, height: 630 }),
    ]);
    const khusus = metadataSeo("/promo/x", {
      images: [{ url: "https://cdn.example.com/banner promo.jpg", alt: "Promo" }],
    });
    expect(khusus.openGraph?.url).toBe("/promo/x");
    expect(khusus.openGraph?.images).toEqual([
      { url: "https://cdn.example.com/banner%20promo.jpg", alt: "Promo" },
    ]);
    const berkasHalaman = [
      resolve(process.cwd(), "src/app/layout.tsx"),
      ...readdirSync(resolve(process.cwd(), "src/app/(public)"), {
        recursive: true,
        encoding: "utf8",
      })
        .filter((nama) => nama.endsWith("page.tsx"))
        .map((nama) => resolve(process.cwd(), "src/app/(public)", nama)),
    ];
    for (const berkas of berkasHalaman) {
      const isi = readFileSync(berkas, "utf8");
      if (isi.includes("metadataSeo(")) {
        expect(isi, berkas).not.toContain("openGraph:");
      }
    }
  });

  it("URL gambar penghargaan berspasi ter-encode dan alt tidak redundan", () => {
    const bpc = sumberGambarLangsung("/images/penghargaan/asia-s-best-performing-companies.webp");
    const ie = sumberGambarLangsung("/images/penghargaan/asia-s-most-inspiring-executives.webp");
    expect(bpc).toContain("BPC%20-%20Main");
    expect(ie).toContain("IE%20-%20Main");
    expect(bpc).not.toContain(" ");
    expect(ie).not.toContain(" ");
    const { container } = render(<StripPenghargaan />);
    const gambar = [...container.querySelectorAll("img")];
    expect(gambar.length).toBeGreaterThan(0);
    for (const item of gambar) {
      expect(item.getAttribute("alt")).toBe("");
    }
    expect(screen.getByRole("heading", { name: "Penghargaan & Sertifikasi" })).toBeTruthy();
  });
});
