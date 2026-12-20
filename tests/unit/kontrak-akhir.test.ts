import { afterEach, describe, expect, it, vi } from "vitest";
import * as rbac from "@/lib/admin/rbac";
import { buatSignedUploadMedia, verifikasiUploadMedia } from "@/lib/admin/aksi-media";
import { ambilRincianHargaTampil } from "@/lib/katalog/cakupan-lokasi";
import { getDb } from "@/lib/drizzle";
import { buatKlienSupabaseServer } from "@/lib/supabase/klien-server";
import { buatKlienSupabaseService } from "@/lib/supabase/klien-service";
import { KODE_ERROR } from "@/lib/validasi/kode-error";
import { isUrlGambarLangsungValid } from "@/lib/validasi/url-dan-formulir";

vi.mock("next/cache", () => ({ io: vi.fn() }));
vi.mock("@/lib/drizzle", () => ({ getDb: vi.fn() }));
vi.mock("@/lib/supabase/klien-server", () => ({ buatKlienSupabaseServer: vi.fn() }));
vi.mock("@/lib/supabase/klien-service", () => ({ buatKlienSupabaseService: vi.fn() }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

function siapkanSesiAdmin(
  pengguna: { id: string; email: string } | null,
  barisAdmin: { id: string; email: string; peran: rbac.PeranAdmin } | null
) {
  vi.mocked(buatKlienSupabaseServer).mockResolvedValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: pengguna },
        error: pengguna ? null : new Error("sesi kosong"),
      }),
    },
  } as unknown as Awaited<ReturnType<typeof buatKlienSupabaseServer>>);

  const limit = vi.fn().mockResolvedValue(barisAdmin ? [barisAdmin] : []);
  const where = vi.fn().mockReturnValue({ limit });
  const from = vi.fn().mockReturnValue({ where });
  const select = vi.fn().mockReturnValue({ from });
  vi.mocked(getDb).mockReturnValue({ select } as unknown as ReturnType<typeof getDb>);
}

describe("Verifikasi akses admin berbasis sesi dan peran", () => {
  it("harus menerima pengguna ketika perannya termasuk peran yang diizinkan", async () => {
    siapkanSesiAdmin(
      { id: "admin-1", email: "admin@myrepublic.test" },
      { id: "admin-1", email: "admin@myrepublic.test", peran: "editor" }
    );

    await expect(rbac.verifikasiAksesAdmin(["admin", "editor"])).resolves.toEqual({
      sukses: true,
      sesi: { id: "admin-1", email: "admin@myrepublic.test", peran: "editor" },
    });
  });

  it("harus menolak pengguna ketika perannya tidak termasuk peran yang diizinkan", async () => {
    siapkanSesiAdmin(
      { id: "viewer-1", email: "viewer@myrepublic.test" },
      { id: "viewer-1", email: "viewer@myrepublic.test", peran: "viewer" }
    );

    const hasil = await rbac.verifikasiAksesAdmin(["admin"]);

    expect(hasil.sukses).toBe(false);
    if (!hasil.sukses) {
      expect(hasil.error.kode).toBe(KODE_ERROR.AKSES_DITOLAK);
    }
  });

  it("harus menolak akses ketika sesi pengguna kosong", async () => {
    siapkanSesiAdmin(null, null);

    const hasil = await rbac.verifikasiAksesAdmin(["admin"]);

    expect(hasil.sukses).toBe(false);
    if (!hasil.sukses) {
      expect(hasil.error.kode).toBe(KODE_ERROR.BELUM_TERAUTENTIKASI);
    }
  });

  it("harus menolak pengguna Auth ketika tidak terdaftar pada admin_user", async () => {
    siapkanSesiAdmin({ id: "pengguna-1", email: "pengguna@myrepublic.test" }, null);

    const hasil = await rbac.verifikasiAksesAdmin(["admin", "editor", "viewer"]);

    expect(hasil.sukses).toBe(false);
    if (!hasil.sukses) {
      expect(hasil.error.kode).toBe(KODE_ERROR.AKSES_DITOLAK);
    }
  });
});

