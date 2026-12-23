import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeroCekLokasi } from "@/components/hero/hero-cek-lokasi";
import { formatKecepatanHero, hitungRingkasanHero } from "@/lib/katalog/ringkasan-hero";
import { buatDbPalsu } from "./bantu-db-palsu";

const { mockGetDb } = vi.hoisted(() => ({ mockGetDb: vi.fn() }));

vi.mock("@/lib/drizzle", () => ({ getDb: mockGetDb }));
vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));

import { ambilTotalKotaKabupatenHero } from "@/lib/katalog/ambil-konten-terbit";

const kontakSales = {
  kode: "utama",
  namaKontak: "Sales",
  nomorWa: "6281200000000",
  pesanPembukaUmum: "Halo",
};
const ringkasan = {
  kecepatanTertinggiMbps: 1000,
  kecepatanTertinggiAreaTertentu: true,
  hargaMulaiIdr: 250000,
  hargaMulaiTermasukPpn: false,
  totalKotaKabupaten: 162,
  klaim: ["Internet Only unlimited tanpa FUP"],
  instalasiGratis: true,
};

describe("hero beranda", () => {
  afterEach(cleanup);
  it("harus menampilkan pernyataan rumah dan fakta dari data ketika dirender", () => {
    render(<HeroCekLokasi kontakSales={kontakSales} ringkasan={ringkasan} />);

    expect(
      screen.getByRole("heading", { level: 1, name: /Satu rumah, semua terhubung/ })
    ).toBeTruthy();
    expect(screen.getByText("1 Gbps")).toBeTruthy();
    expect(screen.getByText(/Rp\s?250\.000/)).toBeTruthy();
    expect(screen.getByText(/sebelum PPN/)).toBeTruthy();
    expect(screen.getByText("162 kota/kabupaten")).toBeTruthy();
    expect(screen.getByText("Internet Only unlimited tanpa FUP")).toBeTruthy();
    expect(
      screen.getByText("kecepatan dasar tertinggi paket Internet Only saat ini di area tertentu")
    ).toBeTruthy();
    expect(screen.getByText("Jangkauan MyRepublic")).toBeTruthy();
    expect(
      screen.getByText(
        "Cek jangkauan daerahmu berdasarkan kota atau kecamatan, lalu pilih paket untuk kebutuhan rumahmu."
      )
    ).toBeTruthy();
    expect(screen.getByLabelText("Kota atau kecamatan")).toBeTruthy();
    expect(screen.getByText("Harga Internet Only mulai")).toBeTruthy();
    expect(screen.getByText("Gratis untuk paket Internet Only")).toBeTruthy();
    expect(screen.queryByText(/#WifiTerbaik/)).toBeNull();
    expect(screen.getByRole("button", { name: "Cek Jangkauan Lokasi" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Lihat paket" }).getAttribute("href")).toBe("/paket");
  });

  it("harus menyembunyikan panel fakta ketika semua nilai tidak valid", () => {
    render(
      <HeroCekLokasi
        kontakSales={kontakSales}
        ringkasan={{
          kecepatanTertinggiMbps: null,
          kecepatanTertinggiAreaTertentu: false,
          hargaMulaiIdr: null,
          hargaMulaiTermasukPpn: null,
          totalKotaKabupaten: null,
          klaim: [],
          instalasiGratis: false,
        }}
      />
    );

    expect(screen.queryByText(/0 Mbps|0 kota/)).toBeNull();
    expect(screen.queryByLabelText("Ringkasan paket Internet Only")).toBeNull();
  });

  it("harus tidak merender daftar fakta kosong ketika hanya kecepatan tersedia", () => {
    const { container } = render(
      <HeroCekLokasi
        kontakSales={kontakSales}
        ringkasan={{
          kecepatanTertinggiMbps: 1000,
          kecepatanTertinggiAreaTertentu: true,
          hargaMulaiIdr: null,
          hargaMulaiTermasukPpn: null,
          totalKotaKabupaten: null,
          klaim: [],
          instalasiGratis: false,
        }}
      />
    );

    expect(screen.getByText("1 Gbps")).toBeTruthy();
    expect(container.querySelector("dl")).toBeNull();
    expect(screen.queryByText(/kota\/kabupaten/)).toBeNull();
  });

  it("harus menyembunyikan harga ketika status PPN tidak diketahui", () => {
    render(
      <HeroCekLokasi
        kontakSales={kontakSales}
        ringkasan={{ ...ringkasan, hargaMulaiTermasukPpn: null }}
      />
    );

    expect(screen.queryByText(/Rp\s?250\.000/)).toBeNull();
    expect(screen.queryByText(/PPN/)).toBeNull();
  });

  it("harus menampilkan pesan manusia tanpa kode internal ketika lokasi kosong", async () => {
    const pengguna = userEvent.setup();
    render(<HeroCekLokasi kontakSales={kontakSales} ringkasan={ringkasan} />);

    await pengguna.click(screen.getByRole("button", { name: "Cek Jangkauan Lokasi" }));

    const peringatan = await screen.findByRole("alert");
    expect(peringatan.textContent).not.toMatch(/[A-Z]+(_[A-Z]+)+/);
    expect(peringatan.textContent?.trim().length).toBeGreaterThan(0);
  });
});

describe("ringkasan hero dari data terbit", () => {
  it("harus kosong ketika tidak ada paket dan jangkauan nol", () => {
    expect(hitungRingkasanHero([], 0)).toEqual({
      kecepatanTertinggiMbps: null,
      kecepatanTertinggiAreaTertentu: false,
      hargaMulaiIdr: null,
      hargaMulaiTermasukPpn: null,
      totalKotaKabupaten: null,
      klaim: [],
      instalasiGratis: false,
    });
  });

  it("harus memakai kecepatan dasar dan label PPN paket termurah ketika ada booster", () => {
    const hasil = hitungRingkasanHero(
      [
        {
          kecepatanMbps: 150,
          kecepatanBoosterMbps: 2000,
          hargaBulananIdr: 250000,
          hargaTermasukPpn: true,
          benefit: ["Internet UNLIMITED Tanpa FUP", "Gratis Instalasi Rp500.000", "DL & UL 1:1"],
        },
        {
          kecepatanMbps: 300,
          kecepatanBoosterMbps: null,
          hargaBulananIdr: 300000,
          hargaTermasukPpn: true,
          benefit: ["Internet UNLIMITED Tanpa FUP", "Gratis Instalasi Rp500.000"],
        },
      ],
      162
    );

    expect(hasil.kecepatanTertinggiMbps).toBe(300);
    expect(hasil.hargaMulaiIdr).toBe(250000);
    expect(hasil.hargaMulaiTermasukPpn).toBe(true);
    expect(hasil.klaim).toEqual(["Internet Only unlimited tanpa FUP"]);
    expect(hasil.instalasiGratis).toBe(true);
  });

  it("harus menyembunyikan harga ketika harga termurah bercampur status PPN", () => {
    const hasil = hitungRingkasanHero(
      [
        {
          kecepatanMbps: 100,
          kecepatanBoosterMbps: null,
          hargaBulananIdr: 200000,
          hargaTermasukPpn: true,
          benefit: [],
        },
        {
          kecepatanMbps: 200,
          kecepatanBoosterMbps: null,
          hargaBulananIdr: 200000,
          hargaTermasukPpn: false,
          benefit: [],
        },
      ],
      10
    );

    expect(hasil.hargaMulaiIdr).toBeNull();
    expect(hasil.hargaMulaiTermasukPpn).toBeNull();
    expect(hasil.klaim).toEqual([]);
    expect(hasil.instalasiGratis).toBe(false);
  });

  it("harus menyembunyikan harga ketika status PPN bercampur pada nominal berbeda", () => {
    const hasil = hitungRingkasanHero(
      [
        {
          kecepatanMbps: 150,
          kecepatanBoosterMbps: null,
          hargaBulananIdr: 250000,
          hargaTermasukPpn: false,
          benefit: [],
        },
        {
          kecepatanMbps: 300,
          kecepatanBoosterMbps: null,
          hargaBulananIdr: 300000,
          hargaTermasukPpn: true,
          benefit: [],
        },
      ],
      162
    );

    expect(hasil.hargaMulaiIdr).toBeNull();
    expect(hasil.hargaMulaiTermasukPpn).toBeNull();
  });

  it("harus menyembunyikan harga mulai ketika ada paket terbit berharga null seperti Neo", () => {
    const hasil = hitungRingkasanHero(
      [
        {
          kecepatanMbps: 150,
          kecepatanBoosterMbps: 350,
          hargaBulananIdr: 250000,
          hargaTermasukPpn: false,
          benefit: [],
        },
        {
          kecepatanMbps: 100,
          kecepatanBoosterMbps: 200,
          hargaBulananIdr: null,
          hargaTermasukPpn: false,
          benefit: [],
        },
      ],
      162
    );

    expect(hasil.hargaMulaiIdr).toBeNull();
    expect(hasil.hargaMulaiTermasukPpn).toBeNull();
    expect(hasil.kecepatanTertinggiMbps).toBe(150);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    "harus menyembunyikan harga mulai ketika ada harga tidak valid %s",
    (hargaTidakValid) => {
      const hasil = hitungRingkasanHero(
        [
          {
            kecepatanMbps: 150,
            kecepatanBoosterMbps: null,
            hargaBulananIdr: 250000,
            hargaTermasukPpn: false,
            benefit: [],
          },
          {
            kecepatanMbps: 100,
            kecepatanBoosterMbps: null,
            hargaBulananIdr: hargaTidakValid,
            hargaTermasukPpn: false,
            benefit: [],
          },
        ],
        162
      );

      expect(hasil.hargaMulaiIdr).toBeNull();
      expect(hasil.hargaMulaiTermasukPpn).toBeNull();
    }
  );

  it("harus menampilkan harga mulai termurah ketika semua harga valid", () => {
    const hasil = hitungRingkasanHero(
      [
        {
          kecepatanMbps: 300,
          kecepatanBoosterMbps: null,
          hargaBulananIdr: 300000,
          hargaTermasukPpn: false,
          benefit: [],
        },
        {
          kecepatanMbps: 150,
          kecepatanBoosterMbps: null,
          hargaBulananIdr: 250000,
          hargaTermasukPpn: false,
          benefit: [],
        },
        {
          kecepatanMbps: 1000,
          kecepatanBoosterMbps: null,
          hargaBulananIdr: 850000,
          hargaTermasukPpn: false,
          benefit: [],
        },
      ],
      162
    );

    expect(hasil.hargaMulaiIdr).toBe(250000);
    expect(hasil.hargaMulaiTermasukPpn).toBe(false);
  });

  it("harus menandai area tertentu hanya ketika catatan paket tercepat mendukungnya", () => {
    const paket = (kecepatanMbps: number, catatanPublik: string | null) => ({
      kecepatanMbps,
      kecepatanBoosterMbps: null,
      hargaBulananIdr: 250000,
      hargaTermasukPpn: false,
      benefit: [],
      catatanPublik,
    });

    const exact = hitungRingkasanHero(
      [paket(750, "Hanya tersedia di area tertentu."), paket(1000, "Hanya di area tertentu")],
      162
    );
    expect(exact.kecepatanTertinggiMbps).toBe(1000);
    expect(exact.kecepatanTertinggiAreaTertentu).toBe(true);

    const tanpaCatatan = hitungRingkasanHero(
      [paket(750, "Hanya tersedia di area tertentu."), paket(1000, null)],
      162
    );
    expect(tanpaCatatan.kecepatanTertinggiMbps).toBe(1000);
    expect(tanpaCatatan.kecepatanTertinggiAreaTertentu).toBe(false);

    const campuranExactDanNull = hitungRingkasanHero(
      [paket(1000, "Hanya tersedia di area tertentu."), paket(1000, null)],
      162
    );
    expect(campuranExactDanNull.kecepatanTertinggiMbps).toBe(1000);
    expect(campuranExactDanNull.kecepatanTertinggiAreaTertentu).toBe(false);

    const campuranExactDanKosong = hitungRingkasanHero(
      [paket(1000, "Hanya tersedia di area tertentu."), paket(1000, "  ")],
      162
    );
    expect(campuranExactDanKosong.kecepatanTertinggiMbps).toBe(1000);
    expect(campuranExactDanKosong.kecepatanTertinggiAreaTertentu).toBe(false);
  });

  it.each([
    "Tersedia terbatas di wilayah pilihan.",
    "Khusus pelanggan apartemen tertentu.",
    "Syarat dan ketentuan berlaku.",
    "Hubungi Sales untuk ketersediaan.",
  ])(
    "harus menyembunyikan kecepatan tertinggi ketika catatan paket tercepat tidak exact %s",
    (catatanPublik) => {
      const hasil = hitungRingkasanHero(
        [
          {
            kecepatanMbps: 750,
            kecepatanBoosterMbps: null,
            hargaBulananIdr: 650000,
            hargaTermasukPpn: false,
            benefit: [],
            catatanPublik: null,
          },
          {
            kecepatanMbps: 1000,
            kecepatanBoosterMbps: null,
            hargaBulananIdr: 850000,
            hargaTermasukPpn: false,
            benefit: [],
            catatanPublik,
          },
        ],
        162
      );

      expect(hasil.kecepatanTertinggiMbps).toBeNull();
      expect(hasil.kecepatanTertinggiAreaTertentu).toBe(false);
    }
  );

  it.each([
    ["Hanya tersedia di area tertentu.", "Tersedia terbatas di wilayah pilihan."],
    [null, "Syarat dan ketentuan berlaku."],
    ["", "Khusus pelanggan apartemen tertentu."],
  ])(
    "harus menyembunyikan kecepatan tertinggi ketika campuran paket tercepat %s dan %s",
    (catatanPertama, catatanKedua) => {
      const paket = (catatanPublik: string | null) => ({
        kecepatanMbps: 1000,
        kecepatanBoosterMbps: null,
        hargaBulananIdr: 850000,
        hargaTermasukPpn: false,
        benefit: [],
        catatanPublik,
      });
      const hasil = hitungRingkasanHero([paket(catatanPertama), paket(catatanKedua)], 162);

      expect(hasil.kecepatanTertinggiMbps).toBeNull();
      expect(hasil.kecepatanTertinggiAreaTertentu).toBe(false);
    }
  );

  it("harus memformat Gbps dengan koma desimal id-ID", () => {
    expect(formatKecepatanHero(1500)).toBe("1,5 Gbps");
    expect(formatKecepatanHero(1000)).toBe("1 Gbps");
    expect(formatKecepatanHero(750)).toBe("750 Mbps");
  });

  it("harus menerima benefit exact ternormalisasi dari seed ketika kapitalisasi dan spasi berbeda", () => {
    const hasil = hitungRingkasanHero(
      [
        {
          kecepatanMbps: 500,
          kecepatanBoosterMbps: null,
          hargaBulananIdr: 500000,
          hargaTermasukPpn: false,
          benefit: [
            "  INTERNET   UNLIMITED   Tanpa FUP. ",
            "Gratis Instalasi Rp500.000",
            "DL&UL 1:1 up to 500 Mbps",
          ],
        },
        {
          kecepatanMbps: 1000,
          kecepatanBoosterMbps: null,
          hargaBulananIdr: 850000,
          hargaTermasukPpn: false,
          benefit: ["Internet UNLIMITED Tanpa FUP", "Gratis Instalasi", "DL & UL 1:1 up to 1 Gbps"],
        },
      ],
      162
    );

    expect(hasil.klaim).toEqual([
      "Internet Only unlimited tanpa FUP",
      "Internet Only kecepatan simetris 1:1",
    ]);
    expect(hasil.instalasiGratis).toBe(true);
  });

  it.each([
    [1000, "DL & UL 1:1 up to 500 Mbps"],
    [1500, "DL & UL 1:1 up to 1 Gbps"],
    [750, "DL & UL 1:1 up to 0,5 Gbps"],
  ])(
    "harus menolak klaim simetris ketika batas up to lebih rendah dari kecepatan dasar %s",
    (kecepatanMbps, benefitSimetris) => {
      const hasil = hitungRingkasanHero(
        [
          {
            kecepatanMbps,
            kecepatanBoosterMbps: null,
            hargaBulananIdr: 850000,
            hargaTermasukPpn: false,
            benefit: ["Internet UNLIMITED Tanpa FUP", benefitSimetris],
          },
        ],
        162
      );

      expect(hasil.klaim).toEqual(["Internet Only unlimited tanpa FUP"]);
    }
  );

  it("harus menolak klaim simetris ketika satu paket batasnya lebih rendah", () => {
    const hasil = hitungRingkasanHero(
      [
        {
          kecepatanMbps: 500,
          kecepatanBoosterMbps: null,
          hargaBulananIdr: 500000,
          hargaTermasukPpn: false,
          benefit: ["DL & UL 1:1 up to 500 Mbps"],
        },
        {
          kecepatanMbps: 1000,
          kecepatanBoosterMbps: null,
          hargaBulananIdr: 850000,
          hargaTermasukPpn: false,
          benefit: ["DL & UL 1:1 up to 750 Mbps"],
        },
      ],
      162
    );

    expect(hasil.klaim).toEqual([]);
  });

  it("harus menerima klaim simetris ketika batas up to sama atau lebih tinggi", () => {
    const hasil = hitungRingkasanHero(
      [
        {
          kecepatanMbps: 750,
          kecepatanBoosterMbps: null,
          hargaBulananIdr: 650000,
          hargaTermasukPpn: false,
          benefit: ["DL & UL 1:1 up to 750 Mbps"],
        },
        {
          kecepatanMbps: 1000,
          kecepatanBoosterMbps: null,
          hargaBulananIdr: 850000,
          hargaTermasukPpn: false,
          benefit: ["DL & UL 1:1 up to 1,5 Gbps"],
        },
      ],
      162
    );

    expect(hasil.klaim).toEqual(["Internet Only kecepatan simetris 1:1"]);
  });

  it.each([
    [
      "Tidak unlimited",
      "Bukan tanpa FUP",
      "DL & UL 1:1 tidak tersedia",
      "Gratis instalasi tidak berlaku",
    ],
    [
      "Unlimited tanpa FUP untuk pelanggan tertentu",
      "Tanpa FUP bila memenuhi syarat",
      "DL & UL 1:1 hanya di area tertentu",
      "Gratis instalasi jika berlangganan 12 bulan",
    ],
    [
      "Kuota unlimited dengan FUP",
      "Internet tanpa FUP tambahan",
      "Kecepatan DL & UL 1:1 tidak simetris",
      "Biaya gratis instalasi Rp500.000",
    ],
  ])(
    "harus menolak klaim ketika benefit negasi atau bersyarat %s",
    (benefitUnlimited, benefitFup, benefitSimetris, benefitInstalasi) => {
      const hasil = hitungRingkasanHero(
        [
          {
            kecepatanMbps: 150,
            kecepatanBoosterMbps: null,
            hargaBulananIdr: 250000,
            hargaTermasukPpn: false,
            benefit: [benefitUnlimited, benefitFup, benefitSimetris, benefitInstalasi],
          },
        ],
        162
      );

      expect(hasil.klaim).toEqual([]);
      expect(hasil.instalasiGratis).toBe(false);
    }
  );
});

describe("jangkauan hero fail-closed", () => {
  it("harus null ketika baris statistik nasional hilang", async () => {
    mockGetDb.mockReturnValue(buatDbPalsu({ statistik_area: [] }).db);

    await expect(ambilTotalKotaKabupatenHero()).resolves.toBeNull();
    expect(hitungRingkasanHero([], null).totalKotaKabupaten).toBeNull();
  });

  it("harus null ketika hanya ada baris statistik kode lain", async () => {
    mockGetDb.mockReturnValue(
      buatDbPalsu({
        statistik_area: [{ kode: "regional", kota: 1, kabupaten: 2, totalKotaKabupaten: 999 }],
      }).db
    );

    await expect(ambilTotalKotaKabupatenHero()).resolves.toBeNull();
  });

  it("harus mengambil baris nasional ketika baris kode lain ada lebih dulu", async () => {
    mockGetDb.mockReturnValue(
      buatDbPalsu({
        statistik_area: [
          { kode: "regional", kota: 1, kabupaten: 2, totalKotaKabupaten: 999 },
          { kode: "nasional", kota: 64, kabupaten: 98, totalKotaKabupaten: 162 },
        ],
      }).db
    );

    await expect(ambilTotalKotaKabupatenHero()).resolves.toBe(162);
  });
});
