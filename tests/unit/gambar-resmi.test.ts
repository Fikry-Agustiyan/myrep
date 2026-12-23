import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DAFTAR_PENGHARGAAN,
  GAMBAR_CHANNEL_RESMI,
  GAMBAR_OTT_RESMI,
} from "@/lib/katalog/gambar-resmi";

describe("gambar resmi lokal", () => {
  it("harus memetakan channel dan OTT ke berkas yang ada", () => {
    const semua = [
      ...Object.values(GAMBAR_CHANNEL_RESMI),
      ...Object.values(GAMBAR_OTT_RESMI),
      ...DAFTAR_PENGHARGAAN.map((item) => item.gambar),
    ];
    expect(Object.keys(GAMBAR_CHANNEL_RESMI)).toHaveLength(123);
    for (const gambar of semua) {
      expect(existsSync(join(process.cwd(), "public", gambar))).toBe(true);
    }
  });
});
