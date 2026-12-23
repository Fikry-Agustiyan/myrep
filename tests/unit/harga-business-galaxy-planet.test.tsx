import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import { DetailPaketAksi } from "@/components/paket/detail-paket-aksi";
import { KatalogPaketInteraktif } from "@/components/paket/katalog-paket-interaktif";
import { TabelPerbandingan } from "@/components/tabel-perbandingan/tabel-perbandingan";
import {
  ambilRincianHargaTampil,
  buatTautanWaPaket,
  type PaketPublik,
} from "@/lib/katalog/cakupan-lokasi";

interface PaketSeed {
  slug: string;
  nama: string;
  kategori: PaketPublik["kategori"];
  sub_tab?: string | null;
  kecepatan_mbps: number;
  kecepatan_booster_mbps: number | null;
  harga_bulanan_idr: number | null;
  harga_termasuk_ppn: boolean;
  harga_coret_idr: number | null;
  ideal_perangkat: string | null;
  benefit: string[];
  sumber: string;
  sumber_sekunder: boolean;
  sudah_terbit: boolean;
  maks_perangkat: number | null;
  label_unggulan: string | null;
  addon_gratis: string[];
  catatan_publik: string | null;
}

interface AddonSeed {
  slug: string;
  nama: string;
}

const seed = JSON.parse(readFileSync(resolve(process.cwd(), "data/seed-data.json"), "utf8")) as {
  paket: PaketSeed[];
  addon_perangkat: AddonSeed[];
  addon_ott: AddonSeed[];
};

function cariPaket(slug: string): PaketSeed {
  const paket = seed.paket.find((item) => item.slug === slug);
  if (!paket) throw new Error(`Paket seed tidak ditemukan: ${slug}`);
  return paket;
}

function kePaketPublik(paket: PaketSeed): PaketPublik {
  return {
    id: paket.slug,
    slug: paket.slug,
    nama: paket.nama,
    kategori: paket.kategori,
    subTab: paket.sub_tab ?? null,
    kecepatanMbps: paket.kecepatan_mbps,
    kecepatanBoosterMbps: paket.kecepatan_booster_mbps,
    hargaBulananIdr: paket.harga_bulanan_idr,
    hargaTermasukPpn: paket.harga_termasuk_ppn,
    hargaCoretIdr: paket.harga_coret_idr,
    idealPerangkat: paket.ideal_perangkat,
    maksPerangkat: paket.maks_perangkat,
    addonGratis: paket.addon_gratis,
    labelUnggulan: paket.label_unggulan,
    benefit: paket.benefit,
    catatanPublik: paket.catatan_publik,
    sudahTerbit: paket.sudah_terbit,
    sumberSekunder: paket.sumber_sekunder,
  };
}

