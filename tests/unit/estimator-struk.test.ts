import { describe, expect, it } from "vitest";
import {
  deteksiDurasiAddonGratisDariBenefit,
  deteksiSlugAddonGratisDariBenefit,
  hitungRingkasanAddonDanTagihan,
  type PaketPublik,
} from "@/lib/katalog/cakupan-lokasi";

const paket: PaketPublik = {
  id: "1",
  slug: "velo-streaming",
  nama: "Velo",
  kategori: "internet_streaming",
  subTab: "Star Movie",
  kecepatanMbps: 150,
  kecepatanBoosterMbps: null,
  hargaBulananIdr: 250000,
  hargaTermasukPpn: false,
  hargaCoretIdr: null,
  idealPerangkat: null,
  maksPerangkat: null,
  addonGratis: ["vidio-platinum"],
  labelUnggulan: null,
  benefit: ["FREE Vidio Platinum", "FREE WeTV", "FREE Vision+"],
  catatanPublik: null,
  sudahTerbit: true,
  sumberSekunder: false,
};

const addonOtt = [
  { slug: "vidio-platinum", hargaBulananIdr: 35000, hargaTermasukPpn: false },
  { slug: "wetv-vip", hargaBulananIdr: 30000, hargaTermasukPpn: false },
  { slug: "vision-plus-premium-movies", hargaBulananIdr: 30000, hargaTermasukPpn: false },
];

describe("estimator struk", () => {
  it("harus mendeteksi WeTV gratis dari benefit ketika addonGratis tidak memuatnya", () => {
    expect(
      deteksiSlugAddonGratisDariBenefit(
        paket.benefit,
        addonOtt.map((item) => item.slug)
      )
    ).toEqual(["vidio-platinum", "wetv-vip"]);
  });

  it("harus menandai benefit gratis berdurasi agar tidak tampil permanen", () => {
    const benefit = ["FREE 12 BULAN Vidio Platinum", "WeTV gratis selama 3 bulan"];
    expect(
      deteksiDurasiAddonGratisDariBenefit(
        benefit,
        addonOtt.map((item) => item.slug)
      )
    ).toEqual(
      new Map([
        ["vidio-platinum", "12 bulan"],
        ["wetv-vip", "3 bulan"],
      ])
    );
    const hasil = hitungRingkasanAddonDanTagihan({ ...paket, benefit }, [], addonOtt, []);
    expect(hasil.petaDurasiAddonGratis.get("vidio-platinum")).toBe("12 bulan");
    expect(hasil.hasilEstimasi?.subtotal).toBe(250000);
  });

  it("harus tidak menagih WeTV dua kali ketika dipilih manual", () => {
    const hasil = hitungRingkasanAddonDanTagihan(paket, [], addonOtt, ["wetv-vip"]);
    expect(hasil.hasilEstimasi?.addonBerbayar).toEqual([]);
    expect(hasil.hasilEstimasi?.subtotal).toBe(250000);
    expect(hasil.hasilEstimasi?.ppn).toBe(27500);
    expect(hasil.hasilEstimasi?.total).toBe(277500);
    expect(hasil.addonBerbayarSlugs).toEqual([]);
  });

  it("harus tetap menagih Vision+ Premium ketika benefit hanya Vision+ dasar", () => {
    const hasil = hitungRingkasanAddonDanTagihan(paket, [], addonOtt, [
      "vision-plus-premium-movies",
    ]);
    expect(hasil.hasilEstimasi?.addonBerbayar.map((item) => item.slug)).toEqual([
      "vision-plus-premium-movies",
    ]);
    expect(hasil.hasilEstimasi?.total).toBe(310800);
  });
});
