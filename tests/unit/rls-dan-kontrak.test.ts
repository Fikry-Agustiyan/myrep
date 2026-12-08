import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { is, type SQL } from "drizzle-orm";
import { PgTable, getTableConfig, type PgPolicy } from "drizzle-orm/pg-core";
import { anonRole } from "drizzle-orm/supabase";
import { beforeEach, describe, expect, test, vi } from "vitest";
import * as skema from "@/db/schema";
import { KODE_ERROR, PESAN_ERROR, buatResponsError } from "@/lib/validasi/kode-error";
import nextConfig from "../../next.config";

const {
  mockVerifikasiAksesAdmin,
  mockGetDb,
  mockJalankanTransaksiDb,
  mockRevalidasiEntitas,
  mockBuatKlienSupabaseService,
} = vi.hoisted(() => ({
  mockVerifikasiAksesAdmin: vi.fn(),
  mockGetDb: vi.fn(),
  mockJalankanTransaksiDb: vi.fn(),
  mockRevalidasiEntitas: vi.fn(),
  mockBuatKlienSupabaseService: vi.fn(),
}));

vi.mock("@/lib/admin/rbac", () => ({
  verifikasiAksesAdmin: mockVerifikasiAksesAdmin,
}));

vi.mock("@/lib/drizzle", () => ({
  getDb: mockGetDb,
  jalankanTransaksiDb: mockJalankanTransaksiDb,
}));

vi.mock("@/lib/admin/revalidasi", () => ({
  revalidasiEntitas: mockRevalidasiEntitas,
}));

vi.mock("@/lib/supabase/klien-service", () => ({
  buatKlienSupabaseService: mockBuatKlienSupabaseService,
}));

import { simpanKontakSalesAdmin } from "@/lib/admin/aksi-kontak-sales";
import { simpanPaketAdmin } from "@/lib/admin/aksi-paket";
import { ubahPeranPenggunaAdmin } from "@/lib/admin/aksi-pengguna";

function ambilSemuaTabelSkema(): PgTable[] {
  const daftarNilai: readonly unknown[] = Object.values(skema);
  return daftarNilai.filter((nilai): nilai is PgTable => is(nilai, PgTable));
}

function ambilTeksSql(ekspresi: SQL | undefined): string {
  if (!ekspresi) {
    return "";
  }
  return ekspresi.queryChunks
    .map((chunk) => {
      if (
        typeof chunk === "object" &&
        chunk !== null &&
        "value" in chunk &&
        Array.isArray((chunk as { value: unknown }).value)
      ) {
        return (chunk as { value: string[] }).value.join("");
      }
      return "";
    })
    .join("")
    .trim();
}

function isUntukAnon(policy: PgPolicy): boolean {
  if (policy.to === anonRole) {
    return true;
  }
  if (Array.isArray(policy.to)) {
    return policy.to.includes(anonRole);
  }
  return false;
}

