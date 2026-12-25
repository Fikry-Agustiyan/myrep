import { describe, expect, it } from "vitest";
import {
  formatKecepatan,
  formatRupiah,
  hitungDiskonPersen,
  hitungEstimasiTagihan,
  hitungHargaDenganPpn,
} from "@/lib/validasi/harga-dan-ppn";
import { type PaketKuisMasukan, rekomendasiPaketKuis } from "@/lib/validasi/kuis-paket";
import {
  ambilStatusPromo,
  ambilTanggalHariIniJakarta,
  bersihkanPromoPublik,
  formatPeriodePromoPublik,
  formatRingkasanStatusPromo,
  isPromoAktif,
  isTeksPublikPromoAman,
} from "@/lib/validasi/promo";

describe("Helper harga dan PPN", () => {
  it("harus memformat nominal menjadi Rupiah tanpa spasi ketika nominal diberikan (F34)", () => {
    expect(formatRupiah(250000)).toBe("Rp250.000");
    expect(formatRupiah(277500)).toBe("Rp277.500");
    expect(formatRupiah(0)).toBe("Rp0");
  });

  it("harus memformat 1000 Mbps menjadi 1 Gbps dan selainnya menjadi Mbps (F34)", () => {
    expect(formatKecepatan(1000)).toBe("1 Gbps");
    expect(formatKecepatan(150)).toBe("150 Mbps");
  });

  it("harus menghitung PPN 11 persen pada harga belum termasuk PPN sesuai angka F34-C1", () => {
    expect(hitungHargaDenganPpn(250000, false)).toBe(277500);
    expect(hitungHargaDenganPpn(300000, false)).toBe(333000);
    expect(hitungHargaDenganPpn(500000, false)).toBe(555000);
    expect(hitungHargaDenganPpn(650000, false)).toBe(721500);
    expect(hitungHargaDenganPpn(850000, false)).toBe(943500);
    expect(hitungHargaDenganPpn(85000, false)).toBe(94350);
  });

  it("harus mempertahankan harga asli ketika hargaTermasukPpn bernilai true (F34-C1)", () => {
    expect(hitungHargaDenganPpn(315240, true)).toBe(315240);
  });

  it("harus menghitung persentase diskon dinamis ketika harga coret lebih besar dari harga bulanan (F10-C2)", () => {
    expect(hitungDiskonPersen(150000, 175000)).toBe(14);
    expect(hitungDiskonPersen(150000, null)).toBeNull();
    expect(hitungDiskonPersen(150000, 150000)).toBeNull();
  });

  it("harus menghitung subtotal, PPN 11 persen, dan total saat Velo 250000 ditambah add-on 85000 (F34-C2)", () => {
    const hasil = hitungEstimasiTagihan(
      {
        kategori: "internet_only",
        hargaBulananIdr: 250000,
        hargaTermasukPpn: false,
        addonGratis: [],
      },
      [
        {
          slug: "android-entertainment-box",
          hargaBulananIdr: 85000,
          hargaTermasukPpn: false,
        },
      ]
    );
    expect(hasil.subtotal).toBe(335000);
    expect(hasil.ppn).toBe(36850);
    expect(hasil.total).toBe(371850);
    expect(hasil.labelPeriode).toBe("Total/bulan");
  });

  it("harus mendeteksi dan tidak menghitung ulang add-on gratis berdasarkan slug paket.addonGratis (F34-C2)", () => {
    const hasil = hitungEstimasiTagihan(
      {
        kategori: "mygamer",
        hargaBulananIdr: 400000,
        hargaTermasukPpn: false,
        addonGratis: ["ip-public-static"],
      },
      [
        { slug: "ip-public-static", hargaBulananIdr: 50000, hargaTermasukPpn: false },
        { slug: "vidio-platinum", hargaBulananIdr: 35000, hargaTermasukPpn: false },
      ]
    );
    expect(hasil.subtotal).toBe(435000);
    expect(hasil.ppn).toBe(47850);
    expect(hasil.total).toBe(482850);
    expect(hasil.slugAddonGratisTerdeteksi).toEqual(["ip-public-static"]);
  });

  it("harus memakai label Total/30 hari untuk kategori myrepublic_air dan tidak mengenakan PPN ganda (F34-C2)", () => {
    const hasilAir = hitungEstimasiTagihan(
      {
        kategori: "myrepublic_air",
        hargaBulananIdr: 100000,
        hargaTermasukPpn: false,
        addonGratis: [],
      },
      []
    );
    const hasilCampur = hitungEstimasiTagihan(
      {
        kategori: "business",
        hargaBulananIdr: 315240,
        hargaTermasukPpn: true,
        addonGratis: [],
      },
      [{ slug: "ip-public-static", hargaBulananIdr: 50000, hargaTermasukPpn: false }]
    );
    expect(hasilAir.labelPeriode).toBe("Total/30 hari");
    expect(hasilCampur.subtotal).toBe(334000);
    expect(hasilCampur.ppn).toBe(36740);
    expect(hasilCampur.total).toBe(370740);
  });
});

