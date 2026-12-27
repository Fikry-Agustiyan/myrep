import { describe, expect, it } from "vitest";
import seed from "../../data/seed-data.json";

describe("data publik", () => {
  it("faq terbit tidak memuat nomor lain atau cabang", () => {
    const teks = JSON.stringify(seed.faq);
    expect(teks).not.toContain("08898");
    expect(teks.toLowerCase()).not.toContain("kantor cabang");
    expect(teks).toContain("WhatsApp Sales");
  });

  it("promo berharga menyebut belum termasuk ppn", () => {
    const promo = seed.promo.filter((item) =>
      ["bebas-buffering-400-mbps", "android-entertainment-box-85-ribu"].includes(item.slug)
    );
    expect(promo).toHaveLength(2);
    for (const item of promo) expect(item.deskripsi).toContain("belum termasuk PPN 11%");
  });
});
