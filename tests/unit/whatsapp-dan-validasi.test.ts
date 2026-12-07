import { describe, expect, it } from "vitest";
import { PESAN_ERROR } from "@/lib/validasi/kode-error";
import {
  escapePolaLike,
  isUrlArtikelResmiValid,
  isUrlGambarLangsungValid,
  normalisasiSlugLokasi,
  skemaKontakSales,
  skemaPendaftaran,
  skemaPengaduan,
  skemaQueryCekLokasi,
  validasiNextAdmin,
} from "@/lib/validasi/url-dan-formulir";
import {
  BATAS_KARAKTER_PESAN_WA,
  buatTautanWa,
  formatNomorWaLokal,
  normalisasiNomorWa,
} from "@/lib/whatsapp/buat-tautan-wa";

describe("Helper WhatsApp buat-tautan-wa", () => {
  it("harus menormalisasi awalan 08 menjadi 628 ketika nomor WhatsApp valid (F27-C2)", () => {
    expect(normalisasiNomorWa("088981500818")).toBe("6288981500818");
  });

  it("harus menormalisasi awalan +62 dan tanda hubung menjadi 628 ketika nomor valid (F27-C2)", () => {
    expect(normalisasiNomorWa("+62 889-8150-0818")).toBe("6288981500818");
  });

  it("harus mengembalikan null ketika format nomor WhatsApp tidak valid (F27-C2)", () => {
    expect(normalisasiNomorWa("08123")).toBeNull();
    expect(normalisasiNomorWa("+62 8012345678")).toBeNull();
  });

  it("harus mengubah format 628 menjadi 08 ketika diformat untuk tampilan lokal (F17-C1)", () => {
    expect(formatNomorWaLokal("6288981500818")).toBe("088981500818");
  });

  it("harus menyusun tautan wa.me dengan pesan terenkode URI ketika parameter valid (F13-C2)", () => {
    const tautan = buatTautanWa("088981500818", "Halo Sales, saya mau pasang WiFi!");
    expect(tautan).toBe(
      "https://wa.me/6288981500818?text=Halo%20Sales%2C%20saya%20mau%20pasang%20WiFi!"
    );
  });

  it("harus memotong pesan maksimal 1500 karakter ketika pesan melebihi batas (F13-C2)", () => {
    const pesanPanjang = "a".repeat(BATAS_KARAKTER_PESAN_WA + 250);
    const tautan = buatTautanWa("6288981500818", pesanPanjang);
    const teksTerkode = tautan.split("?text=")[1] ?? "";
    expect(decodeURIComponent(teksTerkode)).toHaveLength(BATAS_KARAKTER_PESAN_WA);
  });
});

describe("Validasi URL dan parameter lokasi", () => {
  it("harus mempertahankan path /admin internal ketika nilai next aman", () => {
    expect(validasiNextAdmin("/admin/paket")).toBe("/admin/paket");
    expect(validasiNextAdmin("/admin")).toBe("/admin");
  });

  it("harus mengembalikan /admin ketika nilai next mencoba open redirect", () => {
    expect(validasiNextAdmin("//jahat.contoh")).toBe("/admin");
    expect(validasiNextAdmin("https://jahat.contoh/admin")).toBe("/admin");
    expect(validasiNextAdmin("/admin/../rahasia")).toBe("/admin");
  });

  it("harus menerima URL HTTPS domain publik valid ketika memvalidasi gambar langsung (F21-C2)", () => {
    expect(isUrlGambarLangsungValid("https://cdn.contoh-aman.id/promo/banner.webp")).toBe(true);
  });

  it("harus menolak URL gambar tidak aman, localhost, IP literal, dan placeholder image-x.png (F21-C2)", () => {
    expect(isUrlGambarLangsungValid("http://cdn.contoh-aman.id/a.png")).toBe(false);
    expect(isUrlGambarLangsungValid("javascript:alert(1)")).toBe(false);
    expect(isUrlGambarLangsungValid("data:image/png;base64,AAAA")).toBe(false);
    expect(isUrlGambarLangsungValid("https://localhost/a.png")).toBe(false);
    expect(isUrlGambarLangsungValid("https://sub.localhost/a.png")).toBe(false);
    expect(isUrlGambarLangsungValid("https://127.0.0.1/a.png")).toBe(false);
    expect(isUrlGambarLangsungValid("https://192.168.1.10/a.png")).toBe(false);
    expect(isUrlGambarLangsungValid("https://[::1]/a.png")).toBe(false);
    expect(isUrlGambarLangsungValid("https://contoh-aman.id/images/image-x.png")).toBe(false);
  });

  it("harus menerima hanya domain resmi myrepublic.co.id untuk URL artikel (F26-C1)", () => {
    expect(isUrlArtikelResmiValid("https://www.myrepublic.co.id/blog/uji")).toBe(true);
    expect(isUrlArtikelResmiValid("https://myrepublic.co.id/pers/uji")).toBe(true);
    expect(isUrlArtikelResmiValid("http://www.myrepublic.co.id/blog/uji")).toBe(false);
    expect(isUrlArtikelResmiValid("https://situs-lain.contoh/artikel")).toBe(false);
    expect(isUrlArtikelResmiValid("javascript:alert(1)")).toBe(false);
  });

  it("harus meng-escape wildcard LIKE dan menormalisasi slug lokasi dengan benar", () => {
    expect(escapePolaLike("100%_kota\\uji")).toBe("100\\%\\_kota\\\\uji");
    expect(normalisasiSlugLokasi("  Jakarta Selatan  ")).toBe("jakarta-selatan");
  });
});

