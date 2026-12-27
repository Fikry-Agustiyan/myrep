import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { KatalogPaketInteraktif } from "@/components/paket/katalog-paket-interaktif";
import { DaftarPromo } from "@/components/promo/daftar-promo";
import type { PaketPublik, PromoPublik } from "@/lib/katalog/tipe-katalog";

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
  addonGratis: ["vidio-platinum"],
  labelUnggulan: null,
  benefit: ["Unlimited"],
  catatanPublik: null,
  sudahTerbit: true,
  sumberSekunder: false,
};

const paketBusiness: PaketPublik = {
  ...paketRumah,
  id: "business-50",
  slug: "business-50",
  nama: "Business 50",
  kategori: "business",
  kecepatanMbps: 50,
  hargaBulananIdr: 634000,
  addonGratis: [],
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

const promoAktif: PromoPublik = {
  id: "aktif",
  slug: "promo-aktif",
  nama: "Promo Aktif",
  periode: "1–31 Des 2026",
  periodeMulai: "2026-12-01",
  periodeSelesai: "2026-12-31",
  catatanPublik: null,
  deskripsi: "Promo yang masih berlaku.",
  gambarUrl: null,
};

const promoBerakhir: PromoPublik = {
  ...promoAktif,
  id: "berakhir",
  slug: "promo-berakhir",
  nama: "Promo Lama",
  periode: "Sampai 30 Nov 2026",
  periodeMulai: null,
  periodeSelesai: "2026-11-30",
  deskripsi: "Promo yang sudah lewat.",
};

describe("paket, promo, dan estimator", () => {
  afterEach(cleanup);

  it("harus default paket rumah tanpa business dan estimator rumah", () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[paketBusiness, paketRumah]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={addonOtt}
        nomorWaSales="6281234567890"
      />
    );

    expect(screen.getByRole("button", { name: /Semua Rumah/ }).getAttribute("aria-pressed")).toBe(
      "true"
    );
    expect(screen.getByText("Menampilkan 1 dari 1 paket rumah")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /^Business 50 / })).toBeNull();
    expect(screen.getByLabelText("Pilih Paket Rumah")).toBeTruthy();
    expect((screen.getByLabelText("Pilih Paket Rumah") as HTMLSelectElement).value).toBe(
      "velo-internet-only"
    );

    fireEvent.click(screen.getByRole("button", { name: /Business/ }));
    expect(screen.getByRole("heading", { name: /^Business 50 / })).toBeTruthy();
    expect(screen.getByLabelText("Pilih Paket Business")).toBeTruthy();
  });

  it("harus menampilkan rincian estimator, chip add-on, dan total termasuk PPN yang jelas", () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[paketRumah]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={addonOtt}
        nomorWaSales="6281234567890"
      />
    );

    const ringkasan = screen.getByRole("heading", {
      name: "Rincian Tagihan",
    }).parentElement as HTMLElement;
    expect(within(ringkasan).getAllByText("Vidio Platinum").length).toBeGreaterThanOrEqual(2);
    expect(within(ringkasan).getByText("Gratis termasuk paket")).toBeTruthy();
    expect(ringkasan.textContent).toContain("Subtotal sebelum PPNRp250.000");
    expect(ringkasan.textContent).toContain("PPN 11%Rp27.500");
    expect(ringkasan.textContent).toContain("Total/bulanRp277.500");
    expect(ringkasan.textContent).toContain("Total akhir di atas sudah termasuk PPN 11%.");

    fireEvent.click(screen.getByLabelText(/WeTV VIP/));
    expect(ringkasan.textContent).toContain("Rp33.300/bulan termasuk PPN");
    expect(ringkasan.textContent).toContain("Subtotal sebelum PPNRp280.000");
    expect(ringkasan.textContent).toContain("PPN 11%Rp30.800");
    expect(ringkasan.textContent).toContain("Total/bulanRp310.800");
    const tautanWa = within(ringkasan).getByRole("link", { name: "Langganan via WhatsApp" });
    expect(decodeURIComponent(tautanWa.getAttribute("href") ?? "")).toContain(
      "Total termasuk PPN 11%: Rp310.800/bulan"
    );
  });

  it("add-on OTT pilihan rumah tidak terbawa ke estimator Business", () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[paketRumah, paketBusiness]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={addonOtt}
        nomorWaSales="6281234567890"
      />
    );

    fireEvent.click(screen.getByLabelText(/WeTV VIP/));
    fireEvent.click(screen.getByRole("button", { name: /Business/ }));

    const ringkasan = screen.getByRole("heading", {
      name: "Rincian Tagihan",
    }).parentElement as HTMLElement;
    expect(screen.getByLabelText("Pilih Paket Business")).toBeTruthy();
    expect(within(ringkasan).queryByText("WeTV VIP")).toBeNull();
    expect(ringkasan.textContent).toContain("Subtotal sebelum PPNRp634.000");
    expect(ringkasan.textContent).toContain("PPN 11%Rp69.740");
    expect(ringkasan.textContent).toContain("Total/bulanRp703.740");
    const tautanWa = within(ringkasan).getByRole("link", { name: "Langganan via WhatsApp" });
    const pesanWa = decodeURIComponent(tautanWa.getAttribute("href") ?? "");
    expect(pesanWa).not.toContain("WeTV VIP");
    expect(pesanWa).toContain("tanpa add-on berbayar");
    expect(pesanWa).toContain("Total termasuk PPN 11%: Rp703.740/bulan");
  });

  it("memilih paket di estimator mempertahankan fokus di select", () => {
    const paketLain: PaketPublik = {
      ...paketRumah,
      id: "velo-300",
      slug: "velo-300",
      nama: "Velo 300",
      kecepatanMbps: 300,
    };
    render(
      <KatalogPaketInteraktif
        daftarPaket={[paketRumah, paketLain]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={addonOtt}
        nomorWaSales="6281234567890"
      />
    );

    const selectPaket = screen.getByLabelText("Pilih Paket Rumah");
    selectPaket.focus();
    fireEvent.change(selectPaket, {
      target: { value: "velo-300" },
    });
    expect(document.activeElement).toBe(selectPaket);
  });

  it("harus melipat promo berakhir dalam details dan hanya promo berjalan yang punya Ambil promo", () => {
    const { container } = render(
      <DaftarPromo
        daftarPromo={[promoAktif, promoBerakhir]}
        nomorWaSales="6281234567890"
        tanggalHariIni="2026-12-24"
        tingkatJudul={2}
      />
    );

    const details = container.querySelector("details");
    expect(details).toBeTruthy();
    expect(details?.hasAttribute("open")).toBe(false);
    expect(within(details as HTMLElement).getByText("Promo berakhir (1)")).toBeTruthy();
    expect(within(details as HTMLElement).queryByRole("img")).toBeNull();
    fireEvent.click(within(details as HTMLElement).getByText("Promo berakhir (1)"));
    expect(details?.hasAttribute("open")).toBe(true);
    fireEvent(details as HTMLElement, new Event("toggle"));
    expect(
      within(details as HTMLElement).getByRole("heading", { name: "Promo Lama" })
    ).toBeTruthy();
    expect(within(details as HTMLElement).queryByRole("link", { name: /Ambil promo/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Ambil promo Promo Aktif/ })).toBeTruthy();
  });
});
