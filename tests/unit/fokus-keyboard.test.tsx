import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const { mockSimpanBannerAdmin, mockHapusBannerAdmin, mockTambahPenggunaAdmin, mockKeadaanRail } =
  vi.hoisted(() => ({
    mockSimpanBannerAdmin: vi.fn(),
    mockHapusBannerAdmin: vi.fn(),
    mockTambahPenggunaAdmin: vi.fn(),
    mockKeadaanRail: {
      dalamViewport: [0, 1] as number[],
      bisaKiri: false,
      bisaKanan: true,
      pendengar: new Map<string, () => void>(),
    },
  }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }),
}));

vi.mock("@/lib/admin/aksi-banner", () => ({
  simpanBannerAdmin: mockSimpanBannerAdmin,
  ubahTerbitBannerAdmin: vi.fn(),
  pindahBannerAdmin: vi.fn(),
  hapusBannerAdmin: mockHapusBannerAdmin,
}));

vi.mock("@/lib/admin/aksi-media", () => ({
  buatSignedUploadMedia: vi.fn(),
  verifikasiUploadMedia: vi.fn(),
}));

vi.mock("@/lib/admin/aksi-pengguna", () => ({
  tambahPenggunaAdmin: mockTambahPenggunaAdmin,
  ubahPeranPenggunaAdmin: vi.fn(),
  kirimTautanResetSandiAdmin: vi.fn(),
}));

vi.mock("@/lib/admin/aksi-kontak-sales", () => ({
  simpanKontakSalesAdmin: vi.fn(),
}));

vi.mock("@/lib/supabase/klien-browser", () => ({
  buatKlienSupabaseBrowser: () => ({
    storage: { from: () => ({ uploadToSignedUrl: vi.fn() }) },
  }),
}));

vi.mock("embla-carousel", () => ({
  default: () => ({
    canScrollPrev: () => mockKeadaanRail.bisaKiri,
    canScrollNext: () => mockKeadaanRail.bisaKanan,
    slidesInView: () => mockKeadaanRail.dalamViewport,
    scrollPrev: vi.fn(),
    scrollNext: vi.fn(),
    scrollTo: vi.fn(),
    scrollSnapList: () => [0, 1, 2],
    on: (peristiwa: string, pendengar: () => void) => {
      mockKeadaanRail.pendengar.set(peristiwa, pendengar);
    },
    off: (peristiwa: string) => {
      mockKeadaanRail.pendengar.delete(peristiwa);
    },
    destroy: vi.fn(),
  }),
}));

import { FormKontakSales } from "@/components/admin/form-kontak-sales";
import { InputGambarMedia } from "@/components/admin/input-gambar-media";
import { KontrolTabelAdmin } from "@/components/admin/kontrol-tabel-admin";
import { ManajemenBanner } from "@/components/admin/manajemen-banner";
import { ManajemenPengguna } from "@/components/admin/manajemen-pengguna";
import { ModalKonfirmasiHapus } from "@/components/admin/modal-konfirmasi-hapus";
import { DirektoriChannelTv } from "@/components/channel/direktori-channel-tv";
import { KatalogPaketInteraktif } from "@/components/paket/katalog-paket-interaktif";
import { GeserRail } from "@/components/rail/geser-rail";
import type { PaketPublik } from "@/lib/katalog/tipe-katalog";

const ID_BANNER = "00000000-0000-4000-8000-000000000101";
const barisBanner = {
  id: ID_BANNER,
  slug: "banner-satu",
  judul: "Judul banner-satu",
  alt: "Alt banner-satu",
  gambarUrl: "https://sapi.myrepublic.net.id/uploads/banner-satu.jpg",
  tautanTujuan: "/air",
  urutan: 1,
  tampilMulai: null,
  tampilSelesai: null,
  sudahTerbit: true,
};

function buatPaket(indeks: number): PaketPublik {
  return {
    id: `paket-${indeks}`,
    slug: `paket-${indeks}`,
    nama: `Paket ${indeks}`,
    kategori: "internet_only",
    subTab: null,
    kecepatanMbps: 100 + indeks,
    kecepatanBoosterMbps: null,
    hargaBulananIdr: 200000,
    hargaTermasukPpn: false,
    hargaCoretIdr: null,
    idealPerangkat: null,
    maksPerangkat: null,
    addonGratis: [],
    labelUnggulan: null,
    benefit: ["Unlimited"],
    catatanPublik: null,
    sudahTerbit: true,
    sumberSekunder: false,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockKeadaanRail.dalamViewport = [0, 1];
  mockKeadaanRail.bisaKiri = false;
  mockKeadaanRail.bisaKanan = true;
  mockKeadaanRail.pendengar.clear();
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
});

