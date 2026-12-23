import { beforeEach, describe, expect, test, vi } from "vitest";
import { buatDbPalsu, type BarisPalsu, type DbPalsu } from "./bantu-db-palsu";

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

import {
  hapusBannerAdmin,
  pindahBannerAdmin,
  simpanBannerAdmin,
  ubahTerbitBannerAdmin,
} from "@/lib/admin/aksi-banner";
import { buatSignedUploadMedia, verifikasiUploadMedia } from "@/lib/admin/aksi-media";

const ID_SATU = "00000000-0000-4000-8000-000000000101";
const ID_DUA = "00000000-0000-4000-8000-000000000102";
const ID_TIGA = "00000000-0000-4000-8000-000000000103";

function barisBanner(id: string, slug: string, urutan: number, sudahTerbit = true): BarisPalsu {
  return {
    id,
    slug,
    judul: `Judul ${slug}`,
    alt: `Alt ${slug}`,
    gambarUrl: `https://sapi.myrepublic.net.id/uploads/${slug}.jpg`,
    tautanTujuan: "/air",
    urutan,
    sudahTerbit,
  };
}

let palsu: DbPalsu;

function siapkanDb(awal: Record<string, BarisPalsu[]> = {}): void {
  palsu = buatDbPalsu(awal);
  mockGetDb.mockReturnValue(palsu.db);
  mockJalankanTransaksiDb.mockImplementation(palsu.jalankanTransaksi);
}

function daftarBanner(): BarisPalsu[] {
  return [...(palsu.tabel.get("banner_beranda") ?? [])].sort(
    (a, b) => Number(a.urutan) - Number(b.urutan)
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  mockVerifikasiAksesAdmin.mockResolvedValue({ sukses: true });
  siapkanDb();
});

