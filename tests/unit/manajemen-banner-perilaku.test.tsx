import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const {
  mockSimpanBannerAdmin,
  mockUbahTerbitBannerAdmin,
  mockPindahBannerAdmin,
  mockHapusBannerAdmin,
  mockBuatSignedUploadMedia,
  mockVerifikasiUploadMedia,
  mockUploadToSignedUrl,
  mockRefresh,
} = vi.hoisted(() => ({
  mockSimpanBannerAdmin: vi.fn(),
  mockUbahTerbitBannerAdmin: vi.fn(),
  mockPindahBannerAdmin: vi.fn(),
  mockHapusBannerAdmin: vi.fn(),
  mockBuatSignedUploadMedia: vi.fn(),
  mockVerifikasiUploadMedia: vi.fn(),
  mockUploadToSignedUrl: vi.fn(),
  mockRefresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh }),
}));

vi.mock("@/lib/admin/aksi-banner", () => ({
  simpanBannerAdmin: mockSimpanBannerAdmin,
  ubahTerbitBannerAdmin: mockUbahTerbitBannerAdmin,
  pindahBannerAdmin: mockPindahBannerAdmin,
  hapusBannerAdmin: mockHapusBannerAdmin,
}));

vi.mock("@/lib/admin/aksi-media", () => ({
  buatSignedUploadMedia: mockBuatSignedUploadMedia,
  verifikasiUploadMedia: mockVerifikasiUploadMedia,
}));

vi.mock("@/lib/supabase/klien-browser", () => ({
  buatKlienSupabaseBrowser: () => ({
    storage: {
      from: () => ({ uploadToSignedUrl: mockUploadToSignedUrl }),
    },
  }),
}));

import { ManajemenBanner } from "@/components/admin/manajemen-banner";
import type { BarisBannerAdmin } from "@/lib/admin/aksi-banner";

const ID_SATU = "00000000-0000-4000-8000-000000000101";
const ID_DUA = "00000000-0000-4000-8000-000000000102";
const ID_TIGA = "00000000-0000-4000-8000-000000000103";

function baris(id: string, slug: string, urutan: number, sudahTerbit: boolean): BarisBannerAdmin {
  return {
    id,
    slug,
    judul: `Judul ${slug}`,
    alt: `Alt ${slug}`,
    gambarUrl: `https://sapi.myrepublic.net.id/uploads/${slug}.jpg`,
    tautanTujuan: "/air",
    urutan,
    tampilMulai: null,
    tampilSelesai: null,
    sudahTerbit,
  };
}

const daftarAwal = [baris(ID_SATU, "banner-satu", 1, true), baris(ID_DUA, "banner-dua", 2, false)];

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
});

