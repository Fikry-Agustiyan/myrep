import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DAFTAR_PENGHARGAAN,
  GAMBAR_CHANNEL_RESMI,
  GAMBAR_OTT_RESMI,
  gambarChannelResmi,
  gambarOttResmi,
  gambarPromoResmi,
  pilihGambarUrl,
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

describe("pemetaan gambar dari nama", () => {
  it("harus memakai aset resmi ketika URL database kosong atau placeholder", () => {
    expect(pilihGambarUrl("", gambarOttResmi("visionplus", "Vision+"))).toContain(
      "myrepublic.co.id/_next/static/media/visionplus"
    );
    expect(pilihGambarUrl("  ", gambarOttResmi("we-tv", "We TV"))).toContain(
      "myrepublic.co.id/_next/static/media/wetv"
    );
    expect(pilihGambarUrl("/images/ott/vidio.webp", null)).toContain(
      "myrepublic.co.id/_next/static/media/vidio"
    );
    expect(pilihGambarUrl("", gambarPromoResmi("gaspol-11-11", "GASPOL 11.11"))).toContain(
      "sapi.myrepublic.net.id/uploads/"
    );
    expect(
      pilihGambarUrl(
        "https://www.myrepublic.co.id/images/image-x.png",
        gambarChannelResmi(828, "Bloomberg TV")
      )
    ).toContain("sapi.myrepublic.net.id/uploads/");
    expect(gambarChannelResmi(832, "THE EXPLORERS")).toBe(
      "/images/channel/the-explorers-english.webp"
    );
    expect(
      pilihGambarUrl("", gambarPromoResmi("promo-android-box", "Android Box 85 Ribu"))
    ).toContain("Promo_Home_of_Speed");
    expect(pilihGambarUrl("", gambarPromoResmi("promo-baru", "Gratis Vidio Lite"))).toContain(
      "myrepublic.co.id/_next/static/media/vidio"
    );
  });
});

describe("nama produksi preview", () => {
  it("harus memetakan OTT dan channel produksi ke logo", () => {
    for (const nama of [
      "Vidio",
      "WeTV",
      "Genflix",
      "Vision+",
      "iQIYI",
      "Catchplay+",
      "Netflix",
      "Prime Video",
      "Disney+ Hotstar",
      "Viu",
    ]) {
      expect(gambarOttResmi("", nama), nama).not.toBeNull();
    }
    for (const nama of [
      "Champions TV 1",
      "Champions TV 6",
      "BeIN Sports 1",
      "BeIN Sports 3",
      "HBO",
      "HBO Family",
      "HBO Hits",
      "HBO Signature",
      "tvN",
      "tvN Movies",
      "Cinemax",
      "AXN",
      "Animax",
    ]) {
      expect(gambarChannelResmi(0, nama), nama).not.toBeNull();
    }
    expect(gambarPromoResmi("", "Gratis Vidio Lite untuk Pelanggan Setia")).toBe(
      "/images/ott/vidio.webp"
    );
  });
});