describe("fokus form CRUD admin", () => {
  test("buka form fokus judul h2 dan tutup kembali ke tombol pemicu", async () => {
    render(<ManajemenBanner daftarBannerAwal={[barisBanner]} peran="editor" />);
    const tombolTambah = screen.getByRole("button", { name: "Tambah Banner" });
    await userEvent.click(tombolTambah);

    const judul = screen.getByRole("heading", { level: 2, name: "Tambah Banner Beranda" });
    expect(judul.getAttribute("tabindex")).toBe("-1");
    expect(document.activeElement).toBe(judul);

    await userEvent.click(screen.getByRole("button", { name: "Kembali ke Daftar" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Tambah Banner" }));
    expect(document.activeElement).not.toBe(document.body);
  });

  test("simpan berhasil menutup form dan fokus kembali ke pemicu edit", async () => {
    mockSimpanBannerAdmin.mockImplementation(async (payload: Record<string, unknown>) => ({
      sukses: true,
      data: { ...barisBanner, ...payload },
    }));
    render(<ManajemenBanner daftarBannerAwal={[barisBanner]} peran="editor" />);
    const tombolUbah = screen.getByRole("button", { name: "Ubah banner Judul banner-satu" });
    await userEvent.click(tombolUbah);
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { level: 2, name: "Ubah Banner Beranda" })
    );

    await userEvent.click(screen.getByRole("button", { name: "Simpan Banner" }));
    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: "Ubah Banner Beranda" })).toBeNull();
    });
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Ubah banner Judul banner-satu" })
    );
  });

  test("submit yang sedang menyimpan memakai aria-disabled, fokus tidak jatuh, dan guard menolak klik kedua", async () => {
    let selesaikan: (nilai: unknown) => void = () => undefined;
    mockSimpanBannerAdmin.mockReturnValue(
      new Promise((selesai) => {
        selesaikan = selesai;
      })
    );
    render(<ManajemenBanner daftarBannerAwal={[barisBanner]} peran="editor" />);
    await userEvent.click(screen.getByRole("button", { name: "Ubah banner Judul banner-satu" }));
    const tombolSimpan = screen.getByRole("button", { name: "Simpan Banner" });
    await userEvent.click(tombolSimpan);

    const tombolMenyimpan = screen.getByRole("button", { name: "Menyimpan..." });
    expect(tombolMenyimpan.getAttribute("aria-disabled")).toBe("true");
    expect((tombolMenyimpan as HTMLButtonElement).disabled).toBe(false);
    expect(document.activeElement).toBe(tombolMenyimpan);

    fireEvent.click(tombolMenyimpan);
    expect(mockSimpanBannerAdmin).toHaveBeenCalledTimes(1);
    selesaikan({ sukses: true, data: barisBanner });
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Menyimpan..." })).toBeNull();
    });
  });

  test("modal hapus batal kembali ke pemicu dan hapus berhasil fokus fallback bukan body", async () => {
    let selesaikan: (nilai: unknown) => void = () => undefined;
    mockHapusBannerAdmin.mockReturnValue(
      new Promise((selesai) => {
        selesaikan = selesai;
      })
    );
    render(<ManajemenBanner daftarBannerAwal={[barisBanner]} peran="editor" />);
    const tombolHapus = screen.getByRole("button", { name: "Hapus banner Judul banner-satu" });
    await userEvent.click(tombolHapus);
    await userEvent.click(screen.getByRole("button", { name: "Batal" }));
    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });
    expect(document.activeElement).toBe(tombolHapus);

    await userEvent.click(tombolHapus);
    const tombolKonfirmasi = screen.getByRole("button", { name: "Hapus Data" });
    await userEvent.click(tombolKonfirmasi);
    const tombolMenghapus = screen.getByRole("button", { name: "Menghapus..." });
    expect(tombolMenghapus.getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(tombolMenghapus);
    fireEvent.click(tombolMenghapus);
    expect(mockHapusBannerAdmin).toHaveBeenCalledTimes(1);

    selesaikan({ sukses: true, data: { id: ID_BANNER, judul: barisBanner.judul } });
    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Tambah Banner" }));
  });

  test("modal dibuka tanpa pemicu aktif tidak memakai pemicu basi", () => {
    const elemen = (terbuka: boolean) => (
      <>
        <button type="button">Pemicu Hapus</button>
        <button type="button" data-fokus-setelah-hapus>
          Tambah Cadangan
        </button>
        <ModalKonfirmasiHapus
          terbuka={terbuka}
          namaEntitas="Data Uji"
          onBatal={vi.fn()}
          onKonfirmasi={vi.fn()}
        />
      </>
    );
    const { rerender } = render(elemen(false));
    const pemicu = screen.getByRole("button", { name: "Pemicu Hapus" });
    pemicu.focus();
    rerender(elemen(true));
    rerender(elemen(false));
    expect(document.activeElement).toBe(pemicu);

    pemicu.blur();
    rerender(elemen(true));
    rerender(elemen(false));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Tambah Cadangan" }));
  });

  test("pagination admin dan aria-live hasil filter menjaga fokus di tombol halaman", async () => {
    const onUbahHalaman = vi.fn();
    const { rerender } = render(
      <KontrolTabelAdmin
        kataKunci=""
        onUbahKataKunci={vi.fn()}
        totalTampil={20}
        totalSemua={60}
        halamanSaatIni={1}
        totalBaris={60}
        onUbahHalaman={onUbahHalaman}
      />
    );
    expect(screen.getByRole("status").textContent).toContain("Menampilkan 20 dari 60 data");
    const tombolBerikutnya = screen.getByRole("button", { name: "Halaman berikutnya" });
    await userEvent.click(tombolBerikutnya);
    expect(onUbahHalaman).toHaveBeenCalledWith(2);
    expect(document.activeElement).toBe(tombolBerikutnya);

    rerender(
      <KontrolTabelAdmin
        kataKunci=""
        onUbahKataKunci={vi.fn()}
        totalTampil={20}
        totalSemua={60}
        halamanSaatIni={3}
        totalBaris={60}
        onUbahHalaman={onUbahHalaman}
      />
    );
    expect(tombolBerikutnya.getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(tombolBerikutnya);
    fireEvent.click(tombolBerikutnya);
    expect(onUbahHalaman).toHaveBeenCalledTimes(1);
  });

  test("hapus gambar memindahkan fokus ke tombol mode upload", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://proyek.supabase.co");
    const onUbahNilai = vi.fn();
    render(
      <InputGambarMedia
        id="gambar-uji"
        folder="banner"
        nilai="https://proyek.supabase.co/storage/v1/object/public/media/banner/uji.png"
        onUbahNilai={onUbahNilai}
        judulPreview="Banner uji"
        kategoriPreview="banner"
        labelKategoriPreview="Banner Beranda"
      />
    );
    await userEvent.click(screen.getByRole("button", { name: "Hapus Gambar" }));
    expect(onUbahNilai).toHaveBeenCalledWith(null);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Upload File" }));
    vi.unstubAllEnvs();
  });

  test("aria-describedby pengguna dan kontak tidak menggantung saat belum ada error", () => {
    const { container, unmount } = render(
      <ManajemenPengguna daftarPenggunaAwal={[]} idPenggunaSaatIni="admin-1" />
    );
    const inputSandi = screen.getByLabelText("Kata Sandi Awal");
    for (const id of (inputSandi.getAttribute("aria-describedby") ?? "").split(" ")) {
      expect(container.querySelector(`#${id}`)).toBeTruthy();
    }
    unmount();

    const hasilKontak = render(
      <FormKontakSales
        kontakAwal={{
          id: "kontak-1",
          kode: "sales-utama",
          namaKontak: "Sales MyRepublic",
          nomorWa: "6281234567890",
          pesanPembukaUmum: "Halo Sales MyRepublic",
          diubahOleh: null,
          updatedAtIso: "2026-12-25T00:00:00.000Z",
        }}
        bisaUbah
      />
    );
    const inputWa = screen.getByLabelText("Nomor WhatsApp Aktif");
    for (const id of (inputWa.getAttribute("aria-describedby") ?? "").split(" ")) {
      expect(hasilKontak.container.querySelector(`#${id}`)).toBeTruthy();
    }
  });
});