describe("Perilaku komponen ManajemenBanner", () => {
  test("harus menampilkan mode hanya baca tanpa tombol aksi ketika peran viewer", () => {
    render(<ManajemenBanner daftarBannerAwal={daftarAwal} peran="viewer" />);

    expect(screen.getByText(/peran Viewer \(hanya baca\)/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Tambah Banner" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Terbitkan banner/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Hapus banner/ })).toBeNull();
    expect(screen.getByText("Judul banner-satu")).toBeTruthy();
  });

  test("banner terbit tautan eksternal diberi peringatan tidak tampil, draf dan tautan valid tidak", () => {
    const eksternal = {
      ...baris(ID_SATU, "banner-eksternal", 1, true),
      tautanTujuan: "https://www.myrepublic.co.id/blog/artikel",
    };
    const drafEksternal = {
      ...baris(ID_DUA, "banner-draf-eksternal", 2, false),
      tautanTujuan: "https://www.myrepublic.co.id/blog/artikel",
    };
    const valid = baris(ID_TIGA, "banner-valid", 3, true);
    render(<ManajemenBanner daftarBannerAwal={[eksternal, drafEksternal, valid]} peran="viewer" />);
    const peringatan =
      /Tidak tampil di beranda: tautan tujuan tidak valid, perbaiki tautan banner ini\./;
    const barisTabel = (judul: string) => screen.getByText(judul).closest("tr") as HTMLElement;
    expect(within(barisTabel("Judul banner-eksternal")).getByText(peringatan)).toBeTruthy();
    expect(within(barisTabel("Judul banner-draf-eksternal")).queryByText(peringatan)).toBeNull();
    expect(within(barisTabel("Judul banner-valid")).queryByText(peringatan)).toBeNull();
  });

  test("harus menerbitkan banner draf dan memperbarui status di tabel ketika tombol Terbitkan diklik", async () => {
    mockUbahTerbitBannerAdmin.mockResolvedValue({
      sukses: true,
      data: { ...daftarAwal[1], sudahTerbit: true },
    });
    render(<ManajemenBanner daftarBannerAwal={daftarAwal} peran="editor" />);

    await userEvent.click(
      screen.getByRole("button", { name: "Terbitkan banner Judul banner-dua" })
    );

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Sembunyikan banner Judul banner-dua" })
      ).toBeTruthy();
    });
    expect(mockUbahTerbitBannerAdmin).toHaveBeenCalledWith(ID_DUA, true);
    expect(screen.getByText(/Total 2 banner terdaftar \(2 terbit;/)).toBeTruthy();
  });

  test("harus menonaktifkan toggle terbit selama aksi pindah urutan berjalan", async () => {
    let selesaikanPindah: (nilai: unknown) => void = () => undefined;
    mockPindahBannerAdmin.mockReturnValue(
      new Promise((selesai) => {
        selesaikanPindah = selesai;
      })
    );
    render(<ManajemenBanner daftarBannerAwal={daftarAwal} peran="admin" />);

    await userEvent.click(
      screen.getByRole("button", { name: "Turunkan urutan banner Judul banner-satu" })
    );

    const tombolToggle = screen.getByRole("button", {
      name: "Terbitkan banner Judul banner-dua",
    }) as HTMLButtonElement;
    expect(tombolToggle.getAttribute("aria-disabled")).toBe("true");
    expect(tombolToggle.disabled).toBe(false);
    fireEvent.click(tombolToggle);
    expect(mockUbahTerbitBannerAdmin).not.toHaveBeenCalled();

    selesaikanPindah({
      sukses: true,
      data: [
        { ...daftarAwal[1], urutan: 1 },
        { ...daftarAwal[0], urutan: 2 },
      ],
    });
    await waitFor(() => {
      expect(
        (
          screen.getByRole("button", {
            name: "Terbitkan banner Judul banner-dua",
          }) as HTMLButtonElement
        ).getAttribute("aria-disabled")
      ).toBeNull();
    });
    expect(mockPindahBannerAdmin).toHaveBeenCalledWith(ID_SATU, "turun");
  });

  test("harus menghapus banner dari tabel setelah konfirmasi modal", async () => {
    mockHapusBannerAdmin.mockResolvedValue({
      sukses: true,
      data: { id: ID_SATU, judul: "Judul banner-satu" },
    });
    render(<ManajemenBanner daftarBannerAwal={daftarAwal} peran="admin" />);

    await userEvent.click(screen.getByRole("button", { name: "Hapus banner Judul banner-satu" }));
    await userEvent.click(screen.getByRole("button", { name: "Hapus Data" }));

    await waitFor(() => {
      expect(screen.queryByText("Judul banner-satu")).toBeNull();
    });
    expect(mockHapusBannerAdmin).toHaveBeenCalledWith(ID_SATU);
    expect(screen.getByText(/Total 1 banner terdaftar/)).toBeTruthy();
  });

  test("harus menyimpan banner baru lewat Link Gambar Langsung ketika form tambah diisi", async () => {
    mockSimpanBannerAdmin.mockImplementation(async (payload: Record<string, unknown>) => ({
      sukses: true,
      data: { ...payload, id: ID_SATU },
    }));
    render(<ManajemenBanner daftarBannerAwal={[]} peran="editor" />);

    await userEvent.click(screen.getByRole("button", { name: "Tambah Banner" }));
    await userEvent.type(screen.getByLabelText("Judul Banner"), "Promo Uji Baru");
    expect((screen.getByLabelText("Slug Banner") as HTMLInputElement).value).toBe("promo-uji-baru");
    expect((screen.getByLabelText("Teks Alternatif Gambar") as HTMLInputElement).value).toBe("");
    await userEvent.type(
      screen.getByLabelText("Teks Alternatif Gambar"),
      "Gambar promo uji baru untuk pelanggan"
    );

    await userEvent.click(screen.getByRole("button", { name: "Link Gambar Langsung" }));
    await userEvent.type(
      screen.getByLabelText("Tautan gambar langsung Banner Beranda"),
      "https://sapi.myrepublic.net.id/uploads/promo-uji.jpg"
    );
    await userEvent.type(screen.getByLabelText("Tautan Tujuan"), "/air");
    await userEvent.click(screen.getByRole("button", { name: "Simpan Banner" }));

    await waitFor(() => {
      expect(screen.getByText("Promo Uji Baru")).toBeTruthy();
    });
    expect(mockSimpanBannerAdmin).toHaveBeenCalledWith(
      expect.objectContaining({
        slug: "promo-uji-baru",
        judul: "Promo Uji Baru",
        alt: "Gambar promo uji baru untuk pelanggan",
        gambarUrl: "https://sapi.myrepublic.net.id/uploads/promo-uji.jpg",
        tautanTujuan: "/air",
        urutan: 1,
        sudahTerbit: false,
      })
    );
  });

  test("harus mengunggah file ke folder banner dan memakai URL publik hasil verifikasi ketika file dipilih", async () => {
    mockBuatSignedUploadMedia.mockResolvedValue({
      sukses: true,
      data: {
        pathFile: "banner/123-banner-uji.png",
        token: "token-uji",
        signedUrl: "https://storage.example/banner/123-banner-uji.png",
      },
    });
    mockUploadToSignedUrl.mockResolvedValue({
      data: { path: "banner/123-banner-uji.png" },
      error: null,
    });
    mockVerifikasiUploadMedia.mockResolvedValue({
      sukses: true,
      data: {
        urlPublik:
          "https://proyek.supabase.co/storage/v1/object/public/media/banner/123-banner-uji.png",
        pathFile: "banner/123-banner-uji.png",
        mime: "image/png",
      },
    });
    mockSimpanBannerAdmin.mockImplementation(async (payload: Record<string, unknown>) => ({
      sukses: true,
      data: { ...payload, id: ID_SATU },
    }));
    const { container } = render(<ManajemenBanner daftarBannerAwal={[]} peran="editor" />);

    await userEvent.click(screen.getByRole("button", { name: "Tambah Banner" }));
    await userEvent.type(screen.getByLabelText("Judul Banner"), "Banner Upload");
    await userEvent.type(
      screen.getByLabelText("Teks Alternatif Gambar"),
      "Gambar banner hasil upload"
    );
    const inputFile = container.querySelector("#banner-gambar-url-file") as HTMLInputElement;
    const file = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "banner-uji.png", {
      type: "image/png",
    });
    await userEvent.upload(inputFile, file);

    await waitFor(() => {
      expect(
        screen.getByText(
          "https://proyek.supabase.co/storage/v1/object/public/media/banner/123-banner-uji.png"
        )
      ).toBeTruthy();
    });
    expect(mockBuatSignedUploadMedia).toHaveBeenCalledWith({
      folder: "banner",
      ekstensi: "png",
      ukuranByte: file.size,
    });
    expect(mockUploadToSignedUrl).toHaveBeenCalledWith(
      "banner/123-banner-uji.png",
      "token-uji",
      file,
      { contentType: "image/png" }
    );
    expect(mockVerifikasiUploadMedia).toHaveBeenCalledWith("banner/123-banner-uji.png");

    await userEvent.type(screen.getByLabelText("Tautan Tujuan"), "/mygamer");
    await userEvent.click(screen.getByRole("button", { name: "Simpan Banner" }));
    await waitFor(() => {
      expect(mockSimpanBannerAdmin).toHaveBeenCalledWith(
        expect.objectContaining({
          gambarUrl:
            "https://proyek.supabase.co/storage/v1/object/public/media/banner/123-banner-uji.png",
          tautanTujuan: "/mygamer",
        })
      );
    });
  });

  test("toggle berjalan mengunci semua baris, tambah, edit, dan hapus", async () => {
    let selesaikan: (nilai: unknown) => void = () => undefined;
    mockUbahTerbitBannerAdmin.mockReturnValue(
      new Promise((selesai) => {
        selesaikan = selesai;
      })
    );
    render(<ManajemenBanner daftarBannerAwal={daftarAwal} peran="admin" />);

    await userEvent.click(
      screen.getByRole("button", { name: "Sembunyikan banner Judul banner-satu" })
    );

    for (const nama of [
      "Tambah Banner",
      "Terbitkan banner Judul banner-dua",
      "Ubah banner Judul banner-satu",
      "Ubah banner Judul banner-dua",
      "Hapus banner Judul banner-satu",
      "Hapus banner Judul banner-dua",
      "Turunkan urutan banner Judul banner-satu",
      "Naikkan urutan banner Judul banner-dua",
    ]) {
      expect(screen.getByRole("button", { name: nama }).getAttribute("aria-disabled"), nama).toBe(
        "true"
      );
    }
    fireEvent.click(screen.getByRole("button", { name: "Terbitkan banner Judul banner-dua" }));
    fireEvent.click(screen.getByRole("button", { name: "Ubah banner Judul banner-dua" }));
    fireEvent.click(screen.getByRole("button", { name: "Hapus banner Judul banner-dua" }));
    fireEvent.click(screen.getByRole("button", { name: "Tambah Banner" }));
    expect(mockUbahTerbitBannerAdmin).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("heading", { name: /Banner Beranda/ })).toBeNull();
    expect(screen.queryByRole("alertdialog")).toBeNull();

    selesaikan({ sukses: true, data: { ...daftarAwal[0], sudahTerbit: false } });
    await waitFor(() => {
      expect(
        screen
          .getByRole("button", { name: "Terbitkan banner Judul banner-dua" })
          .getAttribute("aria-disabled")
      ).toBeNull();
    });
  });

  test("upload berjalan mengunci simpan dan batal form sampai selesai", async () => {
    let selesaikanSigned: (nilai: unknown) => void = () => undefined;
    mockBuatSignedUploadMedia.mockReturnValue(
      new Promise((selesai) => {
        selesaikanSigned = selesai;
      })
    );
    mockUploadToSignedUrl.mockResolvedValue({ data: { path: "banner/uji.png" }, error: null });
    mockVerifikasiUploadMedia.mockResolvedValue({
      sukses: true,
      data: {
        urlPublik: "https://proyek.supabase.co/storage/v1/object/public/media/banner/uji.png",
        pathFile: "banner/uji.png",
        mime: "image/png",
      },
    });
    const { container } = render(<ManajemenBanner daftarBannerAwal={[]} peran="editor" />);

    await userEvent.click(screen.getByRole("button", { name: "Tambah Banner" }));
    await userEvent.type(screen.getByLabelText("Judul Banner"), "Banner Upload Race");
    await userEvent.type(
      screen.getByLabelText("Teks Alternatif Gambar"),
      "Gambar banner upload race"
    );
    await userEvent.type(screen.getByLabelText("Tautan Tujuan"), "/air");
    const inputFile = container.querySelector("#banner-gambar-url-file") as HTMLInputElement;
    await userEvent.upload(
      inputFile,
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "uji.png", { type: "image/png" })
    );

    await waitFor(() => {
      expect(screen.getByText("Mengunggah gambar...")).toBeTruthy();
    });
    for (const nama of ["Simpan Banner", "Batal", "Kembali ke Daftar"]) {
      expect(screen.getByRole("button", { name: nama }).getAttribute("aria-disabled"), nama).toBe(
        "true"
      );
    }
    fireEvent.click(screen.getByRole("button", { name: "Simpan Banner" }));
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(mockSimpanBannerAdmin).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Tambah Banner Beranda" })).toBeTruthy();

    selesaikanSigned({
      sukses: true,
      data: { pathFile: "banner/uji.png", token: "token-uji", signedUrl: "https://x/uji.png" },
    });
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Simpan Banner" }).getAttribute("aria-disabled")
      ).toBeNull();
    });
  });
});
