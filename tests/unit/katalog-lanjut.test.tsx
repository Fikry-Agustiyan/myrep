import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CarouselBannerBeranda } from "@/components/banner-beranda/carousel-banner-beranda";
import { FaqAccordion } from "@/components/faq/faq-accordion";
import { KartuPromo } from "@/components/kartu-promo/kartu-promo";
import { KatalogPaketInteraktif } from "@/components/paket/katalog-paket-interaktif";
import { GeserRail } from "@/components/rail/geser-rail";
import {
  ambilBiayaInstalasiIdr,
  formatBenefitPublik,
  type PaketPublik,
} from "@/lib/katalog/tipe-katalog";
import { bersihkanPpnRingkasanPromo, buatBarisKelayakanPromo } from "@/lib/validasi/promo";

const paketRumah: PaketPublik = {
  id: "velo",
  slug: "velo-internet-only",
  nama: "Velo",
  kategori: "internet_only",
  subTab: null,
  kecepatanMbps: 150,
  kecepatanBoosterMbps: null,
  hargaBulananIdr: 250000,
  hargaTermasukPpn: false,
  hargaCoretIdr: null,
  idealPerangkat: null,
  maksPerangkat: null,
  addonGratis: [],
  labelUnggulan: null,
  benefit: ["Include ONT/Modem", "Biaya Instalasi Rp500.000", "FREE 3 BULAN Vidio Platinum"],
  catatanPublik: null,
  sudahTerbit: true,
  sumberSekunder: false,
};

const paketTv: PaketPublik = {
  ...paketRumah,
  id: "velo-tv",
  slug: "velo-internet-tv",
  kategori: "internet_tv",
  benefit: ["Include ONT/Modem", "Instalasi Gratis"],
};

const addonOtt = [
  {
    id: "vidio-platinum",
    slug: "vidio-platinum",
    nama: "Vidio Platinum",
    hargaBulananIdr: 35000,
    hargaCoretIdr: null,
    hargaTermasukPpn: false,
  },
  {
    id: "wetv-vip",
    slug: "wetv-vip",
    nama: "WeTV VIP",
    hargaBulananIdr: 30000,
    hargaCoretIdr: null,
    hargaTermasukPpn: false,
  },
];

