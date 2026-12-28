import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ambilAngkaUtamaPromo, KartuPromo } from "@/components/kartu-promo/kartu-promo";
import { urutkanPromoPublik } from "@/lib/validasi/promo";
import type { PromoPublik } from "@/lib/katalog/tipe-katalog";

const promoDasar: PromoPublik = {
  id: "1",
  slug: "promo-uji",
  nama: "Promo Hanya Rp121.226 di Bulan Ke-2",
  periode: "12–31 Des 2026",
  periodeMulai: "2026-12-12",
  periodeSelesai: "2026-12-31",
  catatanPublik: null,
  deskripsi: "Deskripsi promo uji.",
  gambarUrl: null,
};

describe("kartu promo rumah yang terhubung", () => {
  afterEach(cleanup);

  it("harus menampilkan angka besar, CTA Ambil promo via WhatsApp, dan detail ketika promo aktif", () => {
    render(<KartuPromo promo={promoDasar} nomorWaSales="6281234567890" />);
    expect(ambilAngkaUtamaPromo(promoDasar.nama)).toBe("Rp121.226");
    const tautanAmbil = screen.getByRole("link", { name: /Ambil promo .* via WhatsApp/ });
    expect(tautanAmbil.textContent).toContain("Ambil promo");
    expect(decodeURIComponent(tautanAmbil.getAttribute("href") ?? "")).toContain(
      "saya ingin mengambil promo"
    );
    expect(screen.getByRole("link", { name: /Lihat Detail Promo/ })).toBeTruthy();
    expect(screen.getByText("12–31 Des 2026")).toBeTruthy();
  });

  it("harus tanpa CTA Ambil promo ketika promo berakhir", () => {
    render(<KartuPromo promo={promoDasar} nomorWaSales="6281234567890" berakhir />);
    expect(screen.queryByRole("link", { name: /Ambil promo/ })).toBeNull();
    expect(screen.getByRole("link", { name: /Lihat Detail Promo/ })).toBeTruthy();
  });

  it("harus satu pita visual seragam ketika kartu bergambar, berangka, atau tanpa keduanya", () => {
    const cssGambar = readFileSync(
      resolve(process.cwd(), "src/components/gambar-konten/gambar-konten.module.css"),
      "utf8"
    );
    const cssKartu = readFileSync(
      resolve(process.cwd(), "src/components/kartu-promo/kartu-promo.module.css"),
      "utf8"
    );
    expect(cssGambar).toMatch(/\.rasio-kartu\.wadah-promo\s*\{[^}]*aspect-ratio: 2 \/ 1/);
    expect(cssKartu).toMatch(/\.visual-angka\s*\{[^}]*aspect-ratio: 2 \/ 1/);

    const bergambar = render(
      <KartuPromo
        promo={{ ...promoDasar, gambarUrl: "/images/ott/vidio.webp" }}
        nomorWaSales="6281234567890"
      />
    );
    expect(bergambar.container.querySelectorAll("p")).toHaveLength(3);
    expect(screen.queryByText("Rp121.226")).toBeNull();
    cleanup();

    render(<KartuPromo promo={promoDasar} nomorWaSales="6281234567890" />);
    expect(screen.getByText("Rp121.226")).toBeTruthy();
    cleanup();

    render(
      <KartuPromo
        promo={{ ...promoDasar, nama: "Gratis Vidio Lite", gambarUrl: null }}
        nomorWaSales="6281234567890"
      />
    );
    expect(screen.getAllByText("Gratis Vidio Lite").length).toBeGreaterThanOrEqual(2);
  });

  it("harus tanpa angka karangan ketika judul tidak memuat angka", () => {
    expect(ambilAngkaUtamaPromo("Gratis Vidio Lite")).toBeNull();
  });

  it("harus memprioritaskan angka Dapat dan Bonus ketika membaca nama promo seed nyata", () => {
    const seed = JSON.parse(
      readFileSync(resolve(process.cwd(), "data/seed-data.json"), "utf8")
    ) as { promo: { nama: string }[] };
    expect(seed.promo.map((promo) => ambilAngkaUtamaPromo(promo.nama))).toEqual([
      null,
      "400 Mbps",
      "85 Ribu",
      null,
      "7 Bulan",
      "1 Bulan",
      "Rp121.226",
      "4 Bulan",
      "24 Bulan",
    ]);
  });

  it("harus kontras badge semua status minimal 4,5 dari token nyata ketika token berubah", () => {
    const token = readFileSync(resolve(process.cwd(), "src/styles/tokens.css"), "utf8");
    const lencana = readFileSync(
      resolve(process.cwd(), "src/components/promo/lencana-status-promo.tsx"),
      "utf8"
    );
    const ambilToken = (nama: string) => {
      const cocok = token.match(new RegExp(`--${nama}:\\s*(#[0-9a-fA-F]{6})`));
      if (!cocok) throw new Error(`token ${nama} tidak ditemukan`);
      return cocok[1];
    };
    const luminansi = (hex: string) => {
      const kanal = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const linier = kanal.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * linier[0] + 0.7152 * linier[1] + 0.0722 * linier[2];
    };
    const rasio = (depan: string, belakang: string) => {
      const [terang, gelap] = [luminansi(depan), luminansi(belakang)].sort((a, b) => b - a);
      return (terang + 0.05) / (gelap + 0.05);
    };
    const pasangan = [
      ["aktif", "rds-primary-200", "base-white"],
      ["berakhir", "surface-light-muted", "placeholder"],
      ["belum_dimulai", "rds-primary-25", "base-white"],
      ["periode_belum_tercantum", "rds-primary-25", "base-white"],
    ] as const;
    for (const [status, latar, teks] of pasangan) {
      expect(lencana).toContain(`bg-${latar} text-${teks}`);
      expect(rasio(ambilToken(teks), ambilToken(latar)), status).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("harus mengurutkan aktif sebelum belum dimulai, periode belum tercantum, dan berakhir", () => {
    const daftar = [
      { id: "berakhir", periodeMulai: null, periodeSelesai: "2026-11-30" },
      { id: "cek", periodeMulai: null, periodeSelesai: null },
      { id: "belum", periodeMulai: "2027-01-01", periodeSelesai: "2027-01-31" },
      { id: "aktif", periodeMulai: "2026-12-01", periodeSelesai: "2026-12-31" },
    ];
    expect(urutkanPromoPublik(daftar, "2026-12-22").map((item) => item.id)).toEqual([
      "aktif",
      "belum",
      "cek",
      "berakhir",
    ]);
  });
});