describe("Skema Zod kontak sales dan formulir", () => {
  it("harus menormalisasi nomor_wa awalan 08 menjadi 628 pada skemaKontakSales ketika valid (F27-C2)", () => {
    const hasil = skemaKontakSales.safeParse({
      nama_kontak: "Sales Resmi",
      nomor_wa: "088981500818",
      pesan_pembuka_umum: "Halo Sales, saya ingin bertanya.",
    });
    expect(hasil.success).toBe(true);
    if (hasil.success) {
      expect(hasil.data.nomor_wa).toBe("6288981500818");
    }
  });

  it("harus menolak nomor_wa invalid pada skemaKontakSales dengan pesan NOMOR_WA_TIDAK_VALID (F27-C2)", () => {
    const hasil = skemaKontakSales.safeParse({
      nama_kontak: "Sales Resmi",
      nomor_wa: "08123",
      pesan_pembuka_umum: "Halo Sales.",
    });
    expect(hasil.success).toBe(false);
    if (!hasil.success) {
      expect(hasil.error.issues[0]?.message).toBe(PESAN_ERROR.NOMOR_WA_TIDAK_VALID);
    }
  });

  it("harus menolak skemaPendaftaran ketika email tanpa @, telepon salah, atau persetujuanPrivasi false (F13-C1, F13-C3, F18-C1)", () => {
    const hasil = skemaPendaftaran.safeParse({
      nama: "Budi Santoso",
      telepon: "021123456",
      email: "budi.contoh.id",
      alamat: "Jalan Merdeka No. 1",
      persetujuanPrivasi: false,
    });
    expect(hasil.success).toBe(false);
    if (!hasil.success) {
      const pesanDaftar = hasil.error.issues.map((item) => item.message);
      expect(pesanDaftar).toContain(PESAN_ERROR.TELEPON_TIDAK_VALID);
      expect(pesanDaftar).toContain(PESAN_ERROR.EMAIL_TIDAK_VALID);
      expect(pesanDaftar).toContain(PESAN_ERROR.PERSETUJUAN_PRIVASI_WAJIB);
    }
  });

  it("harus menerima skemaPendaftaran dan skemaPengaduan ketika seluruh field valid dan persetujuan dicentang (F13-C2, F18-C1, F33-C2)", () => {
    const hasilDaftar = skemaPendaftaran.safeParse({
      nama: "Siti Aminah",
      telepon: "081234567890",
      email: "siti@contoh.id",
      alamat: "Jalan Mawar No. 10, Jakarta Selatan",
      paketSlug: "velo-internet-only",
      addonSlugs: ["vidio-platinum"],
      persetujuanPrivasi: true,
    });
    const hasilPengaduan = skemaPengaduan.safeParse({
      nama: "Siti Aminah",
      telepon: "+6281234567890",
      idPelanggan: "MR-12345",
      kategoriKeluhan: "Gangguan Koneksi",
      detailKeluhan: "Lampu LOS merah menyala sejak pagi.",
      persetujuanPrivasi: true,
    });
    expect(hasilDaftar.success).toBe(true);
    expect(hasilPengaduan.success).toBe(true);
  });

  it("harus menolak query cek lokasi ketika kosong atau melebihi 100 karakter (F1-C3, F37-C4)", () => {
    const hasilKosong = skemaQueryCekLokasi.safeParse("   ");
    const hasilPanjang = skemaQueryCekLokasi.safeParse("x".repeat(101));
    expect(hasilKosong.success).toBe(false);
    expect(hasilPanjang.success).toBe(false);
    if (!hasilKosong.success) {
      expect(hasilKosong.error.issues[0]?.message).toBe(PESAN_ERROR.LOKASI_WAJIB_DIISI);
    }
    if (!hasilPanjang.success) {
      expect(hasilPanjang.error.issues[0]?.message).toBe(PESAN_ERROR.LOKASI_TERLALU_PANJANG);
    }
  });
});