describe("fokus katalog, channel, dan rail", () => {
  test("pagination katalog disabled asli di batas halaman dan hasil filter aria-live", async () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={Array.from({ length: 13 }, (_, indeks) => buatPaket(indeks + 1))}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={[]}
        nomorWaSales="6281234567890"
      />
    );
    const status = screen.getByText(/Menampilkan 6 dari 13 paket/);
    expect(status.getAttribute("role")).toBe("status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    const tombolSebelumnya = screen.getByRole("button", { name: "Sebelumnya" });
    const tombolBerikutnya = screen.getByRole("button", { name: "Berikutnya" });
    expect((tombolSebelumnya as HTMLButtonElement).disabled).toBe(true);
    expect((tombolBerikutnya as HTMLButtonElement).disabled).toBe(false);
    await userEvent.click(tombolBerikutnya);
    await userEvent.click(tombolBerikutnya);
    expect(screen.getByText(/Halaman 3 dari 3/)).toBeTruthy();
    expect((tombolBerikutnya as HTMLButtonElement).disabled).toBe(true);
    expect(tombolBerikutnya.getAttribute("aria-disabled")).toBeNull();
    fireEvent.click(tombolBerikutnya);
    expect(screen.getByText(/Halaman 3 dari 3/)).toBeTruthy();
  });

  test("CTA katalog mengarah ke Sales dengan konteks keadaan dan bisa difokuskan", async () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[buatPaket(1)]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={[]}
        nomorWaSales="6281234567890"
      />
    );
    const cta = screen.getByRole("link", {
      name: /Bingung pilih paket\? Chat Sales, dibantu pilihkan/,
    });
    expect(cta.getAttribute("href")).toContain("https://wa.me/6281234567890?text=");
    expect(decodeURIComponent(cta.getAttribute("href") ?? "")).toContain(
      "saya bingung memilih paket internet rumah"
    );
    cta.focus();
    expect(document.activeElement).toBe(cta);
  });

  test("pesan CTA katalog menaruh sub-tab sebelum segmen apartemen", () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[buatPaket(1)]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={[]}
        nomorWaSales="6281234567890"
        kategoriAwal="internet_streaming"
        subTabAwal="Star Movie"
        segmenAwal="apartemen"
      />
    );
    const cta = screen.getByRole("link", {
      name: /Bingung pilih paket\? Chat Sales, dibantu pilihkan/,
    });
    expect(decodeURIComponent(cta.getAttribute("href") ?? "")).toContain(
      "saya bingung memilih paket Internet + Streaming Star Movie untuk apartemen"
    );
  });

  test("channel tampil lebih terakhir dan reset filter tidak menjatuhkan fokus ke body", async () => {
    render(
      <DirektoriChannelTv
        daftarChannel={Array.from({ length: 13 }, (_, indeks) => ({
          id: `channel-${indeks + 1}`,
          nomor: 101 + indeks,
          nama: `Channel ${indeks + 1}`,
          gambarUrl: null,
        }))}
      />
    );
    expect(screen.getByText("Menampilkan 12 dari 13 channel TV")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: /Tampilkan Lebih Banyak/ }));
    expect(screen.getByText("Menampilkan 13 dari 13 channel TV")).toBeTruthy();
    expect(document.activeElement?.textContent).toContain("Menampilkan 13 dari 13 channel TV");

    const inputCari = screen.getByLabelText("Cari Nama atau Nomor Channel TV");
    fireEvent.change(inputCari, { target: { value: "tidak-ada" } });
    expect(screen.getByText("Menampilkan 0 dari 0 channel TV")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Reset Filter" }));
    expect(document.activeElement).toBe(inputCari);
  });

  test("rail menonaktifkan panah dengan aria-disabled dan slide luar viewport inert", async () => {
    const { container } = render(
      <GeserRail
        label="Daftar promo"
        labelKiri="Geser promo ke kiri"
        labelKanan="Geser promo ke kanan"
      >
        {[1, 2, 3].map((nomor) => (
          <div key={nomor}>
            <a href={`/promo/promo-${nomor}`}>Promo {nomor}</a>
          </div>
        ))}
      </GeserRail>
    );
    const panahKiri = screen.getByRole("button", { name: "Geser promo ke kiri" });
    await waitFor(() => expect(panahKiri.getAttribute("aria-disabled")).toBe("true"));
    await userEvent.click(panahKiri);
    expect(document.activeElement).toBe(panahKiri);

    const tautanKetiga = container.querySelector('a[href="/promo/promo-3"]');
    const slideKetiga = tautanKetiga?.closest("div");
    expect(slideKetiga?.getAttribute("aria-hidden")).toBe("true");
    expect((slideKetiga as HTMLElement & { inert?: boolean })?.inert).toBe(true);
    expect(tautanKetiga?.getAttribute("tabindex")).toBe("-1");
    expect(screen.queryByRole("link", { name: "Promo 3" })).toBeNull();
    expect(screen.getByRole("link", { name: "Promo 1" })).toBeTruthy();
  });
});