describe("Helper promo Asia/Jakarta", () => {
  it("harus memformat tanggal hari ini dalam zona waktu Asia/Jakarta (F36-C1)", () => {
    const tanggalUtc = new Date("2026-12-07T18:00:00.000Z");
    expect(ambilTanggalHariIniJakarta(tanggalUtc)).toBe("2026-12-08");
  });

  it("harus menentukan status promo dari tanggal terstruktur Asia/Jakarta tanpa menganggap periode kosong aktif (F36-C1)", () => {
    expect(isPromoAktif("2026-12-01", "2026-12-31", "2026-12-07")).toBe(true);
    expect(isPromoAktif(null, "2026-12-07", "2026-12-07")).toBe(true);
    expect(ambilStatusPromo(null, "2026-11-30", "2026-12-07")).toBe("berakhir");
    expect(ambilStatusPromo("2027-01-01", "2027-01-31", "2026-12-07")).toBe("belum_dimulai");
    expect(ambilStatusPromo(null, null, "2026-12-07")).toBe("periode_belum_tercantum");
    expect(isPromoAktif(null, null, "2026-12-07")).toBe(false);
  });

  it("harus menghitung ringkasan status promo terbit termasuk cek periode ketika label admin dirender", () => {
    const daftarPromoTerbit = [
      ...Array.from({ length: 7 }, () => ({
        periodeMulai: "2026-12-01",
        periodeSelesai: "2026-12-31",
      })),
      { periodeMulai: null, periodeSelesai: null },
      { periodeMulai: "2027-01-01", periodeSelesai: "2027-01-31" },
      { periodeMulai: "2026-11-01", periodeSelesai: "2026-11-30" },
    ];
    expect(formatRingkasanStatusPromo(daftarPromoTerbit, "2026-12-07")).toBe(
      "7 aktif, 1 cek periode, 1 belum mulai, 1 berakhir, 8 tayang publik"
    );
    expect(formatRingkasanStatusPromo([], "2026-12-07")).toBe(
      "0 aktif, 0 cek periode, 0 belum mulai, 0 berakhir, 0 tayang publik"
    );
  });

  it("harus memformat periode publik bersih dan menyembunyikan teks internal data lama ketika render promo", () => {
    expect(formatPeriodePromoPublik("2026-12-12", "2026-12-31")).toBe("12–31 Des 2026");
    expect(formatPeriodePromoPublik("2026-08-06", "2026-12-31")).toBe("6 Agt–31 Des 2026");
    expect(formatPeriodePromoPublik(null, null)).toBe("Periode belum tercantum");
    expect(formatPeriodePromoPublik(null, null, "Selama persediaan masih ada")).toBe(
      "Selama persediaan masih ada"
    );
    expect(formatPeriodePromoPublik("2026-12-01", null, "Mulai Desember 2026")).toBe(
      "Mulai Desember 2026"
    );
    expect(formatPeriodePromoPublik(null, "2026-12-31", "Sampai akhir Desember 2026")).toBe(
      "Sampai akhir Desember 2026"
    );
    expect(formatPeriodePromoPublik(null, null, "Tidak tercantum di hasil pencarian")).toBe(
      "Periode belum tercantum"
    );
    expect(
      formatPeriodePromoPublik(
        "2026-10-01",
        "2026-11-30",
        "GASPOL 1 Okt 2026, ada selisih tanggal dan dicatat apa adanya"
      )
    ).toBe("Sampai 30 Nov 2026");
    expect(
      bersihkanPromoPublik({
        nama: "Promo Pelanggan Baru",
        periode: "Selama persediaan masih ada",
        periodeMulai: null,
        periodeSelesai: null,
        catatanPublik: "Khusus pelanggan baru.",
        deskripsi: "Promo untuk pelanggan baru.",
      }).periode
    ).toBe("Selama persediaan masih ada");
    expect(
      bersihkanPromoPublik({
        nama: "Catatan audit internal",
        periode: "Ada selisih tanggal dan dicatat apa adanya",
        periodeMulai: "2026-10-01",
        periodeSelesai: "2026-11-30",
        catatanPublik: "Pendaftaran 1 Okt-30 Nov 2026.",
        deskripsi: "Catatan audit internal",
      })
    ).toEqual({
      nama: "Promo MyRepublic",
      periode: "Sampai 30 Nov 2026",
      periodeMulai: "2026-10-01",
      periodeSelesai: "2026-11-30",
      catatanPublik: null,
      deskripsi: "Detail promo dapat dikonfirmasi kepada Sales MyRepublic.",
    });
    const promoGaspolLegacy = bersihkanPromoPublik({
      nama: "GASPOL 11.11 - Gratis Speed Booster",
      periode:
        "10-30 Nov 2026 (info promo), S&K menyebut pendaftaran 1-31 Okt 2026, ada selisih tanggal di halaman asli dan dicatat apa adanya",
      periodeMulai: "2026-10-01",
      periodeSelesai: "2026-11-30",
      catatanPublik:
        "Gratis Speed Booster selama 11 bulan untuk paket Fiber. Pendaftaran 1 Okt-30 Nov 2026.",
      deskripsi: "Gratis Speed Booster untuk paket Fiber.",
    });
    expect(promoGaspolLegacy.periode).toBe("Sampai 30 Nov 2026");
    expect(promoGaspolLegacy.catatanPublik).toBe(
      "Gratis Speed Booster selama 11 bulan untuk paket Fiber."
    );
    expect(promoGaspolLegacy.catatanPublik).not.toContain("1 Okt");
    expect(
      bersihkanPromoPublik({
        nama: "Promo Angka Bertitik",
        periode:
          "10-30 Nov 2026 (info promo), S&K menyebut pendaftaran 1-31 Okt 2026, ada selisih tanggal di halaman asli dan dicatat apa adanya",
        periodeMulai: "2026-10-01",
        periodeSelesai: "2026-11-30",
        catatanPublik:
          "Harga Rp121.429 per bulan. Pendaftaran 1 Okt s.d. 30 Nov 2026. Promo 11.11 tetap berlaku s.d. akhir Desember.",
        deskripsi: "Promo dengan angka bertitik.",
      }).catatanPublik
    ).toBe("Harga Rp121.429 per bulan. Promo 11.11 tetap berlaku s.d. akhir Desember.");
    expect(
      bersihkanPromoPublik({
        nama: "Promo Periode Sah",
        periode: "1 Okt-30 Nov 2026",
        periodeMulai: "2026-10-01",
        periodeSelesai: "2026-11-30",
        catatanPublik: "Pendaftaran 1 Okt-30 Nov 2026.",
        deskripsi: "Promo dengan periode sah.",
      }).catatanPublik
    ).toBe("Pendaftaran 1 Okt-30 Nov 2026.");
    for (const deskripsiLegacy of [
      "Kartu promo di halaman /promo, kategori Paket.",
      "Partnership, khusus calon pelanggan.",
    ]) {
      expect(
        bersihkanPromoPublik({
          nama: "Promo Legacy",
          periode: "6 Agt-31 Des 2026",
          periodeMulai: "2026-08-06",
          periodeSelesai: "2026-12-31",
          catatanPublik: "Syarat promo lama.",
          deskripsi: deskripsiLegacy,
        })
      ).toMatchObject({
        catatanPublik: "Syarat promo lama.",
        deskripsi: "Detail promo dapat dikonfirmasi kepada Sales MyRepublic.",
      });
    }
    expect(
      bersihkanPromoPublik({
        nama: "Gratis Vidio Lite",
        periode: "1 Feb-31 Des 2026",
        periodeMulai: "2026-02-01",
        periodeSelesai: "2026-12-31",
        catatanPublik: "Khusus calon pelanggan.",
        deskripsi: "Partnership dengan Vidio untuk calon pelanggan.",
      }).deskripsi
    ).toBe("Partnership dengan Vidio untuk calon pelanggan.");
  });

  it("harus meloloskan teks publik sah dan tetap menangkap frasa internal legacy ketika memvalidasi promo", () => {
    for (const teksSah of [
      "Audit keamanan jaringan untuk pelanggan baru.",
      "DOM Entertainment untuk keluarga.",
      "Lihat promo di halaman /promo untuk detailnya.",
      "Hasil pencarian tercepat untuk cek lokasi.",
    ]) {
      expect(isTeksPublikPromoAman(teksSah)).toBe(true);
    }
    for (const teksLegacy of [
      "Catatan audit internal",
      "URL gambar promo ini tidak tampil di DOM /promo yang diperiksa",
      "Tidak tercantum tanggal akhir di hasil pencarian",
      "Sumber dari hasil pencarian myrepublic.co.id",
      "Kartu promo di halaman /promo, kategori Paket.",
      "Ada selisih tanggal di halaman asli dan dicatat apa adanya",
    ]) {
      expect(isTeksPublikPromoAman(teksLegacy)).toBe(false);
    }
    expect(
      bersihkanPromoPublik({
        nama: "Promo Audit Keamanan",
        periode: "Mulai Desember 2026",
        periodeMulai: "2026-12-01",
        periodeSelesai: null,
        catatanPublik: "Catatan audit internal",
        deskripsi: "Audit keamanan dari DOM Entertainment, lihat promo di halaman /promo.",
      })
    ).toMatchObject({
      nama: "Promo Audit Keamanan",
      catatanPublik: null,
      deskripsi: "Audit keamanan dari DOM Entertainment, lihat promo di halaman /promo.",
    });
    expect(formatPeriodePromoPublik("2026-12-01", null, "Tidak tercantum di hasil pencarian")).toBe(
      "Mulai 1 Des 2026"
    );
  });
});

