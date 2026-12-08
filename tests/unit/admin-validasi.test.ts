import { afterEach, describe, expect, it } from "vitest";
import {
  FOLDER_MEDIA_RESMI,
  UKURAN_FILE_MAKS_BYTE,
  deteksiTipeGambarMagicBytes,
  petakanEkstensiKeMime,
} from "@/lib/validasi/magic-bytes";
import {
  PETA_REVALIDASI_TAG,
  ambilTargetRevalidasi,
  type TagRevalidasi,
} from "@/lib/validasi/revalidasi-peta";
import {
  isUrlStorageMediaProyek,
  validasiNextAdmin,
} from "@/lib/validasi/url-dan-formulir";

describe("deteksiTipeGambarMagicBytes dan validasi media", () => {
  it("harus mendeteksi JPEG ketika magic bytes diawali FF D8 FF", () => {
    const bytesJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    expect(deteksiTipeGambarMagicBytes(bytesJpeg)).toBe("image/jpeg");
  });

  it("harus mendeteksi PNG ketika magic bytes sesuai header PNG", () => {
    const bytesPng = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00,
    ]);
    expect(deteksiTipeGambarMagicBytes(bytesPng)).toBe("image/png");
  });

  it("harus mendeteksi WebP ketika magic bytes diawali RIFF dan WEBP", () => {
    const bytesWebp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    expect(deteksiTipeGambarMagicBytes(bytesWebp)).toBe("image/webp");
  });

  it("harus mengembalikan null ketika buffer berupa SVG atau teks biasa", () => {
    const encoder = new TextEncoder();
    const bytesSvg = encoder.encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');
    const bytesTeks = encoder.encode("Bukan file gambar valid");
    expect(deteksiTipeGambarMagicBytes(bytesSvg)).toBeNull();
    expect(deteksiTipeGambarMagicBytes(bytesTeks)).toBeNull();
  });

  it("harus mengembalikan null ketika buffer kosong, terlalu pendek, atau header RIFF bukan WebP", () => {
    const bytesKosong = new Uint8Array([]);
    const bytesPendek = new Uint8Array([0xff, 0xd8]);
    const bytesWave = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x41, 0x56, 0x45,
    ]);
    expect(deteksiTipeGambarMagicBytes(bytesKosong)).toBeNull();
    expect(deteksiTipeGambarMagicBytes(bytesPendek)).toBeNull();
    expect(deteksiTipeGambarMagicBytes(bytesWave)).toBeNull();
  });

  it("harus memetakan ekstensi resmi dan mengembalikan null ketika ekstensi tidak didukung", () => {
    expect(petakanEkstensiKeMime("jpg")).toBe("image/jpeg");
    expect(petakanEkstensiKeMime(".JPEG")).toBe("image/jpeg");
    expect(petakanEkstensiKeMime("png")).toBe("image/png");
    expect(petakanEkstensiKeMime("webp")).toBe("image/webp");
    expect(petakanEkstensiKeMime("svg")).toBeNull();
    expect(petakanEkstensiKeMime("gif")).toBeNull();
    expect(UKURAN_FILE_MAKS_BYTE).toBe(5 * 1024 * 1024);
    expect(FOLDER_MEDIA_RESMI).toEqual([
      "promo",
      "artikel",
      "channel",
      "testimoni",
    ]);
  });
});

