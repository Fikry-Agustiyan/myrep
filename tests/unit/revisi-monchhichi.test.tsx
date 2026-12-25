import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { KartuPromo } from "@/components/kartu-promo/kartu-promo";
import type { PromoPublik } from "@/lib/katalog/tipe-katalog";

const baca = (p: string) => readFileSync(resolve(process.cwd(), p), "utf8");
const promo: PromoPublik = {
  id: "1",
  slug: "gratis-internet-7-bulan-air",
  nama: "Gratis Internet 7 Bulan",
  periode: "Periode belum tercantum",
  periodeMulai: null,
  periodeSelesai: null,
  catatanPublik: null,
  deskripsi: "Deskripsi.",
  gambarUrl: null,
};

describe("revisi temuan audit publik", () => {
  afterEach(cleanup);
  it("promo tanpa periode tidak menampilkan CTA Ambil promo", () => {
    render(<KartuPromo promo={promo} nomorWaSales="6281234567890" />);
    expect(screen.queryByRole("link", { name: /Ambil promo/ })).toBeNull();
    expect(screen.getByText(/Periode promo belum tercantum/)).toBeTruthy();
  });
  it("promo 400 Mbps menampilkan harga final termasuk PPN", () => {
    render(
      <KartuPromo
        promo={{ ...promo, slug: "bebas-buffering-400-mbps", periodeMulai: "2026-01-01" }}
        nomorWaSales="6281234567890"
      />
    );
    expect(screen.getByText(/Rp333\.000\/bulan termasuk PPN 11%/)).toBeTruthy();
  });
  it("recommender mengunci langkah dan estimator menyembunyikan OTT untuk Business", () => {
    const s = baca("src/components/paket/katalog-paket-interaktif.tsx");
    expect(s).toContain("disabled={jumlahPerangkatKuis === null}");
    expect(s).toContain('paketTerpilihEstimator.kategori === "business"');
    expect(s).toContain("item-checkbox-addon-terpilih");
  });
  it("skeleton loading detail tersedia dan statistik memakai koma desimal", () => {
    expect(baca("src/app/(public)/paket/[slug]/loading.tsx")).toContain("aria-busy");
    expect(baca("src/app/(public)/tentang-kami/page.tsx")).toContain("1,6 juta");
  });
});