describe("Helper kuis rekomendasi paket", () => {
  const paketPalsu: PaketKuisMasukan[] = [
    {
      slug: "paket-velo-streaming-star",
      nama: "Velo",
      kategori: "internet_streaming",
      subTab: "Star Movie",
      kecepatanMbps: 150,
      hargaBulananIdr: 315000,
      hargaTermasukPpn: false,
      maksPerangkat: 8,
      sudahTerbit: true,
      sumberSekunder: false,
    },
    {
      slug: "paket-nexus-streaming-star",
      nama: "Nexus",
      kategori: "internet_streaming",
      subTab: "Star Movie",
      kecepatanMbps: 300,
      hargaBulananIdr: 365000,
      hargaTermasukPpn: false,
      maksPerangkat: 12,
      sudahTerbit: true,
      sumberSekunder: false,
    },
    {
      slug: "paket-velo-tv",
      nama: "Velo TV",
      kategori: "internet_tv",
      subTab: null,
      kecepatanMbps: 150,
      hargaBulananIdr: 335000,
      hargaTermasukPpn: false,
      maksPerangkat: null,
      sudahTerbit: true,
      sumberSekunder: false,
    },
    {
      slug: "paket-nexus-tv",
      nama: "Nexus TV",
      kategori: "internet_tv",
      subTab: null,
      kecepatanMbps: 300,
      hargaBulananIdr: 385000,
      hargaTermasukPpn: false,
      maksPerangkat: null,
      sudahTerbit: true,
      sumberSekunder: false,
    },
    {
      slug: "paket-bisnis-wfh",
      nama: "Business 100",
      kategori: "business",
      subTab: null,
      kecepatanMbps: 100,
      hargaBulananIdr: 300000,
      hargaTermasukPpn: true,
      maksPerangkat: null,
      sudahTerbit: true,
      sumberSekunder: true,
    },
    {
      slug: "paket-draf-streaming",
      nama: "Draft Streaming",
      kategori: "internet_streaming",
      subTab: null,
      kecepatanMbps: 500,
      hargaBulananIdr: 300000,
      hargaTermasukPpn: false,
      maksPerangkat: null,
      sudahTerbit: false,
      sumberSekunder: false,
    },
    {
      slug: "paket-tanpa-harga",
      nama: "Neo",
      kategori: "internet_only",
      subTab: null,
      kecepatanMbps: 100,
      hargaBulananIdr: null,
      hargaTermasukPpn: false,
      maksPerangkat: null,
      sudahTerbit: true,
      sumberSekunder: false,
    },
  ];

  it("harus mengembalikan maksimal 3 rekomendasi terurut kecepatan tertinggi lalu harga terendah ketika streaming anggaran 400000 (F35-C1)", () => {
    const hasil = rekomendasiPaketKuis(paketPalsu, {
      jumlahPerangkat: 2,
      aktivitas: "streaming",
      anggaranMaksIdr: 400000,
    });
    expect(hasil.map((item) => item.paket.slug)).toEqual([
      "paket-nexus-streaming-star",
      "paket-nexus-tv",
      "paket-velo-streaming-star",
    ]);
    expect(hasil[0]?.estimasiDenganPpnIdr).toBe(405150);
    expect(hasil[0]?.alasan).toContain("300 Mbps");
    expect(hasil[0]?.alasan).toContain("Rp365.000");
  });

  it("harus mengecualikan paket business dan sumber sekunder pada aktivitas wfh (F35-C1)", () => {
    const hasil = rekomendasiPaketKuis(paketPalsu, {
      jumlahPerangkat: 4,
      aktivitas: "wfh",
      anggaranMaksIdr: 500000,
    });
    expect(hasil).toHaveLength(0);
  });

  it("harus mengembalikan daftar kosong ketika tidak ada paket dalam anggaran (F35-C1)", () => {
    const hasil = rekomendasiPaketKuis(paketPalsu, {
      jumlahPerangkat: 2,
      aktivitas: "streaming",
      anggaranMaksIdr: 50000,
    });
    expect(hasil).toEqual([]);
  });
});