describe("ambilTargetRevalidasi dan peta revalidasi tag", () => {
  it("harus menyediakan target revalidasi lengkap ketika memeriksa seluruh tag entitas", () => {
    const semuaTag: TagRevalidasi[] = [
      "paket",
      "promo",
      "channel",
      "area",
      "faq",
      "cabang",
      "artikel",
      "testimoni",
      "addon",
      "kontak-sales",
    ];
    expect(Object.keys(PETA_REVALIDASI_TAG).sort()).toEqual([...semuaTag].sort());
  });

  it("harus mengembalikan path publik paket dan sitemap ketika tag adalah paket", () => {
    expect(ambilTargetRevalidasi("paket")).toEqual([
      { path: "/paket" },
      { path: "/paket/[slug]", type: "page" },
      { path: "/" },
      { path: "/sitemap.xml" },
    ]);
  });

  it("harus mengembalikan path publik promo dan sitemap ketika tag adalah promo", () => {
    expect(ambilTargetRevalidasi("promo")).toEqual([
      { path: "/promo" },
      { path: "/promo/[slug]", type: "page" },
      { path: "/" },
      { path: "/sitemap.xml" },
    ]);
  });

  it("harus mengembalikan path publik yang sesuai ketika tag adalah channel, area, faq, cabang, artikel, testimoni, atau addon", () => {
    expect(ambilTargetRevalidasi("channel")).toEqual([{ path: "/channel-ott" }]);
    expect(ambilTargetRevalidasi("area")).toEqual([
      { path: "/cek-lokasi" },
      { path: "/" },
    ]);
    expect(ambilTargetRevalidasi("faq")).toEqual([{ path: "/faq" }, { path: "/" }]);
    expect(ambilTargetRevalidasi("cabang")).toEqual([{ path: "/cabang" }]);
    expect(ambilTargetRevalidasi("artikel")).toEqual([{ path: "/berita" }]);
    expect(ambilTargetRevalidasi("testimoni")).toEqual([{ path: "/mygamer" }]);
    expect(ambilTargetRevalidasi("addon")).toEqual([
      { path: "/addon" },
      { path: "/paket" },
    ]);
  });

  it("harus mengembalikan layout root ketika tag adalah kontak-sales", () => {
    expect(ambilTargetRevalidasi("kontak-sales")).toEqual([
      { path: "/", type: "layout" },
    ]);
  });
});

describe("isUrlStorageMediaProyek", () => {
  const supabaseUrlAsli = process.env.NEXT_PUBLIC_SUPABASE_URL;

  afterEach(() => {
    if (supabaseUrlAsli === undefined) {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    } else {
      process.env.NEXT_PUBLIC_SUPABASE_URL = supabaseUrlAsli;
    }
  });

  it("harus mengembalikan true ketika URL mengarah ke bucket media proyek Supabase dengan HTTPS", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://proyek-resmi.supabase.co";
    expect(
      isUrlStorageMediaProyek(
        "https://proyek-resmi.supabase.co/storage/v1/object/public/media/promo/banner.webp"
      )
    ).toBe(true);
  });

  it("harus mengembalikan false ketika hostname berbeda, protokol bukan HTTPS, atau env kosong", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://proyek-resmi.supabase.co";
    expect(
      isUrlStorageMediaProyek(
        "https://proyek-lain.supabase.co/storage/v1/object/public/media/promo/banner.webp"
      )
    ).toBe(false);
    expect(
      isUrlStorageMediaProyek(
        "http://proyek-resmi.supabase.co/storage/v1/object/public/media/promo/banner.webp"
      )
    ).toBe(false);
    expect(
      isUrlStorageMediaProyek(
        "https://proyek-resmi.supabase.co/storage/v1/object/public/lain/banner.webp"
      )
    ).toBe(false);
    expect(isUrlStorageMediaProyek("bukan-url")).toBe(false);

    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    expect(
      isUrlStorageMediaProyek(
        "https://proyek-resmi.supabase.co/storage/v1/object/public/media/promo/banner.webp"
      )
    ).toBe(false);
  });
});

describe("validasiNextAdmin", () => {
  it("harus mempertahankan path admin ketika parameter next sesuai REGEX_NEXT_ADMIN", () => {
    expect(validasiNextAdmin("/admin")).toBe("/admin");
    expect(validasiNextAdmin("/admin/paket")).toBe("/admin/paket");
    expect(validasiNextAdmin("/admin/kontak-sales")).toBe("/admin/kontak-sales");
  });

  it("harus mengembalikan /admin ketika parameter next mengarah ke origin eksternal atau kosong", () => {
    expect(validasiNextAdmin("//evil.com")).toBe("/admin");
    expect(validasiNextAdmin("https://evil.com/admin")).toBe("/admin");
    expect(validasiNextAdmin("/admin?redirect=//evil.com")).toBe("/admin");
    expect(validasiNextAdmin("")).toBe("/admin");
    expect(validasiNextAdmin(null)).toBe("/admin");
  });
});