describe("harga resmi Business, Galaxy Ultimate, dan Planet Movie", () => {
  afterEach(cleanup);

  it.each([
    ["business-50", "Business 50", 634000, 703740],
    ["business-100", "Business 100", 1034000, 1147740],
    ["business-300", "Business 300", 2234000, 2479740],
    ["businesspro-150", "BusinessPro 150", 2234000, 2479740],
    ["businesspro-500", "BusinessPro 500", 6034000, 6697740],
  ])(
    "harus memetakan %s ke harga resmi per bulan belum termasuk PPN ketika membaca seed",
    (slug, nama, harga, hargaPpn) => {
      const paket = cariPaket(slug);
      expect(paket.nama).toBe(nama);
      expect(paket.harga_bulanan_idr).toBe(harga);
      expect(paket.harga_termasuk_ppn).toBe(false);
      expect(paket.sumber_sekunder).toBe(false);
      expect(paket.sumber).toContain("Web resmi MyRepublic");
      const publik = kePaketPublik(paket);
      expect(ambilRincianHargaTampil(publik, "sebelum")).toMatchObject({
        hargaTampil: harga,
        akhiranPeriode: "/bulan",
        labelPpn: "Belum termasuk PPN 11%",
      });
      expect(ambilRincianHargaTampil(publik, "termasuk")).toMatchObject({
        hargaTampil: hargaPpn,
        akhiranPeriode: "/bulan",
        labelPpn: "Termasuk PPN 11%",
      });
    }
  );

  it("harus menampilkan Hubungi Sales tanpa Rp0 ketika harga Business 20 null", () => {
    const paket = cariPaket("business-20");
    expect(paket.harga_bulanan_idr).toBeNull();
    expect(paket.sumber_sekunder).toBe(false);
    render(<KartuPaket paket={kePaketPublik(paket)} nomorWaSales="6281234567890" />);
    expect(screen.getByText("Hubungi Sales untuk harga")).toBeTruthy();
    expect(screen.queryByText(/Rp0/)).toBeNull();
    expect(screen.queryByText(/NaN|null/)).toBeNull();
  });

  it("harus bebas Rp0 NaN null di rincian WhatsApp detail dan perbandingan ketika harga Business 20 null", () => {
    const publik = kePaketPublik(cariPaket("business-20"));
    for (const mode of ["sebelum", "termasuk"] as const) {
      expect(ambilRincianHargaTampil(publik, mode)).toEqual({
        hargaTampil: null,
        hargaCoretTampil: null,
        diskonPersen: null,
        akhiranPeriode: "/bulan",
        labelPpn: "Hubungi Sales untuk harga",
      });
      const pesanWa = decodeURIComponent(
        new URL(buatTautanWaPaket(publik, mode, "6281234567890")).searchParams.get("text") ?? ""
      );
      expect(pesanWa).toContain("Business 20");
      expect(pesanWa).not.toMatch(/Rp\s?0|NaN|null/);
    }

    const detail = render(<DetailPaketAksi paket={publik} nomorWaSales="6281234567890" />);
    expect(screen.getByText("Hubungi Sales untuk harga")).toBeTruthy();
    expect(detail.container.textContent).not.toMatch(/Rp\s?0|NaN|null/);
    const tautanWaDetail = screen.getByRole("link", { name: /Tanya via WhatsApp/ });
    expect(decodeURIComponent(tautanWaDetail.getAttribute("href") ?? "")).not.toMatch(
      /Rp\s?0|NaN|null/
    );
    cleanup();

    for (const modeTabel of ["baris", "kolom"] as const) {
      const tabel = render(
        <TabelPerbandingan
          daftarPaket={[publik, kePaketPublik(cariPaket("business-50"))]}
          modePpn={true}
          nomorWaSales="6281234567890"
          modeTabel={modeTabel}
        />
      );
      expect(screen.getAllByText("Hubungi Sales untuk harga").length).toBeGreaterThan(0);
      expect(tabel.container.textContent).not.toMatch(/Rp\s?0|NaN|null/);
      cleanup();
    }
  });

  it("harus menaruh Business 20 terakhir di sortir dan Hubungi Sales di estimator ketika harga null", () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[
          kePaketPublik(cariPaket("business-20")),
          kePaketPublik(cariPaket("business-50")),
        ]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={[]}
        nomorWaSales="6281234567890"
        kategoriAwal="business"
        paketEstimatorAwal="business-20"
      />
    );

    const urutanKartu = () =>
      screen
        .getAllByRole("heading", { level: 3 })
        .map((judul) => judul.textContent)
        .filter((judul) => judul === "Business 20" || judul === "Business 50");
    const pilihSort = screen.getByLabelText("Urutkan");
    fireEvent.change(pilihSort, { target: { value: "termurah" } });
    expect(urutanKartu()).toEqual(["Business 50", "Business 20"]);
    fireEvent.change(pilihSort, { target: { value: "termahal" } });
    expect(urutanKartu()).toEqual(["Business 50", "Business 20"]);

    const ringkasan = screen.getByRole("heading", {
      name: "Rincian Estimasi Tagihan",
    }).parentElement;
    expect(ringkasan?.textContent).toContain("Harga PaketHubungi Sales");
    expect(ringkasan?.textContent).toContain("Total belum dapat dihitung");
    expect(ringkasan?.textContent).not.toMatch(/Rp\s?0|NaN|null|Subtotal/);
    const tautanWaEstimator = screen.getByRole("link", {
      name: "Tanya Penawaran via WhatsApp Sales",
    });
    expect(decodeURIComponent(tautanWaEstimator.getAttribute("href") ?? "")).not.toMatch(
      /Rp\s?0|NaN|null/
    );
  });

  it.each([
    [
      true,
      "Paket Business ditampilkan setelah ditambah PPN 11% dari harga resmi; paket tanpa harga diterbitkan ditampilkan Hubungi Sales.",
    ],
    [
      false,
      "Paket Business menampilkan harga resmi belum termasuk PPN 11%; paket tanpa harga diterbitkan ditampilkan Hubungi Sales.",
    ],
  ])("harus menampilkan copy PPN Business sesuai kalkulasi ketika modePpn %s", (modePpn, copy) => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[kePaketPublik(cariPaket("business-50"))]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={[]}
        nomorWaSales="6281234567890"
        kategoriAwal="business"
        ppnAwal={modePpn}
      />
    );
    expect(screen.getByText(new RegExp(copy.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))).toBeTruthy();
    expect(screen.getAllByText(modePpn ? "Rp703.740" : "Rp634.000").length).toBeGreaterThan(0);
  });

  it("harus menyelaraskan subjudul bisnis termasuk PPN ketika kartu memakai mode termasuk", () => {
    const halamanBisnis = readFileSync(
      resolve(process.cwd(), "src/app/(public)/bisnis/page.tsx"),
      "utf8"
    );
    expect(halamanBisnis).toContain("Tarif berikut ditampilkan termasuk PPN 11% dari harga resmi");
    expect(halamanBisnis).toContain('modePpn="termasuk"');
    expect(halamanBisnis).not.toContain("Tarif resmi berikut belum termasuk PPN");
  });

  it.each([
    ["velo-internet-streaming-planet-movie", "Planet Movie", 375000],
    ["nexus-internet-streaming-planet-movie", "Planet Movie", 425000],
    ["prime-internet-streaming-planet-movie", "Planet Movie", 625000],
    ["wonder-internet-streaming-planet-movie", "Planet Movie", 775000],
    ["ultra-internet-streaming-planet-movie", "Planet Movie", 975000],
    ["velo-internet-streaming-galaxy-ultimate", "Galaxy Ultimate", 500000],
    ["nexus-internet-streaming-galaxy-ultimate", "Galaxy Ultimate", 425000],
    ["prime-internet-streaming-galaxy-ultimate", "Galaxy Ultimate", 625000],
    ["wonder-internet-streaming-galaxy-ultimate", "Galaxy Ultimate", 775000],
    ["ultra-internet-streaming-galaxy-ultimate", "Galaxy Ultimate", 975000],
  ])(
    "harus memetakan %s ke harga streaming resmi per bulan belum termasuk PPN ketika membaca seed",
    (slug, subTab, harga) => {
      const paket = cariPaket(slug);
      expect(paket.sub_tab).toBe(subTab);
      expect(paket.harga_bulanan_idr).toBe(harga);
      expect(paket.harga_termasuk_ppn).toBe(false);
      expect(paket.sumber_sekunder).toBe(false);
      expect(paket.sudah_terbit).toBe(true);
    }
  );

  it("harus tidak menerbitkan produk booster berbayar ketika harga booster tidak diterbitkan", () => {
    const namaProduk = [
      ...seed.paket.map((paket) => `${paket.slug} ${paket.nama}`),
      ...seed.addon_perangkat.map((addon) => `${addon.slug} ${addon.nama}`),
      ...seed.addon_ott.map((addon) => `${addon.slug} ${addon.nama}`),
    ];
    expect(namaProduk.some((nama) => /booster/i.test(nama))).toBe(false);
  });
});
