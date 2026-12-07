import { describe, expect, it } from "vitest";
import {
  evaluasiCakupanLokasi,
  type KecamatanPublik,
  type KotaPublik,
  type PaketPublik,
  type ProvinsiPublik,
} from "@/lib/katalog/cakupan-lokasi";

const daftarProvinsi: ProvinsiPublik[] = [
  { id: "prov-dki", slug: "dki-jakarta", nama: "DKI Jakarta", urutan: 1, wilayahAir: false },
  { id: "prov-sumut", slug: "sumatera-utara", nama: "Sumatera Utara", urutan: 2, wilayahAir: true },
  {
    id: "prov-ntt",
    slug: "nusa-tenggara-timur",
    nama: "Nusa Tenggara Timur",
    urutan: 3,
    wilayahAir: true,
  },
  { id: "prov-papua", slug: "papua", nama: "Papua", urutan: 4, wilayahAir: false },
];

const daftarKota: KotaPublik[] = [
  {
    id: "kota-jaksel",
    slug: "jakarta-selatan",
    nama: "Jakarta Selatan",
    jenis: "Kota",
    provinsiId: "prov-dki",
    terjangkau: true,
  },
  {
    id: "kota-medan",
    slug: "medan",
    nama: "Medan",
    jenis: "Kota",
    provinsiId: "prov-sumut",
    terjangkau: true,
  },
  {
    id: "kota-kupang",
    slug: "kupang",
    nama: "Kupang",
    jenis: "Kota",
    provinsiId: "prov-ntt",
    terjangkau: false,
  },
  {
    id: "kota-jayapura",
    slug: "jayapura",
    nama: "Jayapura",
    jenis: "Kota",
    provinsiId: "prov-papua",
    terjangkau: false,
  },
];

const daftarKecamatan: KecamatanPublik[] = [
  {
    id: "kec-kebayoran-baru",
    slug: "kebayoran-baru",
    nama: "Kebayoran Baru",
    kotaId: "kota-jaksel",
  },
];

const daftarPaket: PaketPublik[] = [
  {
    id: "pkt-fiber",
    slug: "jet-20-internet-only",
    nama: "Jet 20",
    kategori: "internet_only",
    subTab: null,
    kecepatanMbps: 20,
    kecepatanBoosterMbps: null,
    hargaBulananIdr: 205000,
    hargaTermasukPpn: false,
    hargaCoretIdr: null,
    idealPerangkat: "1-3 perangkat",
    maksPerangkat: 3,
    addonGratis: [],
    labelUnggulan: null,
    benefit: ["Unlimited Kuota"],
    catatanPublik: null,
    sudahTerbit: true,
    sumberSekunder: false,
  },
  {
    id: "pkt-air",
    slug: "air-prime-100",
    nama: "Air Prime 100",
    kategori: "myrepublic_air",
    subTab: null,
    kecepatanMbps: 100,
    kecepatanBoosterMbps: null,
    hargaBulananIdr: 249000,
    hargaTermasukPpn: false,
    hargaCoretIdr: null,
    idealPerangkat: "1-7 perangkat",
    maksPerangkat: 7,
    addonGratis: [],
    labelUnggulan: null,
    benefit: ["Tanpa Tarik Kabel"],
    catatanPublik: null,
    sudahTerbit: true,
    sumberSekunder: false,
  },
  {
    id: "pkt-business",
    slug: "sme-prime-150",
    nama: "SME Prime 150",
    kategori: "business",
    subTab: null,
    kecepatanMbps: 150,
    kecepatanBoosterMbps: null,
    hargaBulananIdr: 550000,
    hargaTermasukPpn: false,
    hargaCoretIdr: null,
    idealPerangkat: "Kantor",
    maksPerangkat: 20,
    addonGratis: [],
    labelUnggulan: null,
    benefit: ["IP Static"],
    catatanPublik: null,
    sudahTerbit: true,
    sumberSekunder: false,
  },
  {
    id: "pkt-draf",
    slug: "draf-value-50",
    nama: "Draf Value 50",
    kategori: "internet_only",
    subTab: null,
    kecepatanMbps: 50,
    kecepatanBoosterMbps: null,
    hargaBulananIdr: 250000,
    hargaTermasukPpn: false,
    hargaCoretIdr: null,
    idealPerangkat: "1-5 perangkat",
    maksPerangkat: 5,
    addonGratis: [],
    labelUnggulan: null,
    benefit: ["Unlimited"],
    catatanPublik: null,
    sudahTerbit: false,
    sumberSekunder: false,
  },
];

