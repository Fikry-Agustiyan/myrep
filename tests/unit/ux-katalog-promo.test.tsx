import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { KatalogPaketInteraktif } from "@/components/paket/katalog-paket-interaktif";
import { DaftarPromo } from "@/components/promo/daftar-promo";
import {
  ambilLabelBiayaInstalasi,
  formatBenefitPublik,
  rapikanJawabanFaqPublik,
  type PaketPublik,
  type PromoPublik,
} from "@/lib/katalog/tipe-katalog";
import {
  buatBarisKelayakanPromo,
  formatSisaHariPromo,
  urutkanPromoCalonDulu,
} from "@/lib/validasi/promo";

const paketNexus: PaketPublik = {
  id: "nexus",
  slug: "nexus-internet-only",
  nama: "Nexus",
  kategori: "internet_only",
  subTab: null,
  kecepatanMbps: 300,
  kecepatanBoosterMbps: null,
  hargaBulananIdr: 300000,
  hargaTermasukPpn: false,
  hargaCoretIdr: null,
  idealPerangkat: "1-12 device",
  maksPerangkat: 12,
  addonGratis: [],
  labelUnggulan: null,
  benefit: ["Internet UNLIMITED Tanpa FUP", "Include ONT/Modem", "Gratis Instalasi Rp500.000"],
  catatanPublik: null,
  sudahTerbit: true,
  sumberSekunder: false,
};

const paketNeo: PaketPublik = {
  ...paketNexus,
  id: "neo",
  slug: "neo-internet-only",
  nama: "Neo",
  kecepatanMbps: 100,
  hargaBulananIdr: null,
  idealPerangkat: null,
  maksPerangkat: null,
};

const promoCalon: PromoPublik = {
  id: "calon",
  slug: "promo-calon",
  nama: "Promo Bonus 1 Bulan",
  periode: "12–31 Des 2026",
  periodeMulai: "2026-12-12",
  periodeSelesai: "2026-12-31",
  catatanPublik: "Gratis tagihan bulan ke-4.",
  deskripsi:
    "Kecepatan hingga 400 Mbps Rp300.000/bulan. Berlaku untuk pelanggan baru mulai paket Nexus 300 Mbps. Tidak dapat digabungkan dengan promo lain.",
  gambarUrl: null,
};

const promoLama: PromoPublik = {
  ...promoCalon,
  id: "lama",
  slug: "promo-lama",
  nama: "Android Entertainment Box cuma 85 Ribu/Bulan",
  catatanPublik: "Khusus pelanggan yang sudah berlangganan.",
  deskripsi: "Khusus yang sudah berlangganan. Harga Rp85.000 per bulan.",
};

