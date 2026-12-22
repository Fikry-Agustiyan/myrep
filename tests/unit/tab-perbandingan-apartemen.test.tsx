import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { KatalogPaketInteraktif } from "@/components/paket/katalog-paket-interaktif";
import type { PaketPublik } from "@/lib/katalog/cakupan-lokasi";

const paket: PaketPublik = {
  id: "velo",
  slug: "velo",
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
  benefit: ["Unlimited"],
  catatanPublik: null,
  sudahTerbit: true,
  sumberSekunder: false,
};

const paketBusiness: PaketPublik = {
  ...paket,
  id: "business-300",
  slug: "business-300",
  nama: "Business 300",
  kategori: "business",
  kecepatanMbps: 300,
  hargaBulananIdr: 999000,
  sumberSekunder: true,
};

describe("tab perbandingan segmen apartemen", () => {
  afterEach(cleanup);

  it("harus melewati tab Business ketika navigasi keyboard End dan ArrowRight pada segmen apartemen", () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[paket, paketBusiness]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={[]}
        nomorWaSales="6281234567890"
        segmenAwal="apartemen"
      />
    );

    expect(screen.queryByRole("tab", { name: "Business" })).toBeNull();
    const pilihanEstimator = screen.getByLabelText("Pilih Paket Internet") as HTMLSelectElement;
    expect([...pilihanEstimator.options].map((opsi) => opsi.value)).toEqual(["velo"]);
    expect(screen.getByRole("tabpanel").textContent).not.toContain("Business 300");

    const tabAwal = screen.getByRole("tab", { name: "Internet Only" });
    tabAwal.focus();
    fireEvent.keyDown(tabAwal, { key: "End" });

    const tabTerakhir = screen.getByRole("tab", { name: "MyRepublic Air" });
    expect(tabTerakhir.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tabTerakhir);

    fireEvent.keyDown(tabTerakhir, { key: "ArrowRight" });

    expect(tabAwal.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tabAwal);
  });

  it("harus mereset tab Business ketika segmen apartemen dipilih", () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[paket, paketBusiness]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={[]}
        nomorWaSales="6281234567890"
        kategoriAwal="business"
        segmenAwal="apartemen"
      />
    );

    expect(screen.queryByRole("tab", { name: "Business" })).toBeNull();
    expect(screen.getByRole("tab", { name: "Internet Only" }).getAttribute("aria-selected")).toBe(
      "true"
    );
    expect(screen.getByRole("tabpanel").textContent).toContain("Velo");
    expect(screen.getByRole("tabpanel").textContent).not.toContain("Business 300");
  });

  it("harus menampilkan durasi benefit gratis ketika benefit berdurasi", () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[
          {
            ...paket,
            addonGratis: ["vidio-platinum"],
            benefit: ["FREE 12 BULAN Vidio Platinum"],
          },
        ]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={[
          {
            id: "vidio",
            slug: "vidio-platinum",
            nama: "Vidio Platinum",
            hargaBulananIdr: 35000,
            hargaCoretIdr: null,
            hargaTermasukPpn: false,
          },
        ]}
        nomorWaSales="6281234567890"
      />
    );

    expect(screen.getByText("Gratis 12 bulan")).toBeTruthy();
    expect(screen.getByText("gratis 12 bulan")).toBeTruthy();
    expect(screen.queryByText("Gratis (termasuk paket)")).toBeNull();
  });

  it("harus menampilkan add-on gratis dan berbayar ketika harga paket null", () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[
          {
            ...paket,
            id: "neo",
            slug: "neo",
            nama: "Neo",
            hargaBulananIdr: null,
            addonGratis: ["wetv-vip"],
            benefit: ["FREE WeTV"],
          },
        ]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={[
          {
            id: "wetv",
            slug: "wetv-vip",
            nama: "WeTV VIP",
            hargaBulananIdr: 30000,
            hargaCoretIdr: null,
            hargaTermasukPpn: false,
          },
          {
            id: "vision",
            slug: "vision-plus-premium-movies",
            nama: "Vision+ Premium Movies",
            hargaBulananIdr: 30000,
            hargaCoretIdr: null,
            hargaTermasukPpn: false,
          },
        ]}
        nomorWaSales="6281234567890"
        paketEstimatorAwal="neo"
      />
    );

    fireEvent.click(screen.getByRole("checkbox", { name: /Vision\+ Premium Movies/ }));

    const ringkasan = screen.getByRole("heading", {
      name: "Rincian Estimasi Tagihan",
    }).parentElement;
    expect(ringkasan?.textContent).toContain("Harga PaketHubungi Sales");
    expect(ringkasan?.textContent).toContain("WeTV VIP termasuk paketRp0");
    expect(ringkasan?.textContent).toContain("Vision+ Premium MoviesRp30.000");
    expect(ringkasan?.textContent).toContain("Total belum dapat dihitung");
    expect(ringkasan?.textContent).not.toContain("Subtotal");
  });
});