describe("evaluasiCakupanLokasi", () => {
  it("harus mengembalikan status terjangkau dengan paket Fiber tanpa myrepublic_air dan business ketika kota terjangkau dan bukan wilayah Air", () => {
    const hasil = evaluasiCakupanLokasi(
      "Jakarta Selatan",
      daftarKota,
      daftarProvinsi,
      daftarKecamatan,
      daftarPaket
    );

    expect(hasil.status).toBe("terjangkau");
    expect(hasil.kotaCocok?.slug).toBe("jakarta-selatan");
    expect(hasil.daftarPaket.map((item) => item.slug)).toEqual(["jet-20-internet-only"]);
  });

  it("harus mengembalikan status terjangkau dengan paket Fiber dan myrepublic_air ketika kota terjangkau di wilayah Air", () => {
    const hasil = evaluasiCakupanLokasi(
      "Medan",
      daftarKota,
      daftarProvinsi,
      daftarKecamatan,
      daftarPaket
    );

    expect(hasil.status).toBe("terjangkau");
    expect(hasil.kotaCocok?.slug).toBe("medan");
    expect(hasil.daftarPaket.map((item) => item.slug)).toEqual([
      "jet-20-internet-only",
      "air-prime-100",
    ]);
  });

  it("harus mengembalikan status belum_terjangkau_air dan hanya paket myrepublic_air ketika kota belum terjangkau namun berada di wilayah Air", () => {
    const hasil = evaluasiCakupanLokasi(
      "Kupang",
      daftarKota,
      daftarProvinsi,
      daftarKecamatan,
      daftarPaket
    );

    expect(hasil.status).toBe("belum_terjangkau_air");
    expect(hasil.pesan).toBe("Lokasi belum terjangkau jaringan Fiber");
    expect(hasil.daftarPaket.map((item) => item.slug)).toEqual(["air-prime-100"]);
  });

  it("harus mengembalikan status belum_terjangkau dan daftar paket kosong ketika kota belum terjangkau dan bukan wilayah Air", () => {
    const hasil = evaluasiCakupanLokasi(
      "Jayapura",
      daftarKota,
      daftarProvinsi,
      daftarKecamatan,
      daftarPaket
    );

    expect(hasil.status).toBe("belum_terjangkau");
    expect(hasil.pesan).toBe("Lokasi belum terjangkau jaringan Fiber");
    expect(hasil.daftarPaket).toEqual([]);
  });

  it("harus mengembalikan status tidak_ditemukan dan daftar paket kosong ketika lokasi tidak terdaftar", () => {
    const hasil = evaluasiCakupanLokasi(
      "Kota Atlantis",
      daftarKota,
      daftarProvinsi,
      daftarKecamatan,
      daftarPaket
    );

    expect(hasil.status).toBe("tidak_ditemukan");
    expect(hasil.pesan).toBe("Lokasi tidak ditemukan / belum terdaftar");
    expect(hasil.kotaCocok).toBeNull();
    expect(hasil.provinsiCocok).toBeNull();
    expect(hasil.daftarPaket).toEqual([]);
  });

  it("harus mencocokkan kota induk dan status terjangkau ketika kueri merupakan nama kecamatan terdaftar", () => {
    const hasil = evaluasiCakupanLokasi(
      "Kebayoran Baru",
      daftarKota,
      daftarProvinsi,
      daftarKecamatan,
      daftarPaket
    );

    expect(hasil.status).toBe("terjangkau");
    expect(hasil.kotaCocok?.slug).toBe("jakarta-selatan");
    expect(hasil.provinsiCocok?.slug).toBe("dki-jakarta");
  });

  it("harus mengecualikan paket draf yang belum terbit dari semua hasil cakupan lokasi", () => {
    const hasil = evaluasiCakupanLokasi(
      "Medan",
      daftarKota,
      daftarProvinsi,
      daftarKecamatan,
      daftarPaket
    );

    expect(hasil.daftarPaket.some((item) => item.slug === "draf-value-50")).toBe(false);
    expect(hasil.daftarPaket.every((item) => item.sudahTerbit)).toBe(true);
  });
});
