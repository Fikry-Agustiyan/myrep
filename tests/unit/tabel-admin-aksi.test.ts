import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const baca = (jalur: string) => readFileSync(resolve(process.cwd(), jalur), "utf8");
const css = baca("src/components/admin/manajemen-tabel.module.css");
const berkasBeraksi = [
  "manajemen-addon",
  "manajemen-banner",
  "manajemen-channel",
  "manajemen-faq",
  "manajemen-paket",
  "manajemen-promo",
  "manajemen-testimoni",
];

describe("kolom aksi tabel admin", () => {
  it("sticky hanya menempel pada kolom Aksi eksplisit, bukan sel terakhir generik", () => {
    expect(css).not.toMatch(/\.tabel-admin (?:th|td):last-child/);
    expect(css).toContain(".tabel-admin th.kolom-aksi");
    expect(css).toContain(".tabel-admin td.kolom-aksi");
    expect(css).toContain("container-type: inline-size");
  });

  it("setiap header dan sel Aksi memakai kelas kolom-aksi", () => {
    let totalHeader = 0;
    let totalSel = 0;
    for (const nama of berkasBeraksi) {
      const isi = baca(`src/components/admin/${nama}.tsx`);
      const header = isi.match(/<th scope="col" className=\{styles\["kolom-aksi"\]\}>\s*Aksi\s*<\/th>/g);
      const sel = isi.match(/<td className=\{styles\["kolom-aksi"\]\}>/g);
      expect(header, nama).not.toBeNull();
      expect(sel, nama).not.toBeNull();
      expect(sel?.length, nama).toBe(header?.length);
      totalHeader += header?.length ?? 0;
      totalSel += sel?.length ?? 0;
    }
    expect(totalHeader).toBe(9);
    expect(totalSel).toBe(9);
  });

  it("tabel pengguna tanpa kolom Aksi tidak ikut sticky", () => {
    const pengguna = baca("src/components/admin/manajemen-pengguna.tsx");
    expect(pengguna).not.toContain("kolom-aksi");
    expect(pengguna).toContain("Reset Sandi");
  });

  it("wadah sempit mematikan sticky sel Aksi dan memadatkan kolom", () => {
    const wadahSempit = css.slice(css.indexOf("@container (max-width: 779px)"));
    expect(wadahSempit).toContain(".tabel-admin td.kolom-aksi");
    expect(wadahSempit).toContain("position: static");
    expect(css).toContain("@container (max-width: 930px)");
    expect(css).toContain("@container (max-width: 1199px)");
  });
});