describe("Validasi Zod dan paritas magic bytes upload media admin (F21-C1)", () => {
  it("harus menolak masukan null, ekstensi bertitik ganda, dan ekstensi melebihi batas ketika membuat signed upload URL (F21-C1)", async () => {
    vi.spyOn(rbac, "verifikasiAksesAdmin").mockResolvedValue({
      sukses: true,
      sesi: { id: "admin-1", email: "admin@myrepublic.test", peran: "admin" },
    });

    const hasilNull = await buatSignedUploadMedia(null as never);
    expect(hasilNull.sukses).toBe(false);
    if (!hasilNull.sukses) {
      expect(hasilNull.error.kode).toBe(KODE_ERROR.DATA_TIDAK_VALID);
    }

    const hasilTitikGanda = await buatSignedUploadMedia({
      folder: "promo",
      ekstensi: "..jpg",
      ukuranByte: 1024,
    });
    expect(hasilTitikGanda.sukses).toBe(false);
    if (!hasilTitikGanda.sukses) {
      expect(hasilTitikGanda.error.kode).toBe(KODE_ERROR.TIPE_FILE_TIDAK_DIDUKUNG);
    }

    const hasilTerlaluPanjang = await buatSignedUploadMedia({
      folder: "promo",
      ekstensi: "j".repeat(20),
      ukuranByte: 1024,
    });
    expect(hasilTerlaluPanjang.sukses).toBe(false);
    if (!hasilTerlaluPanjang.sukses) {
      expect(hasilTerlaluPanjang.error.kode).toBe(KODE_ERROR.DATA_TIDAK_VALID);
    }
  });

  it("harus menghapus objek bucket dan menolak file ketika ekstensi jpg berisi magic bytes PNG (F21-C1)", async () => {
    vi.spyOn(rbac, "verifikasiAksesAdmin").mockResolvedValue({
      sukses: true,
      sesi: { id: "editor-1", email: "editor@myrepublic.test", peran: "editor" },
    });

    const bytesPng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
    const listMock = vi.fn().mockResolvedValue({
      data: [{ name: "uji-palsu.jpg", metadata: { size: bytesPng.byteLength } }],
      error: null,
    });
    const downloadMock = vi.fn().mockResolvedValue({
      data: { size: bytesPng.byteLength, arrayBuffer: async () => bytesPng.buffer },
      error: null,
    });
    const removeMock = vi.fn().mockResolvedValue({ data: [], error: null });
    const getPublicUrlMock = vi.fn().mockReturnValue({
      data: { publicUrl: "https://cdn.contoh.id/media/promo/uji-palsu.jpg" },
    });
    const fromMock = vi.fn().mockReturnValue({
      list: listMock,
      download: downloadMock,
      remove: removeMock,
      getPublicUrl: getPublicUrlMock,
    });

    vi.mocked(buatKlienSupabaseService).mockReturnValue({
      storage: { from: fromMock },
    } as unknown as ReturnType<typeof buatKlienSupabaseService>);

    const hasil = await verifikasiUploadMedia("promo/uji-palsu.jpg");

    expect(hasil.sukses).toBe(false);
    if (!hasil.sukses) {
      expect(hasil.error.kode).toBe(KODE_ERROR.TIPE_FILE_TIDAK_DIDUKUNG);
    }
    expect(fromMock).toHaveBeenCalledWith("media");
    expect(removeMock).toHaveBeenCalledWith(["promo/uji-palsu.jpg"]);
    expect(getPublicUrlMock).not.toHaveBeenCalled();
  });
});

describe("Validasi kredensial, domain lokal/internal, dan trailing dot URL gambar (F21-C1)", () => {
  it("harus menolak URL berkredensial, domain .local/.internal, dan FQDN trailing dot ketika memvalidasi gambar eksternal (F21-C1)", () => {
    const daftarUrlDitolak = [
      "https://user:pass@cdn.contoh.id/a.webp",
      "https://user@cdn.contoh.id/a.webp",
      "https://srv.local/a.webp",
      "https://api.internal/a.webp",
      "https://srv.local./a.webp",
      "https://api.internal./a.webp",
      "https://localhost./a.webp",
      "https://127.0.0.1./a.webp",
    ];

    for (const url of daftarUrlDitolak) {
      expect(isUrlGambarLangsungValid(url)).toBe(false);
    }

    expect(isUrlGambarLangsungValid("https://cdn.contoh.id/banner.webp")).toBe(true);
  });
});

describe("Jaminan label estimasi harga paket Business (F8-C1, F34-C1)", () => {
  it("harus selalu menampilkan label estimasi Business meskipun sumberSekunder bernilai false ketika menghitung harga tampil (F8-C1, F34-C1)", () => {
    const paketBusiness = {
      kategori: "business" as const,
      hargaBulananIdr: 300000,
      hargaTermasukPpn: false,
      hargaCoretIdr: null,
      sumberSekunder: false,
    };

    const rincianSebelum = ambilRincianHargaTampil(paketBusiness, "sebelum");
    const rincianTermasuk = ambilRincianHargaTampil(paketBusiness, "termasuk");

    expect(rincianSebelum.hargaTampil).toBe(300000);
    expect(rincianSebelum.labelPpn).toContain("Estimasi harga termasuk PPN");
    expect(rincianTermasuk.hargaTampil).toBe(300000);
    expect(rincianTermasuk.labelPpn).toContain("Estimasi harga termasuk PPN");
  });
});