describe("katalog lanjut", () => {
  afterEach(cleanup);

  it("kelayakan promo tipis diperjelas dari data dan aturan gabung eksplisit", () => {
    expect(
      buatBarisKelayakanPromo({
        nama: "Gratis Vidio Lite",
        deskripsi: "Gratis Vidio Lite untuk calon pelanggan.",
        catatanPublik: null,
      }).toLowerCase()
    ).toContain("gratis vidio lite");
    const promoPpn = {
      nama: "Android Box",
      deskripsi:
        "Khusus yang sudah berlangganan. Harga Rp85.000 per bulan, belum termasuk PPN 11%.",
      catatanPublik: null,
    };
    expect(buatBarisKelayakanPromo(promoPpn)).not.toContain("PPN");
    expect(buatBarisKelayakanPromo(promoPpn, "detail")).toContain(
      "harga Rp85.000 per bulan belum termasuk PPN 11%"
    );
    expect(
      buatBarisKelayakanPromo({
        nama: "Promo",
        deskripsi: "Promo berjalan.",
        catatanPublik: null,
      })
    ).toContain("Ketentuan penggabungan dengan promo lain belum tercantum");
  });

  it("kartu promo periode kosong tetap punya CTA konfirmasi ke Sales", () => {
    render(
      <KartuPromo
        promo={{
          id: "air",
          slug: "gratis-internet-7-bulan-air",
          nama: "Gratis Internet 7 Bulan - MyRepublic Air",
          periode: "Periode belum tercantum",
          periodeMulai: null,
          periodeSelesai: null,
          catatanPublik: "Gratis internet selama 7 kali pembayaran pertama untuk paket Air.",
          deskripsi: "Selama 7 kali pembayaran pertama, bayar cicilan modem Rp121.429 per periode.",
          gambarUrl: null,
        }}
        nomorWaSales="6281234567890"
        statusPromo="periode_belum_tercantum"
      />
    );
    expect(screen.getByRole("link", { name: /Konfirmasi promo .* ke Sales/ })).toBeTruthy();
    expect(screen.getByText("Konfirmasi ke Sales")).toBeTruthy();
  });

  it("kartu promo ringkas bebas PPN dan fallback syarat detail selalu hidup", () => {
    const { container } = render(
      <KartuPromo
        promo={{
          id: "android-box",
          slug: "android-box",
          nama: "Android Box",
          periode: "1 - 31 Desember 2026",
          periodeMulai: "2026-12-01",
          periodeSelesai: "2026-12-31",
          catatanPublik: null,
          deskripsi:
            "Khusus yang sudah berlangganan. Harga Rp85.000 per bulan, belum termasuk PPN 11%.",
          gambarUrl: null,
        }}
        nomorWaSales="6281234567890"
      />
    );
    expect(container.textContent).not.toContain("PPN");
    expect(container.textContent).toContain("Rp85.000");

    const sumberDetail = readFileSync(
      resolve(process.cwd(), "src/app/(public)/promo/[slug]/page.tsx"),
      "utf8"
    );
    expect(sumberDetail).toContain('buatBarisKelayakanPromo(promo, "detail")');
    expect(sumberDetail).toContain("Syarat lengkap promo");
    expect(sumberDetail).not.toContain('=== "Syarat lengkap dikonfirmasi Sales."');
  });

  it("ringkasan promo membuang semua varian frasa PPN", () => {
    const varian = [
      "Harga Rp85.000 per bulan, belum termasuk PPN 11%.",
      "Harga Rp85.000 per bulan (belum termasuk PPN 11%).",
      "Harga Rp85.000/bulan + PPN 11%",
      "Harga Rp85.000 per bulan di luar PPN.",
      "Harga Rp85.000 per bulan belum PPN.",
      "PPN 11% belum termasuk, harga Rp85.000 per bulan.",
      "Harga Rp85.000 per bulan excl. PPN.",
      "Harga Rp85.000 per bulan termasuk PPN11%.",
      "Harga Rp85.000 per bulan tanpa PPN 11%.",
      "Harga Rp85.000 per bulan (tanpa PPN 11%).",
      "Harga Rp85.000 per bulan bebas PPN 11%.",
      "Harga Rp85.000 per bulan bebas dari PPN 11%.",
      "Harga Rp85.000 per bulan incl. PPN 11%.",
      "Harga Rp85.000 per bulan incl PPN.",
      "Harga Rp85.000 per bulan including PPN 11%.",
      "Harga Rp85.000 per bulan ex PPN 11%.",
      "Harga Rp85.000 per bulan ex. PPN.",
      "Harga Rp85.000 per bulan excluding PPN 11%.",
      "Harga Rp85.000 per bulan tidak kena PPN 11%.",
      "Harga Rp85.000 per bulan kena PPN 11%.",
      "Harga Rp85.000 per bulan dikenakan PPN 11%.",
      "Harga Rp85.000 per bulan tidak dikenakan PPN 11%.",
      "Harga Rp85.000 per bulan tanpa dikenakan PPN 11%.",
      "Harga Rp85.000 per bulan dikenai PPN 11%.",
      "Harga Rp85.000 per bulan tidak dikenai PPN 11%.",
      "Harga Rp85.000 per bulan, PPN sebesar 11%.",
      "Harga Rp85.000 per bulan sebesar 11% PPN.",
      "Harga Rp85.000 per bulan, 11% PPN.",
      "Harga Rp85.000 per bulan termasuk 11% PPN.",
      "Harga Rp85.000 per bulan PPN (11%).",
      "Harga Rp85.000 per bulan (PPN) 11%.",
      "Harga Rp85.000 per bulan (11%) PPN.",
      "Harga Rp85.000 per bulan termasuk (PPN 11%).",
      "Harga Rp85.000 per bulan termasuk PPN 11 persen.",
      "Harga Rp85.000 per bulan, PPN 11% belum termasuk.",
      "Harga Rp85.000 per bulan, PPN belum termasuk 11%.",
      "Harga Rp85.000 per bulan (belum termasuk PPN) 11%.",
      "Harga Rp85.000 per bulan (termasuk PPN) 11%.",
      "Harga Rp85.000 per bulan (tanpa PPN) 11%.",
      "Harga Rp85.000 per bulan (bebas PPN) 11%.",
      "Harga Rp85.000 per bulan (incl. PPN) 11%.",
      "Harga Rp85.000 per bulan (excl. PPN) 11%.",
      "Harga Rp85.000 per bulan (PPN belum termasuk) 11%.",
      "Harga Rp85.000 per bulan (belum termasuk PPN) sebesar 11%.",
      "Harga Rp85.000 per bulan (belum termasuk PPN) 11 persen.",
    ];
    for (const teks of varian) {
      const bersih = bersihkanPpnRingkasanPromo(teks);
      expect(bersih).not.toContain("PPN");
      expect(bersih).not.toContain("11%");
      expect(bersih).not.toContain("11 persen");
      expect(bersih).not.toMatch(/\b(tanpa|bebas|incl|ex|kena|dikenakan|dikenai|sebesar)\b/i);
      expect(bersih).toContain("Rp85.000");
      expect(bersih).not.toContain("()");
      expect(bersih).not.toMatch(/^[,.;:]/);
    }
    expect(
      bersihkanPpnRingkasanPromo(
        "Diskon 11% untuk pelanggan, harga Rp85.000 per bulan belum termasuk PPN."
      )
    ).toBe("Diskon 11% untuk pelanggan, harga Rp85.000 per bulan.");
    expect(
      bersihkanPpnRingkasanPromo(
        "Harga Rp85.000 per bulan, bebas biaya instalasi dan tanpa biaya tambahan, belum termasuk PPN 11%."
      )
    ).toBe("Harga Rp85.000 per bulan, bebas biaya instalasi dan tanpa biaya tambahan.");
    expect(
      bersihkanPpnRingkasanPromo("Instalasi gratis (senilai Rp500.000, belum termasuk PPN).")
    ).toBe("Instalasi gratis (senilai Rp500.000).");
    expect(
      bersihkanPpnRingkasanPromo("Instalasi gratis (senilai Rp500.000, belum termasuk PPN) 11%.")
    ).toBe("Instalasi gratis (senilai Rp500.000).");
    expect(
      bersihkanPpnRingkasanPromo(
        "Diskon 11% untuk pelanggan, harga Rp85.000 per bulan (belum termasuk PPN)."
      )
    ).toBe("Diskon 11% untuk pelanggan, harga Rp85.000 per bulan.");
    expect(
      bersihkanPpnRingkasanPromo(
        "Harga Rp85.000 per bulan (belum termasuk PPN), diskon 11% untuk pelanggan."
      )
    ).toBe("Harga Rp85.000 per bulan, diskon 11% untuk pelanggan.");
    expect(
      bersihkanPpnRingkasanPromo("Harga Rp85.000 per bulan (belum termasuk PPN) dan diskon 11%.")
    ).toBe("Harga Rp85.000 per bulan dan diskon 11%.");
    const promoCakupan = {
      nama: "Promo Cakupan",
      deskripsi:
        "Untuk calon pelanggan. Hanya mencakup biaya internet di luar add-on, belum termasuk PPN 11%.",
      catatanPublik: null,
    };
    expect(buatBarisKelayakanPromo(promoCakupan)).not.toContain("PPN");
    expect(buatBarisKelayakanPromo(promoCakupan, "detail")).toContain("PPN");
  });

  it("upload dan FUP Business belum tercantum tanpa bukti resmi", () => {
    const sumberBisnis = readFileSync(
      resolve(process.cwd(), "src/app/(public)/bisnis/page.tsx"),
      "utf8"
    );
    expect(sumberBisnis).not.toContain("Simetris download : upload 1 : 1 menurut");
    expect(sumberBisnis).not.toContain("Internet UNLIMITED menurut halaman Business resmi");
    expect(sumberBisnis).not.toContain('"Kecepatan upload"');
    expect(sumberBisnis).not.toContain('"Kuota / FUP"');
    expect(sumberBisnis).toContain("Kecepatan upload, kuota/FUP, SLA, dan kontrak");
    expect(sumberBisnis).toContain(
      "minimum belum tercantum di halaman Business resmi, jadi konfirmasi ke Sales"
    );
  });

  it("ONT tegas per data manfaat dan biaya instalasi terbaca", () => {
    expect(formatBenefitPublik("Include ONT/Modem")).toBe("ONT/modem termasuk paket");
    expect(formatBenefitPublik("ONT dengan fungsi Wi-Fi")).toBe("ONT dengan fungsi Wi-Fi");
    expect(formatBenefitPublik("Wifi 6 Ultra Speed")).toBe("Wifi 6 Ultra Speed");
    expect(ambilBiayaInstalasiIdr(paketRumah)).toBe(500000);
    expect(ambilBiayaInstalasiIdr(paketTv)).toBe(0);
  });

  it("pencarian FAQ tagihan menemukan jawaban biaya", () => {
    render(
      <FaqAccordion
        tampilkanPencarian
        daftarFaq={[
          {
            id: "biaya",
            slug: "biaya",
            topik: "Berlangganan",
            pertanyaan: "Biaya apa sajakah yang harus saya bayarkan per bulan?",
            jawaban: "Harga besar pada kartu paket sudah termasuk PPN 11%.",
            urutan: 1,
          },
        ]}
      />
    );
    fireEvent.change(screen.getByLabelText("Cari pertanyaan"), { target: { value: "tagihan" } });
    expect(screen.getByText(/Menampilkan 1 dari 1 pertanyaan/)).toBeTruthy();
  });

  it("estimator mengikuti chip, reset selalu ada, total awal dan sesudah gratis tampil", () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[paketRumah, paketTv]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={addonOtt}
        nomorWaSales="6281234567890"
      />
    );
    expect(screen.getByRole("button", { name: "Reset Filter" })).toBeTruthy();
    expect(screen.getByText(/Total biaya awal/)).toBeTruthy();
    expect(screen.getByText(/sesudah masa gratis add-on berakhir/)).toBeTruthy();
    expect(screen.getAllByText(/biaya awal/).length).toBeGreaterThan(1);
    const barSticky = screen.getByRole("region", { name: "Ringkasan paket terpilih" });
    expect(barSticky.textContent).toContain("Rp777.500 estimasi biaya awal");
    expect(barSticky.textContent).toContain("Status PPN instalasi belum tercantum");
    const pesanWa = decodeURIComponent(
      screen.getByRole("link", { name: "Kirim Rincian via WhatsApp" }).getAttribute("href") ?? ""
    );
    expect(pesanWa).toContain(
      "Total biaya awal (bulan pertama + instalasi): Rp777.500 (estimasi; status PPN biaya instalasi belum tercantum, mohon konfirmasi)"
    );

    fireEvent.click(screen.getByRole("button", { name: /Internet \+ TV/ }));
    const dropdown = screen.getByLabelText("Pilih Paket Internet + TV") as HTMLSelectElement;
    expect([...dropdown.options].map((opsi) => opsi.value)).toEqual(["velo-internet-tv"]);
  });

  it("sticky instalasi gratis tampil biaya awal tanpa label estimasi", () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[paketTv]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={[]}
        nomorWaSales="6281234567890"
      />
    );
    const barSticky = screen.getByRole("region", { name: "Ringkasan paket terpilih" });
    expect(barSticky.textContent).toContain("Rp277.500 biaya awal");
    expect(barSticky.textContent).not.toContain("estimasi biaya awal");
    expect(barSticky.textContent).not.toContain("Status PPN instalasi");
  });

  it("CTA kartu membawa add-on tercentang dan Hitung Estimator memindah fokus", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    render(
      <KatalogPaketInteraktif
        daftarPaket={[paketRumah]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={addonOtt}
        nomorWaSales="6281234567890"
      />
    );
    fireEvent.click(screen.getByLabelText(/WeTV VIP/));
    const ctaKartu = screen.getByRole("link", { name: /Langganan via WhatsApp paket Velo/ });
    expect(decodeURIComponent(ctaKartu.getAttribute("href") ?? "")).toContain("WeTV VIP");

    fireEvent.click(
      screen.getByRole("button", { name: /Hitung di Estimator|Terpilih di Estimator/ })
    );
    expect(document.activeElement?.id).toBe("judul-estimator");
  });

  it("bar ringkasan mobile di luar section estimator agar sticky dari grid", () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[paketRumah, paketTv]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={addonOtt}
        nomorWaSales="6281234567890"
      />
    );
    const bar = screen.getByRole("region", { name: "Ringkasan paket terpilih" });
    expect(bar.closest("#rincian-tagihan")).toBeNull();
    const kartuGrid = screen.getAllByRole("link", { name: /Langganan via WhatsApp paket/ })[0];
    expect(kartuGrid.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(bar.parentElement?.contains(document.getElementById("rincian-tagihan"))).toBe(true);
  });

  it("CTA kartu menyaring add-on per kategori dan menandai yang gratis", () => {
    const paketTvGratis: PaketPublik = {
      ...paketTv,
      nama: "Velo TV",
      benefit: ["Include ONT/Modem", "Instalasi Gratis", "FREE 3 BULAN Vidio Platinum"],
    };
    const paketBusiness: PaketPublik = {
      ...paketRumah,
      id: "business-50",
      slug: "business-50",
      nama: "Business",
      kategori: "business",
      benefit: ["ONT dengan fungsi Wi-Fi"],
    };
    render(
      <KatalogPaketInteraktif
        daftarPaket={[paketRumah, paketTvGratis, paketBusiness]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={addonOtt}
        nomorWaSales="6281234567890"
      />
    );
    fireEvent.click(screen.getByLabelText(/Vidio Platinum/));
    fireEvent.click(screen.getByLabelText(/WeTV VIP/));
    const ctaTv = screen.getByRole("link", { name: "Langganan via WhatsApp paket Velo TV" });
    const pesanTv = decodeURIComponent(ctaTv.getAttribute("href") ?? "");
    expect(pesanTv).toContain("add-on berbayar WeTV VIP");
    expect(pesanTv).toContain("Vidio Platinum gratis 3 bulan");

    fireEvent.click(screen.getByRole("button", { name: /^Business/ }));
    const ctaBusiness = screen.getByRole("link", {
      name: "Langganan via WhatsApp paket Business",
    });
    const pesanBusiness = decodeURIComponent(ctaBusiness.getAttribute("href") ?? "");
    expect(pesanBusiness).not.toContain("WeTV VIP");
    expect(pesanBusiness).not.toContain("Vidio Platinum");
  });

  it("rail punya fallback scroll natif sebelum Embla", () => {
    render(
      <GeserRail label="Daftar uji">
        <div>Slide satu</div>
        <div>Slide dua</div>
      </GeserRail>
    );
    const wadah = screen.getByRole("region", { name: "Daftar uji" });
    expect(wadah.className).toContain("overflow-x-auto");
    expect(wadah.firstElementChild?.className).toContain("[touch-action:pan-x_pan-y_pinch-zoom]");
    expect(wadah.firstElementChild?.className).not.toContain("touch-pan-x");
    expect(wadah.firstElementChild?.className).not.toContain("touch-pan-y");
    const sumberRail = readFileSync(
      resolve(process.cwd(), "src/components/rail/geser-rail.tsx"),
      "utf8"
    );
    expect(sumberRail).toContain("[touch-action:pan-y_pinch-zoom]");

    const aturMetrik = (scrollLeft: number) => {
      Object.defineProperty(wadah, "scrollLeft", { value: scrollLeft, configurable: true });
      Object.defineProperty(wadah, "clientWidth", { value: 200, configurable: true });
      Object.defineProperty(wadah, "scrollWidth", { value: 600, configurable: true });
    };
    const panahKiri = screen.getByRole("button", { name: /ke kiri/ });
    const panahKanan = screen.getByRole("button", { name: /ke kanan/ });
    aturMetrik(0);
    fireEvent.scroll(wadah);
    expect(panahKiri.getAttribute("aria-disabled")).toBe("true");
    expect(panahKanan.getAttribute("aria-disabled")).toBeNull();

    aturMetrik(400);
    fireEvent.scroll(wadah);
    expect(panahKiri.getAttribute("aria-disabled")).toBeNull();
    expect(panahKanan.getAttribute("aria-disabled")).toBe("true");
    const scrollBy = vi.fn();
    Object.defineProperty(wadah, "scrollBy", { value: scrollBy, configurable: true });
    fireEvent.click(panahKanan);
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it("banner ringan tanpa label jeda dan Home berpindah ke banner pertama", () => {
    render(
      <CarouselBannerBeranda
        daftarBanner={[
          {
            slug: "satu",
            judul: "Banner Satu",
            alt: "Banner Satu",
            gambar_url: "https://example.com/satu.jpg",
            tautan_tujuan: "/promo",
            urutan: 1,
            sudah_terbit: true,
          },
          {
            slug: "dua",
            judul: "Banner Dua",
            alt: "Banner Dua",
            gambar_url: "https://example.com/dua.jpg",
            tautan_tujuan: "/paket",
            urutan: 2,
            sudah_terbit: true,
          },
        ]}
      />
    );
    expect(screen.queryByRole("button", { name: /Jeda banner/ })).toBeNull();
    const section = screen.getByRole("region", { name: "Banner pilihan MyRepublic" });
    fireEvent.keyDown(section, { key: "End" });
    expect(within(section).getByLabelText(/2 dari 2: Banner Dua/)).toBeTruthy();
    fireEvent.keyDown(section, { key: "Home" });
    expect(within(section).getByLabelText(/1 dari 2: Banner Satu/)).toBeTruthy();
  });
});
