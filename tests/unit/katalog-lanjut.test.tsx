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
import { buatBarisKelayakanPromo } from "@/lib/validasi/promo";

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
    expect(
      buatBarisKelayakanPromo({
        nama: "Android Box",
        deskripsi:
          "Khusus yang sudah berlangganan. Harga Rp85.000 per bulan, belum termasuk PPN 11%.",
        catatanPublik: null,
      })
    ).toContain("harga Rp85.000 per bulan belum termasuk PPN 11%");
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

    fireEvent.click(screen.getByRole("button", { name: /Internet \+ TV/ }));
    const dropdown = screen.getByLabelText("Pilih Paket Internet + TV") as HTMLSelectElement;
    expect([...dropdown.options].map((opsi) => opsi.value)).toEqual(["velo-internet-tv"]);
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

  it("rail punya fallback scroll natif sebelum Embla", () => {
    render(
      <GeserRail label="Daftar uji">
        <div>Slide satu</div>
        <div>Slide dua</div>
      </GeserRail>
    );
    const wadah = screen.getByRole("region", { name: "Daftar uji" });
    expect(wadah.className).toContain("overflow-x-auto");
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
