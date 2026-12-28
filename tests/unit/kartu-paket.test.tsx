import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import type { PaketPublik } from "@/lib/katalog/tipe-katalog";

const paketDasar: PaketPublik = {
  id: "velo",
  slug: "velo",
  nama: "Velo",
  kategori: "internet_only",
  subTab: null,
  kecepatanMbps: 150,
  kecepatanBoosterMbps: 350,
  hargaBulananIdr: 250000,
  hargaTermasukPpn: false,
  hargaCoretIdr: null,
  idealPerangkat: "1-8 device",
  maksPerangkat: 8,
  addonGratis: [],
  labelUnggulan: null,
  benefit: ["Unlimited", "Modem", "Instalasi", "Simetris", "Unlimited", "  "],
  catatanPublik: null,
  sudahTerbit: true,
  sumberSekunder: false,
};

describe("kartu paket rumah yang terhubung", () => {
  afterEach(cleanup);

  it("harus menampilkan persona, tiga manfaat utama, dan sisanya dalam disclosure ketika data terbit lengkap", () => {
    const { container } = render(<KartuPaket paket={paketDasar} nomorWaSales="6281234567890" />);

    expect(screen.getByText("Cocok untuk 1-8 device")).toBeTruthy();
    expect(
      screen.getByText("Boost 350 Mbps, hanya selama promo aktif pelanggan baru")
    ).toBeTruthy();
    expect(screen.getByText("Lihat 1 manfaat lainnya")).toBeTruthy();
    expect(container.querySelector("details")).toBeTruthy();
    expect(screen.getAllByText("Unlimited")).toHaveLength(1);
  });

  it("harus menampilkan total termasuk PPN dominan dan rincian dasar secara default", () => {
    const { container } = render(
      <KartuPaket
        paket={{ ...paketDasar, addonGratis: ["vidio-platinum"] }}
        nomorWaSales="6281234567890"
      />
    );

    expect(screen.getByText("Rp277.500")).toBeTruthy();
    expect(screen.getByText("Termasuk PPN 11%")).toBeTruthy();
    expect(
      screen.getByText(/Harga dasar Rp250\.000 \+ PPN 11% \(Rp27\.500\) = Rp277\.500\/bulan/)
    ).toBeTruthy();
    expect(screen.getByText("Vidio Platinum")).toBeTruthy();
    expect(screen.getByText("Gratis")).toBeTruthy();
    const tautanWa = container.querySelector('a[href^="https://wa.me/"]');
    expect(decodeURIComponent(tautanWa?.getAttribute("href") ?? "")).toContain(
      "Rp277.500/bulan total termasuk PPN 11%"
    );
  });

  it("harus jujur tanpa persona dan formula ketika harga null dan persona kosong", () => {
    render(
      <KartuPaket
        paket={{ ...paketDasar, hargaBulananIdr: null, idealPerangkat: null, benefit: [] }}
        nomorWaSales="6281234567890"
      />
    );

    expect(screen.getByText("Hubungi Sales untuk harga")).toBeTruthy();
    expect(screen.queryByText(/Cocok untuk/)).toBeNull();
    expect(screen.queryByText(/PPN 11% \(/)).toBeNull();
  });

  it("harus tidak membuat formula turunan ketika harga sudah termasuk PPN", () => {
    render(
      <KartuPaket
        paket={{ ...paketDasar, hargaTermasukPpn: true }}
        nomorWaSales="6281234567890"
        modePpn="termasuk"
      />
    );

    expect(screen.getByText("Termasuk PPN 11%")).toBeTruthy();
    expect(screen.queryByText(/\+ PPN 11% \(/)).toBeNull();
  });

  it("harus menampilkan rincian dasar juga pada kartu business", () => {
    render(
      <KartuPaket paket={{ ...paketDasar, kategori: "business" }} nomorWaSales="6281234567890" />
    );
    expect(screen.getByText("Rp277.500")).toBeTruthy();
    expect(screen.getByText(/Harga dasar Rp250\.000 \+ PPN 11%/)).toBeTruthy();
  });

  it.each([
    ["harga nol", { hargaBulananIdr: 0 }],
    ["sumber sekunder termasuk PPN", { sumberSekunder: true, hargaTermasukPpn: true }],
  ])("harus tidak menampilkan formula turunan ketika %s", (_nama, perubahan) => {
    render(<KartuPaket paket={{ ...paketDasar, ...perubahan }} nomorWaSales="6281234567890" />);
    expect(screen.queryByText(/Harga dasar .*\+ PPN 11% \(/)).toBeNull();
  });

  it("harus tanpa disclosure dan membersihkan spasi ketika manfaat bersih maksimal tiga", () => {
    const { container } = render(
      <KartuPaket
        paket={{
          ...paketDasar,
          benefit: ["  Unlimited  ", " Modem", "Instalasi ", "Unlimited", " "],
        }}
        nomorWaSales="6281234567890"
      />
    );
    expect(container.querySelector("details")).toBeNull();
    expect(screen.getByText("Unlimited")).toBeTruthy();
    expect(screen.queryByText(/manfaat lainnya/)).toBeNull();
  });

  it.each([150, 100])(
    "harus menyembunyikan booster %i Mbps ketika tidak lebih besar dari kecepatan dasar 150 Mbps",
    (kecepatanBoosterMbps) => {
      render(
        <KartuPaket paket={{ ...paketDasar, kecepatanBoosterMbps }} nomorWaSales="6281234567890" />
      );
      expect(screen.queryByText(/Boost \d+ Mbps/)).toBeNull();
    }
  );

  it.each([150, 500])(
    "harus memakai copy netral tanpa klaim reguler unggul kecepatan pada kartu BusinessPro %i",
    (kecepatanMbps) => {
      render(
        <KartuPaket
          paket={{
            ...paketDasar,
            id: `businesspro-${kecepatanMbps}`,
            slug: `businesspro-${kecepatanMbps}`,
            nama: "BusinessPro",
            kategori: "business",
            kecepatanMbps,
            kecepatanBoosterMbps: null,
            benefit: ["1 IP public static", "GRATIS 1 Access Point", "Biaya Instalasi Rp1.000.000"],
          }}
          nomorWaSales="6281234567890"
        />
      );
      expect(
        screen.getByText(
          "BusinessPro untuk kebutuhan IP public static dan access point; bandingkan kecepatan dan biaya instalasi dengan Business reguler sebelum memilih."
        )
      ).toBeTruthy();
      expect(screen.queryByText(/unggul di kecepatan/)).toBeNull();
    }
  );

  it("harus tidak memakai copy Business reguler pada kartu BusinessPro berbenefit instalasi gratis", () => {
    render(
      <KartuPaket
        paket={{
          ...paketDasar,
          id: "businesspro-150",
          slug: "businesspro-150",
          nama: "BusinessPro",
          kategori: "business",
          kecepatanMbps: 150,
          kecepatanBoosterMbps: null,
          benefit: ["Instalasi gratis"],
        }}
        nomorWaSales="6281234567890"
      />
    );
    expect(screen.queryByText(/Business reguler gratis instalasi/)).toBeNull();
  });

  it("harus tetap memakai copy Business reguler pada kartu Business berbenefit instalasi gratis", () => {
    render(
      <KartuPaket
        paket={{
          ...paketDasar,
          id: "business-150",
          slug: "business-150",
          nama: "Business",
          kategori: "business",
          kecepatanMbps: 150,
          kecepatanBoosterMbps: null,
          benefit: ["Instalasi gratis"],
        }}
        nomorWaSales="6281234567890"
      />
    );
    expect(
      screen.getByText(
        "Business reguler gratis instalasi pada data paket; bandingkan kecepatan dan biaya instalasi dengan BusinessPro sebelum memilih."
      )
    ).toBeTruthy();
  });

  it("harus menampilkan kecepatan sekali di judul tanpa pengulangan angka besar", () => {
    render(
      <KartuPaket
        paket={{ ...paketDasar, nama: "Business 150", kecepatanBoosterMbps: null }}
        nomorWaSales="6281234567890"
      />
    );
    expect(screen.getByRole("heading", { name: "Business 150 Mbps" })).toBeTruthy();
    expect(screen.getAllByText(/150 Mbps/)).toHaveLength(1);
  });

  it("harus memberi hierarki harga yang sama pada kartu tanpa harga seperti Neo", () => {
    render(
      <KartuPaket
        paket={{
          ...paketDasar,
          nama: "Neo",
          kecepatanMbps: 100,
          kecepatanBoosterMbps: null,
          hargaBulananIdr: null,
          idealPerangkat: null,
        }}
        nomorWaSales="6281234567890"
      />
    );
    expect(screen.getByRole("heading", { name: "Neo 100 Mbps" })).toBeTruthy();
    expect(screen.getByText("Hubungi Sales untuk harga")).toBeTruthy();
    expect(screen.getByText("Konfirmasi harga terbaru ke Sales")).toBeTruthy();
    expect(screen.getByText("Cocok untuk pemakaian ringan")).toBeTruthy();
  });

  it("harus menampilkan chevron dekoratif pada disclosure manfaat", () => {
    const { container } = render(<KartuPaket paket={paketDasar} nomorWaSales="6281234567890" />);
    const chevron = container.querySelector("summary svg");
    expect(chevron?.getAttribute("aria-hidden")).toBe("true");
  });
});
