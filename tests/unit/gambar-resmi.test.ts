import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DAFTAR_PENGHARGAAN,
  GAMBAR_CHANNEL_RESMI,
  GAMBAR_OTT_RESMI,
  gambarChannelResmi,
  gambarOttResmi,
  gambarPromoPublik,
  gambarPromoResmi,
  isBannerBerandaDicabut,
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
    expect(gambarPromoResmi("gaspol-11-11", "GASPOL 11.11")).toBeNull();
    expect(
      pilihGambarUrl(
        "https://www.myrepublic.co.id/images/image-x.png",
        gambarChannelResmi(828, "Bloomberg TV")
      )
    ).toContain("sapi.myrepublic.net.id/uploads/");
    expect(gambarChannelResmi(832, "THE EXPLORERS")).toBe(
      "/images/channel/the-explorers-english.webp"
    );
    expect(gambarPromoResmi("promo-android-box", "Android Box 85 Ribu")).toBeNull();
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

describe("artwork promo dicabut revisi2", () => {
  it("promo400 dan android tidak menampilkan artwork mismatch, tetapi menghormati gambar CMS baru", () => {
    expect(
      gambarPromoPublik(
        "bebas-buffering-400-mbps",
        "400 Mbps",
        "https://sapi.myrepublic.net.id/uploads/artwork-baru-400.jpg"
      )
    ).toContain("artwork-baru-400.jpg");
    expect(gambarPromoPublik("bebas-buffering-400-mbps", "400 Mbps", null)).toBeNull();
    expect(
      gambarPromoPublik(
        "android-entertainment-box-85-ribu",
        "Android Box",
        "https://sapi.myrepublic.net.id/uploads/Promo_Home_of_Speed_Web_Banner_8e5dc26229.png"
      )
    ).toBeNull();
    expect(
      gambarPromoPublik(
        "promo-lain",
        "Promo Lain",
        "https://sapi.myrepublic.net.id/uploads/Web_Banner_FIN_02_e74831f2f1.jpg"
      )
    ).toBeNull();
  });
  it("banner MGM artwork lama dicabut, gambar CMS baru dihormati", () => {
    expect(
      isBannerBerandaDicabut({
        slug: "promo-mgm",
        judul: "Promo MGM",
        alt: "MGM",
        gambarUrl:
          "https://sapi.myrepublic.net.id/uploads/MGM_My_rep_HOME_PAGE_WEBSITE_1_c630fad967.jpg",
        tautanTujuan: "/promo",
      })
    ).toBe(true);
    expect(
      isBannerBerandaDicabut({
        slug: "promo-mgm",
        judul: "Promo MGM",
        alt: "MGM",
        gambarUrl: "https://cdn.example.com/mgm-baru.jpg",
        tautanTujuan: "/promo",
      })
    ).toBe(false);
    expect(
      isBannerBerandaDicabut({
        slug: "air",
        judul: "Air",
        alt: "Air",
        gambarUrl: "https://x/air.jpg",
        tautanTujuan: "/air",
      })
    ).toBe(false);
  });
});