describe("Kontrak seed, skema Drizzle, RLS, header keamanan, dan RBAC Server Action", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("harus memuat jumlah data tepat pada ke-15 koleksi ketika membaca data/seed-data.json (F30-C1)", () => {
    const jalurSeed = resolve(process.cwd(), "data/seed-data.json");
    const isiMentah = JSON.parse(readFileSync(jalurSeed, "utf8")) as {
      paket: unknown[];
      promo: unknown[];
      addon_perangkat: unknown[];
      addon_ott: unknown[];
      channel_ott: unknown[];
      channel_tv: unknown[];
      artikel_dan_berita: unknown[];
      faq: unknown[];
      cabang: unknown[];
      testimoni: unknown[];
      area_jangkauan: {
        provinsi: unknown[];
        kota_utama: unknown[];
        statistik: Record<string, unknown>;
      };
      area_kecamatan: unknown[];
      kontak_sales: Record<string, unknown>;
    };

    const ringkasanJumlah = {
      paket: isiMentah.paket.length,
      promo: isiMentah.promo.length,
      addon_perangkat: isiMentah.addon_perangkat.length,
      addon_ott: isiMentah.addon_ott.length,
      channel_ott: isiMentah.channel_ott.length,
      channel_tv: isiMentah.channel_tv.length,
      artikel: isiMentah.artikel_dan_berita.length,
      faq: isiMentah.faq.length,
      cabang: isiMentah.cabang.length,
      testimoni: isiMentah.testimoni.length,
      provinsi: isiMentah.area_jangkauan.provinsi.length,
      kota_utama: isiMentah.area_jangkauan.kota_utama.length,
      area_kecamatan: isiMentah.area_kecamatan.length,
      statistik_area: isiMentah.area_jangkauan.statistik ? 1 : 0,
      kontak_sales: isiMentah.kontak_sales ? 1 : 0,
    };

    expect(Object.keys(ringkasanJumlah)).toHaveLength(15);
    expect(ringkasanJumlah).toEqual({
      paket: 44,
      promo: 5,
      addon_perangkat: 5,
      addon_ott: 10,
      channel_ott: 10,
      channel_tv: 145,
      artikel: 5,
      faq: 6,
      cabang: 1,
      testimoni: 5,
      provinsi: 34,
      kota_utama: 28,
      area_kecamatan: 15,
      statistik_area: 1,
      kontak_sales: 1,
    });
  });

  test("harus mendefinisikan tepat 16 tabel dan 8 index non-unique eksplisit ketika memeriksa skema Drizzle (F37-C2)", () => {
    const daftarTabel = ambilSemuaTabelSkema();
    const namaTabel = daftarTabel.map((tabel) => getTableConfig(tabel).name).sort();
    const daftarIndexNonUnique = daftarTabel
      .flatMap((tabel) =>
        getTableConfig(tabel)
          .indexes.filter((idx) => !idx.config.unique)
          .map((idx) => idx.config.name)
      )
      .sort();

    expect(daftarTabel).toHaveLength(16);
    expect(namaTabel).toEqual([
      "addon_ott",
      "addon_perangkat",
      "admin_user",
      "area_kecamatan",
      "area_kota",
      "artikel",
      "cabang",
      "channel_ott",
      "channel_tv",
      "faq",
      "kontak_sales",
      "paket",
      "promo",
      "provinsi",
      "statistik_area",
      "testimoni",
    ]);

    expect(daftarIndexNonUnique).toHaveLength(8);
    expect(daftarIndexNonUnique).toEqual([
      "idx_area_kecamatan_kota_sudah_terbit",
      "idx_area_kota_provinsi_sudah_terbit",
      "idx_channel_tv_sudah_terbit_nomor",
      "idx_faq_sudah_terbit_urutan",
      "idx_paket_harga_bulanan_idr",
      "idx_paket_kategori_sudah_terbit",
      "idx_paket_kecepatan_mbps",
      "idx_promo_sudah_terbit",
    ]);
  });

  test("harus mengelompokkan kebijakan RLS anon menjadi 12 konten, 3 referensi, dan 1 privat ketika memeriksa konfigurasi pgPolicy skema Drizzle (F37-C3)", () => {
    const daftarTabel = ambilSemuaTabelSkema();
    const kontenTerbit: string[] = [];
    const referensiTerbuka: string[] = [];
    const privat: string[] = [];

    for (const tabel of daftarTabel) {
      const konfigurasi = getTableConfig(tabel);
      expect(konfigurasi.enableRLS).toBe(true);

      const kebijakanAnon = konfigurasi.policies.filter(isUntukAnon);
      for (const kebijakan of kebijakanAnon) {
        expect(kebijakan.for).toBe("select");
      }

      if (kebijakanAnon.length === 0) {
        privat.push(konfigurasi.name);
        continue;
      }

      expect(kebijakanAnon).toHaveLength(1);
      const ekspresiUsing = ambilTeksSql(kebijakanAnon[0]?.using);
      if (ekspresiUsing === "sudah_terbit = true") {
        kontenTerbit.push(konfigurasi.name);
      } else if (ekspresiUsing === "true") {
        referensiTerbuka.push(konfigurasi.name);
      } else if (ekspresiUsing === "false") {
        privat.push(konfigurasi.name);
      } else {
        throw new Error(
          `Ekspresi kebijakan RLS anon tidak dikenali pada tabel ${konfigurasi.name}: ${ekspresiUsing}`
        );
      }
    }

    expect(kontenTerbit.sort()).toEqual([
      "addon_ott",
      "addon_perangkat",
      "area_kecamatan",
      "area_kota",
      "artikel",
      "cabang",
      "channel_ott",
      "channel_tv",
      "faq",
      "paket",
      "promo",
      "testimoni",
    ]);
    expect(referensiTerbuka.sort()).toEqual(["kontak_sales", "provinsi", "statistik_area"]);
    expect(privat).toEqual(["admin_user"]);
  });

  test("harus mendefinisikan seluruh header keamanan dan X-Robots-Tag noindex ketika memeriksa konfigurasi next.config.ts (F37-C4)", async () => {
    const daftarAturanHeader = (await nextConfig.headers?.()) ?? [];

    const aturanUmum = daftarAturanHeader.find((item) => item.source === "/:path*");
    expect(aturanUmum).toBeDefined();
    const petaHeaderUmum = new Map(
      (aturanUmum?.headers ?? []).map((item) => [item.key, item.value])
    );

    expect(petaHeaderUmum.get("X-Frame-Options")).toBe("DENY");
    expect(petaHeaderUmum.get("X-Content-Type-Options")).toBe("nosniff");
    expect(petaHeaderUmum.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(petaHeaderUmum.get("Permissions-Policy")).toBe(
      "camera=(), microphone=(), geolocation=()"
    );

    const aturanAdmin = daftarAturanHeader.find((item) => item.source === "/admin/:path*");
    expect(aturanAdmin?.headers).toContainEqual({
      key: "X-Robots-Tag",
      value: "noindex, nofollow",
    });

    const aturanApi = daftarAturanHeader.find((item) => item.source === "/api/:path*");
    expect(aturanApi?.headers).toContainEqual({
      key: "X-Robots-Tag",
      value: "noindex, nofollow",
    });
  });

  test("harus mengembalikan AKSES_DITOLAK tanpa memanggil mutasi DB ketika verifikasiAksesAdmin menolak akses pada Server Action admin (F19-C4)", async () => {
    mockVerifikasiAksesAdmin.mockResolvedValue({
      sukses: false,
      error: buatResponsError(KODE_ERROR.AKSES_DITOLAK),
    });

    const hasilPaket = await simpanPaketAdmin({
      slug: "paket-uji",
      nama: "Paket Uji",
      kategori: "internet_only",
      kecepatanMbps: 200,
      kecepatanBoosterMbps: null,
      hargaBulananIdr: 200000,
      hargaCoretIdr: null,
      maksPerangkat: null,
    });

    expect(hasilPaket).toEqual({
      sukses: false,
      error: {
        kode: "AKSES_DITOLAK",
        pesan: PESAN_ERROR.AKSES_DITOLAK,
      },
    });
    expect(mockVerifikasiAksesAdmin).toHaveBeenCalledWith(["admin", "editor"]);

    const hasilKontak = await simpanKontakSalesAdmin({
      nama_kontak: "Sales & Layanan MyRepublic",
      nomor_wa: "6288981500818",
      pesan_pembuka_umum: "Halo Sales MyRepublic",
    });

    expect(hasilKontak).toEqual({
      sukses: false,
      error: {
        kode: "AKSES_DITOLAK",
        pesan: PESAN_ERROR.AKSES_DITOLAK,
      },
    });
    expect(mockVerifikasiAksesAdmin).toHaveBeenCalledWith(["admin"], {
      wajibMfaAal2: true,
    });

    const hasilUbahPeran = await ubahPeranPenggunaAdmin({
      id: "00000000-0000-4000-8000-000000000001",
      peran: "editor",
    });

    expect(hasilUbahPeran).toEqual({
      sukses: false,
      error: {
        kode: "AKSES_DITOLAK",
        pesan: PESAN_ERROR.AKSES_DITOLAK,
      },
    });
    expect(mockVerifikasiAksesAdmin).toHaveBeenLastCalledWith(["admin"], {
      wajibMfaAal2: true,
    });

    expect(mockGetDb).not.toHaveBeenCalled();
    expect(mockJalankanTransaksiDb).not.toHaveBeenCalled();
    expect(mockRevalidasiEntitas).not.toHaveBeenCalled();
    expect(mockBuatKlienSupabaseService).not.toHaveBeenCalled();
  });
});