describe("Perilaku mutasi admin banner", () => {
  test("harus membuat banner baru dan menyimpannya ke tabel ketika masukan valid", async () => {
    const hasil = await simpanBannerAdmin({
      slug: "banner-baru",
      judul: "Banner Baru",
      alt: "Alt banner baru",
      gambarUrl: "https://sapi.myrepublic.net.id/uploads/banner-baru.jpg",
      tautanTujuan: "/promo/promo-ada",
      urutan: 1,
      sudahTerbit: false,
    });

    expect(hasil.sukses).toBe(true);
    if (hasil.sukses) {
      expect(hasil.data.slug).toBe("banner-baru");
      expect(hasil.data.sudahTerbit).toBe(false);
    }
    expect(daftarBanner()).toHaveLength(1);
    expect(daftarBanner()[0]).toMatchObject({ slug: "banner-baru", alt: "Alt banner baru" });
    expect(mockRevalidasiEntitas).toHaveBeenCalledWith("banner");
  });

  test("harus memperbarui banner yang ada tanpa menambah baris ketika id diberikan", async () => {
    siapkanDb({ banner_beranda: [barisBanner(ID_SATU, "banner-lama", 1)] });

    const hasil = await simpanBannerAdmin({
      id: ID_SATU,
      slug: "banner-lama",
      judul: "Judul Diperbarui",
      alt: "Alt diperbarui",
      gambarUrl: "https://sapi.myrepublic.net.id/uploads/banner-baru.jpg",
      tautanTujuan: "/mygamer",
      urutan: 3,
      sudahTerbit: true,
    });

    expect(hasil.sukses).toBe(true);
    expect(daftarBanner()).toHaveLength(1);
    expect(daftarBanner()[0]).toMatchObject({
      judul: "Judul Diperbarui",
      alt: "Alt diperbarui",
      tautanTujuan: "/mygamer",
      urutan: 3,
    });
  });

  test("harus mengembalikan DATA_TIDAK_DITEMUKAN ketika memperbarui id yang tidak ada", async () => {
    const hasil = await simpanBannerAdmin({
      id: ID_SATU,
      slug: "banner-hilang",
      judul: "Banner Hilang",
      alt: "Alt banner hilang",
      gambarUrl: "https://sapi.myrepublic.net.id/uploads/banner-hilang.jpg",
      tautanTujuan: "/air",
      urutan: 1,
      sudahTerbit: false,
    });

    expect(hasil).toMatchObject({ sukses: false, error: { kode: "DATA_TIDAK_DITEMUKAN" } });
    expect(daftarBanner()).toHaveLength(0);
    expect(mockRevalidasiEntitas).not.toHaveBeenCalled();
  });

  test("harus menolak slug ganda dengan DATA_SUDAH_ADA ketika membuat banner", async () => {
    siapkanDb({ banner_beranda: [barisBanner(ID_SATU, "banner-sama", 1)] });

    const hasil = await simpanBannerAdmin({
      slug: "banner-sama",
      judul: "Banner Sama",
      alt: "Alt banner sama",
      gambarUrl: "https://sapi.myrepublic.net.id/uploads/banner-sama.jpg",
      tautanTujuan: "/air",
      urutan: 2,
      sudahTerbit: false,
    });

    expect(hasil).toMatchObject({ sukses: false, error: { kode: "DATA_SUDAH_ADA" } });
    expect(daftarBanner()).toHaveLength(1);
  });

  test("harus menolak slug ganda ketika memperbarui banner lain", async () => {
    siapkanDb({
      banner_beranda: [
        barisBanner(ID_SATU, "banner-satu", 1),
        barisBanner(ID_DUA, "banner-dua", 2),
      ],
    });

    const hasil = await simpanBannerAdmin({
      id: ID_DUA,
      slug: "banner-satu",
      judul: "Judul banner-dua",
      alt: "Alt banner-dua",
      gambarUrl: "https://sapi.myrepublic.net.id/uploads/banner-dua.jpg",
      tautanTujuan: "/air",
      urutan: 2,
      sudahTerbit: true,
    });

    expect(hasil).toMatchObject({ sukses: false, error: { kode: "DATA_SUDAH_ADA" } });
    expect(daftarBanner().map((baris) => baris.slug)).toEqual(["banner-satu", "banner-dua"]);
  });

  test("harus menerbitkan banner draf ketika target dinamis tersedia dan terbit", async () => {
    const draf = barisBanner(ID_SATU, "banner-draf", 1, false);
    draf.tautanTujuan = "/paket/velo-internet-only";
    siapkanDb({
      banner_beranda: [draf],
      paket: [{ id: ID_DUA, slug: "velo-internet-only", sudahTerbit: true }],
    });

    const hasil = await ubahTerbitBannerAdmin(ID_SATU, true);

    expect(hasil.sukses).toBe(true);
    if (hasil.sukses) {
      expect(hasil.data.sudahTerbit).toBe(true);
    }
    expect(daftarBanner()[0].sudahTerbit).toBe(true);
    expect(mockRevalidasiEntitas).toHaveBeenCalledWith("banner");
  });

  test("harus menukar urutan dan menormalkan nomor ketika banner dipindah turun", async () => {
    siapkanDb({
      banner_beranda: [
        barisBanner(ID_SATU, "banner-satu", 10),
        barisBanner(ID_DUA, "banner-dua", 20),
        barisBanner(ID_TIGA, "banner-tiga", 30),
      ],
    });

    const hasil = await pindahBannerAdmin(ID_SATU, "turun");

    expect(hasil.sukses).toBe(true);
    if (hasil.sukses) {
      expect(hasil.data.map((baris) => [baris.slug, baris.urutan])).toEqual([
        ["banner-dua", 1],
        ["banner-satu", 2],
        ["banner-tiga", 3],
      ]);
    }
    expect(daftarBanner().map((baris) => [baris.slug, baris.urutan])).toEqual([
      ["banner-dua", 1],
      ["banner-satu", 2],
      ["banner-tiga", 3],
    ]);
    expect(palsu.kunciTerakhir).toBe("update");
    expect(mockRevalidasiEntitas).toHaveBeenCalledWith("banner");
  });

  test("harus menukar urutan ketika banner dipindah naik dan tidak berubah di tepi atas", async () => {
    siapkanDb({
      banner_beranda: [
        barisBanner(ID_SATU, "banner-satu", 1),
        barisBanner(ID_DUA, "banner-dua", 2),
      ],
    });

    const hasilNaik = await pindahBannerAdmin(ID_DUA, "naik");
    expect(hasilNaik.sukses).toBe(true);
    expect(daftarBanner().map((baris) => baris.slug)).toEqual(["banner-dua", "banner-satu"]);

    const hasilTepi = await pindahBannerAdmin(ID_DUA, "naik");
    expect(hasilTepi.sukses).toBe(true);
    expect(daftarBanner().map((baris) => baris.slug)).toEqual(["banner-dua", "banner-satu"]);
  });

  test("harus mengembalikan DATA_TIDAK_DITEMUKAN ketika memindah banner yang tidak ada", async () => {
    siapkanDb({ banner_beranda: [barisBanner(ID_SATU, "banner-satu", 1)] });

    const hasil = await pindahBannerAdmin(ID_DUA, "turun");

    expect(hasil).toMatchObject({ sukses: false, error: { kode: "DATA_TIDAK_DITEMUKAN" } });
    expect(mockRevalidasiEntitas).not.toHaveBeenCalled();
  });

  test("harus menghapus banner dari tabel ketika id ditemukan", async () => {
    siapkanDb({
      banner_beranda: [
        barisBanner(ID_SATU, "banner-satu", 1),
        barisBanner(ID_DUA, "banner-dua", 2),
      ],
    });

    const hasil = await hapusBannerAdmin(ID_SATU);

    expect(hasil).toEqual({
      sukses: true,
      data: { id: ID_SATU, judul: "Judul banner-satu" },
    });
    expect(daftarBanner().map((baris) => baris.slug)).toEqual(["banner-dua"]);
    expect(mockRevalidasiEntitas).toHaveBeenCalledWith("banner");
  });

  test("harus mengembalikan DATA_TIDAK_DITEMUKAN ketika menghapus id yang tidak ada", async () => {
    const hasil = await hapusBannerAdmin(ID_SATU);

    expect(hasil).toMatchObject({ sukses: false, error: { kode: "DATA_TIDAK_DITEMUKAN" } });
    expect(mockRevalidasiEntitas).not.toHaveBeenCalled();
  });
});

