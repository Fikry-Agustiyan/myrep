import { afterEach, describe, expect, it, vi } from "vitest";
import * as rbac from "@/lib/admin/rbac";
import { buatSignedUploadMedia, verifikasiUploadMedia } from "@/lib/admin/aksi-media";
import { ambilRincianHargaTampil } from "@/lib/katalog/cakupan-lokasi";
import type { buatKlienSupabaseServer } from "@/lib/supabase/klien-server";
import { buatKlienSupabaseService } from "@/lib/supabase/klien-service";
import { KODE_ERROR } from "@/lib/validasi/kode-error";
import { isUrlGambarLangsungValid } from "@/lib/validasi/url-dan-formulir";

vi.mock("next/cache", () => ({ io: vi.fn() }));
vi.mock("@/lib/drizzle", () => ({ getDb: vi.fn() }));
vi.mock("@/lib/supabase/klien-server", () => ({ buatKlienSupabaseServer: vi.fn() }));
vi.mock("@/lib/supabase/klien-service", () => ({ buatKlienSupabaseService: vi.fn() }));

type KlienServer = Awaited<ReturnType<typeof buatKlienSupabaseServer>>;

type HasilMfa = {
  data: { currentLevel: "aal1" | "aal2" | null } | null;
  error: Error | null;
};

function buatMockKlienMfa(hasil: HasilMfa): KlienServer {
  return {
    auth: {
      mfa: {
        getAuthenticatorAssuranceLevel: vi.fn().mockResolvedValue(hasil),
      },
    },
  } as unknown as KlienServer;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("Helper MFA AAL2 dan proteksi non-produksi (F19-C4, F27-C1)", () => {
  it("harus mengizinkan bypass MFA uji ketika NONAKTIFKAN_MFA_E2E aktif di non-produksi (F19-C4, F27-C1)", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("NONAKTIFKAN_MFA_E2E", "true");

    expect(rbac.isMfaE2eDinonaktifkan()).toBe(true);
    await expect(rbac.cekStatusMfaAal2()).resolves.toBe(true);
  });

  it("harus tetap mewajibkan AAL2 ketika berada di production meskipun NONAKTIFKAN_MFA_E2E bernilai true (F19-C4, F27-C1)", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NONAKTIFKAN_MFA_E2E", "true");

    const mockKlienAal1 = buatMockKlienMfa({ data: { currentLevel: "aal1" }, error: null });

    expect(rbac.isMfaE2eDinonaktifkan()).toBe(false);
    await expect(rbac.cekStatusMfaAal2(mockKlienAal1)).resolves.toBe(false);
  });

  it("harus menerima sesi aal2 dan menolak gagal-aman ketika error atau level bukan aal2 (F19-C4, F27-C1)", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("NONAKTIFKAN_MFA_E2E", "false");

    const mockKlienAal2 = buatMockKlienMfa({ data: { currentLevel: "aal2" }, error: null });
    const mockKlienAal1 = buatMockKlienMfa({ data: { currentLevel: "aal1" }, error: null });
    const mockKlienError = buatMockKlienMfa({ data: null, error: new Error("auth error") });

    await expect(rbac.cekStatusMfaAal2(mockKlienAal2)).resolves.toBe(true);
    await expect(rbac.cekStatusMfaAal2(mockKlienAal1)).resolves.toBe(false);
    await expect(rbac.cekStatusMfaAal2(mockKlienError)).resolves.toBe(false);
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
    const downloadMock = vi.fn().mockResolvedValue({
      data: { arrayBuffer: async () => bytesPng.buffer },
      error: null,
    });
    const removeMock = vi.fn().mockResolvedValue({ data: [], error: null });
    const getPublicUrlMock = vi.fn().mockReturnValue({
      data: { publicUrl: "https://cdn.contoh.id/media/promo/uji-palsu.jpg" },
    });
    const fromMock = vi.fn().mockReturnValue({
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