describe("bundle UX katalog dan promo", () => {
  afterEach(cleanup);

  it("baris kelayakan promo hanya memakai data promo", () => {
    expect(buatBarisKelayakanPromo(promoCalon)).toBe(
      "Untuk calon pelanggan, mulai paket Nexus 300 Mbps, boost hingga 400 Mbps dari paket dasar Nexus 300 Mbps, tidak dapat digabungkan dengan promo atau diskon lain, harga Rp300.000 per bulan. Syarat lengkap dikonfirmasi Sales."
    );
    expect(buatBarisKelayakanPromo(promoLama)).toBe(
      "Untuk pelanggan yang sudah berlangganan, harga Rp85.000 per bulan, ketentuan penggabungan dengan promo lain belum tercantum."
    );
    expect(
      buatBarisKelayakanPromo({
        nama: "Bebas Buffering 400 Mbps",
        deskripsi: "Internet hingga 400 Mbps hanya Rp300.000 per bulan.",
        catatanPublik: null,
      })
    ).toBe(
      "Kecepatan hingga 400 Mbps, harga Rp300.000 per bulan, ketentuan penggabungan dengan promo lain belum tercantum."
    );
  });

  it("baris kelayakan sembilan promo seed tidak menghilangkan syarat material", () => {
    const seed = JSON.parse(
      readFileSync(resolve(process.cwd(), "data/seed-data.json"), "utf8")
    ) as {
      promo: { nama: string; deskripsi: string; catatan_publik: string | null }[];
    };
    expect(seed.promo).toHaveLength(9);
    const barisRingkas = seed.promo.map((promo) =>
      buatBarisKelayakanPromo({
        nama: promo.nama,
        deskripsi: promo.deskripsi,
        catatanPublik: promo.catatan_publik,
      })
    );
    expect(barisRingkas.join(" ")).not.toContain("PPN");
    expect(
      seed.promo.map((promo) =>
        buatBarisKelayakanPromo(
          {
            nama: promo.nama,
            deskripsi: promo.deskripsi,
            catatanPublik: promo.catatan_publik,
          },
          "detail"
        )
      )
    ).toEqual([
      "Untuk paket Fiber, boost Velo 150 ke 300 Mbps selama 6 bulan, Nexus 300 ke 400 Mbps selama 6 bulan, Neo 100 ke 200 Mbps selama 6 bulan, MyGamer 250 ke 350 Mbps selama 3 bulan, Promo Tematik 18 bulan tambah Rp10.000 di tagihan bulan pertama, ketentuan penggabungan dengan promo lain belum tercantum. Syarat lengkap dikonfirmasi Sales.",
      "Kecepatan hingga 400 Mbps, harga Rp300.000 per bulan belum termasuk PPN 11%, ketentuan penggabungan dengan promo lain belum tercantum.",
      "Untuk pelanggan yang sudah berlangganan, harga Rp85.000 per bulan belum termasuk PPN 11%, ketentuan penggabungan dengan promo lain belum tercantum.",
      "Untuk calon pelanggan, gratis Vidio Lite, ketentuan penggabungan dengan promo lain belum tercantum.",
      "Untuk paket MyRepublic Air, 7 kali pembayaran pertama hanya cicilan modem Rp121.429 per periode tanpa biaya layanan internet, lalu modem menjadi milik pelanggan, cicilan modem belum termasuk PPN, ketentuan penggabungan dengan promo lain belum tercantum. Syarat lengkap dikonfirmasi Sales.",
      "Untuk calon pelanggan, mulai paket Nexus 300 Mbps, boost hingga 400 Mbps dari paket dasar Nexus 300 Mbps, gratis tagihan bulan ke-4 bila membayar tepat waktu 3 bulan berturut-turut dan tidak terkena suspend, Combo TV tetap membayar sewa STB Rp85.000/bulan belum termasuk PPN pada bulan ke-4, ketentuan penggabungan dengan promo lain belum tercantum. Syarat lengkap dikonfirmasi Sales.",
      "Untuk calon pelanggan, mulai paket Neo 100 Mbps, boost hingga 400 Mbps dari paket dasar Neo 100 Mbps, Combo TV tetap membayar sewa STB Rp85.000/bulan belum termasuk PPN 11% pada bulan ke-2, tidak dapat digabungkan dengan promo atau diskon lain, kecuali ada ketentuan khusus dari perusahaan. Syarat lengkap dikonfirmasi Sales.",
      "Untuk calon pelanggan, boost Nexus 300 Mbps hingga 450 Mbps, Prime 500 ke 600 Mbps, dengan pembayaran di muka, hanya mencakup biaya internet, di luar add-on Combo TV, STB, dan OTT, gratis instalasi Rp500.000, harga belum termasuk PPN 11%, ketentuan penggabungan dengan promo lain belum tercantum, tidak berlaku bersama promo gratis speed upgrade bulanan. Syarat lengkap dikonfirmasi Sales.",
      "Untuk calon pelanggan, boost Prime 500 ke 600 Mbps, dengan pembayaran di muka, hanya mencakup biaya internet, di luar add-on, gratis instalasi Rp500.000, harga belum termasuk PPN 11%, ketentuan penggabungan dengan promo lain belum tercantum, tidak berlaku bersama promo gratis speed upgrade bulanan. Syarat lengkap dikonfirmasi Sales.",
    ]);
  });

  it("sisa hari promo dihitung dari periode nyata", () => {
    expect(formatSisaHariPromo("2026-12-31", "2026-12-28")).toBe("Sisa 3 hari");
    expect(formatSisaHariPromo("2026-12-31", "2026-12-31")).toBe("Berakhir hari ini");
    expect(formatSisaHariPromo("2026-12-31", "2027-01-01")).toBeNull();
    expect(formatSisaHariPromo(null, "2026-12-28")).toBeNull();
  });

  it("promo calon pelanggan tampil sebelum pelanggan lama", () => {
    expect(urutkanPromoCalonDulu([promoLama, promoCalon]).map((promo) => promo.id)).toEqual([
      "calon",
      "lama",
    ]);
    render(
      <DaftarPromo
        daftarPromo={[promoLama, promoCalon]}
        nomorWaSales="6281234567890"
        tanggalHariIni="2026-12-28"
      />
    );
    const judul = screen.getAllByRole("heading").map((elemen) => elemen.textContent);
    expect(judul[0]).toContain("Promo Bonus 1 Bulan");
    expect(screen.getByText(/Untuk calon pelanggan/)).toBeTruthy();
  });

  it("copy benefit dan FAQ tidak terbaca dobel PPN", () => {
    expect(formatBenefitPublik("Gratis Instalasi Rp500.000")).toBe(
      "Instalasi gratis (senilai Rp500.000)"
    );
    expect(formatBenefitPublik("Include ONT/Modem")).toBe("ONT/modem termasuk paket");
    expect(
      rapikanJawabanFaqPublik("Biaya berlangganan paket utama dan pajak 11%. Lanjut.")
    ).toContain("sudah termasuk PPN 11%, jadi tidak ditambah pajak lagi");
    expect(ambilLabelBiayaInstalasi(paketNexus)).toBe("Gratis (senilai Rp500.000)");
    expect(ambilLabelBiayaInstalasi({ benefit: ["Biaya Instalasi Rp1.000.000"] })).toBe(
      "Rp1.000.000"
    );
  });

  it("chip kategori berjumlah, panduan aktivitas, badge seimbang, dan estimator terhubung kartu", () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[paketNeo, paketNexus]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={[]}
        nomorWaSales="6281234567890"
      />
    );
    expect(screen.getByRole("button", { name: /Semua Rumah \(2\)/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Internet Only \(2\)/ })).toBeTruthy();
    expect(screen.getByText("Paling seimbang")).toBeTruthy();
    expect(screen.getByText(/Cocok untuk pemakaian ringan/)).toBeTruthy();
    expect(
      screen.getAllByText(/Instalasi gratis \(senilai Rp500\.000\)/).length
    ).toBeGreaterThanOrEqual(1);

    const kartuNeo = screen
      .getByRole("heading", { name: /^Neo / })
      .closest("article") as HTMLElement;
    fireEvent.click(within(kartuNeo).getByRole("button", { name: "Hitung di Estimator" }));
    expect(within(kartuNeo).getByRole("button", { name: "Terpilih di Estimator" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Keluarga & streaming/ }));
    expect(screen.queryByRole("heading", { name: /^Neo / })).toBeNull();
    expect(screen.getByRole("heading", { name: /^Nexus / })).toBeTruthy();

    const kartuNexus = screen
      .getByRole("heading", { name: /^Nexus / })
      .closest("article") as HTMLElement;
    fireEvent.click(within(kartuNexus).getByRole("button", { name: "Hitung di Estimator" }));
    expect(within(kartuNexus).getByRole("button", { name: "Terpilih di Estimator" })).toBeTruthy();
    const ringkasan = screen.getByRole("heading", { name: "Rincian Tagihan" })
      .parentElement as HTMLElement;
    expect(ringkasan.textContent).toContain(
      "Biaya instalasi (sekali bayar, di luar total bulanan)"
    );
    expect(ringkasan.textContent).toContain("Gratis (senilai Rp500.000)");
    expect(ringkasan.textContent).toContain("Biaya administrasi");
    const tautanWa = within(ringkasan).getByRole("link", {
      name: "Kirim Rincian via WhatsApp",
    });
    const pesanWa = decodeURIComponent(tautanWa.getAttribute("href") ?? "");
    expect(pesanWa).toContain("Rincian dari estimator:");
    expect(pesanWa).toContain("Total/bulan termasuk PPN 11%: Rp333.000");
    expect(pesanWa).toContain("Biaya instalasi (sekali bayar): Gratis (senilai Rp500.000)");
    expect(pesanWa).not.toContain("status PPN biaya instalasi belum tercantum");
  });

  it("pesan WA estimator memuat durasi add-on gratis dan peringatan setelah masa gratis", () => {
    render(
      <KatalogPaketInteraktif
        daftarPaket={[
          {
            ...paketNexus,
            benefit: [...paketNexus.benefit, "FREE 12 BULAN Vidio Platinum"],
          },
        ]}
        daftarAddonPerangkat={[]}
        daftarAddonOtt={[
          {
            id: "vidio-platinum",
            slug: "vidio-platinum",
            nama: "Vidio Platinum",
            hargaBulananIdr: 35000,
            hargaCoretIdr: null,
            hargaTermasukPpn: false,
          },
        ]}
        nomorWaSales="6281234567890"
      />
    );
    const ringkasan = screen.getByRole("heading", { name: "Rincian Tagihan" })
      .parentElement as HTMLElement;
    expect(ringkasan.textContent).toContain(
      "Setelah masa gratis berakhir, biaya add-on dikonfirmasi Sales."
    );
    const pesanWa = decodeURIComponent(
      within(ringkasan)
        .getByRole("link", { name: "Kirim Rincian via WhatsApp" })
        .getAttribute("href") ?? ""
    );
    expect(pesanWa).toContain("Vidio Platinum: Rp0 (gratis 12 bulan, sudah termasuk paket)");
    expect(pesanWa).toContain(
      "add-on gratis berlaku selama durasi di atas; setelah masa gratis berakhir, biaya add-on mohon dikonfirmasi Sales."
    );
  });
});