describe("Perilaku upload media folder banner", () => {
  test("harus membuat signed upload di bucket media folder banner ketika masukan valid", async () => {
    const createSignedUploadUrl = vi.fn(async (pathFile: string) => ({
      data: {
        path: pathFile,
        token: "token-uji",
        signedUrl: `https://storage.example/${pathFile}`,
      },
      error: null,
    }));
    const from = vi.fn(() => ({ createSignedUploadUrl }));
    mockBuatKlienSupabaseService.mockReturnValue({ storage: { from } });

    const hasil = await buatSignedUploadMedia({
      folder: "banner",
      ekstensi: "png",
      ukuranByte: 1024,
    });

    expect(hasil.sukses).toBe(true);
    expect(from).toHaveBeenCalledWith("media");
    expect(createSignedUploadUrl).toHaveBeenCalledTimes(1);
    const pathDiminta = createSignedUploadUrl.mock.calls[0][0];
    expect(pathDiminta).toMatch(/^banner\/\d+-[0-9a-f-]+\.png$/);
    if (hasil.sukses) {
      expect(hasil.data.pathFile).toBe(pathDiminta);
    }
  });

  test("harus menolak folder di luar daftar resmi dan file terlalu besar sebelum memanggil storage", async () => {
    const hasilFolder = await buatSignedUploadMedia({
      folder: "rahasia" as never,
      ekstensi: "png",
      ukuranByte: 1024,
    });
    expect(hasilFolder).toMatchObject({ sukses: false, error: { kode: "DATA_TIDAK_VALID" } });

    const hasilBesar = await buatSignedUploadMedia({
      folder: "banner",
      ekstensi: "png",
      ukuranByte: 6 * 1024 * 1024,
    });
    expect(hasilBesar).toMatchObject({
      sukses: false,
      error: { kode: "UKURAN_FILE_TERLALU_BESAR" },
    });
    expect(mockBuatKlienSupabaseService).not.toHaveBeenCalled();
  });

  test("harus memverifikasi byte PNG banner dan mengembalikan URL publik ketika cocok", async () => {
    const bytePng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
    const list = vi.fn(async () => ({
      data: [{ name: "123-banner-uji.png", metadata: { size: bytePng.byteLength } }],
      error: null,
    }));
    const download = vi.fn(async () => ({
      data: { size: bytePng.byteLength, arrayBuffer: async () => bytePng.buffer },
      error: null,
    }));
    const getPublicUrl = vi.fn((pathFile: string) => ({
      data: { publicUrl: `https://proyek.supabase.co/storage/v1/object/public/media/${pathFile}` },
    }));
    const remove = vi.fn(async () => ({ data: [], error: null }));
    const from = vi.fn(() => ({ list, download, getPublicUrl, remove }));
    mockBuatKlienSupabaseService.mockReturnValue({ storage: { from } });

    const hasil = await verifikasiUploadMedia("banner/123-banner-uji.png");

    expect(hasil).toEqual({
      sukses: true,
      data: {
        urlPublik:
          "https://proyek.supabase.co/storage/v1/object/public/media/banner/123-banner-uji.png",
        pathFile: "banner/123-banner-uji.png",
        mime: "image/png",
      },
    });
    expect(from).toHaveBeenCalledWith("media");
    expect(remove).not.toHaveBeenCalled();
  });

  test("harus menghapus file banner ketika byte tidak cocok dengan ekstensi", async () => {
    const byteJpeg = new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]);
    const list = vi.fn(async () => ({
      data: [{ name: "123-banner-uji.png", metadata: { size: byteJpeg.byteLength } }],
      error: null,
    }));
    const download = vi.fn(async () => ({
      data: { size: byteJpeg.byteLength, arrayBuffer: async () => byteJpeg.buffer },
      error: null,
    }));
    const remove = vi.fn(async () => ({ data: [], error: null }));
    const from = vi.fn(() => ({
      list,
      download,
      remove,
      getPublicUrl: vi.fn(() => ({ data: { publicUrl: "" } })),
    }));
    mockBuatKlienSupabaseService.mockReturnValue({ storage: { from } });

    const hasil = await verifikasiUploadMedia("banner/123-banner-uji.png");

    expect(hasil).toMatchObject({
      sukses: false,
      error: { kode: "TIPE_FILE_TIDAK_DIDUKUNG" },
    });
    expect(remove).toHaveBeenCalledWith(["banner/123-banner-uji.png"]);
  });

  test("harus menolak dan menghapus objek dari metadata sebelum download ketika ukuran melebihi 5 MB", async () => {
    const list = vi.fn(async () => ({
      data: [{ name: "123-banner-uji.png", metadata: { size: 5 * 1024 * 1024 + 1 } }],
      error: null,
    }));
    const download = vi.fn();
    const remove = vi.fn(async () => ({ data: [], error: null }));
    const from = vi.fn(() => ({ list, download, remove, getPublicUrl: vi.fn() }));
    mockBuatKlienSupabaseService.mockReturnValue({ storage: { from } });

    const hasil = await verifikasiUploadMedia("banner/123-banner-uji.png");

    expect(hasil).toMatchObject({
      sukses: false,
      error: { kode: "UKURAN_FILE_TERLALU_BESAR" },
    });
    expect(list).toHaveBeenCalledWith("banner", {
      limit: 100,
      offset: 0,
      search: "123-banner-uji.png",
    });
    expect(download).not.toHaveBeenCalled();
    expect(remove).toHaveBeenCalledWith(["banner/123-banner-uji.png"]);
  });

  test("harus menolak dan menghapus objek sebelum download ketika metadata ukuran tidak terbukti", async () => {
    const list = vi.fn(async () => ({
      data: [{ name: "123-banner-uji.png", metadata: null }],
      error: null,
    }));
    const download = vi.fn();
    const remove = vi.fn(async () => ({ data: [], error: null }));
    const from = vi.fn(() => ({ list, download, remove, getPublicUrl: vi.fn() }));
    mockBuatKlienSupabaseService.mockReturnValue({ storage: { from } });

    const hasil = await verifikasiUploadMedia("banner/123-banner-uji.png");

    expect(hasil).toMatchObject({
      sukses: false,
      error: { kode: "UKURAN_FILE_TERLALU_BESAR" },
    });
    expect(download).not.toHaveBeenCalled();
    expect(remove).toHaveBeenCalledWith(["banner/123-banner-uji.png"]);
  });

  test("harus menolak path traversal sebelum memanggil storage", async () => {
    const hasil = await verifikasiUploadMedia("banner/../rahasia.png");

    expect(hasil).toMatchObject({ sukses: false, error: { kode: "DATA_TIDAK_VALID" } });
    expect(mockBuatKlienSupabaseService).not.toHaveBeenCalled();
  });
});
