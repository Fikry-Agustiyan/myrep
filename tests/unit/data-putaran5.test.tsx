import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import { KartuPromo } from "@/components/kartu-promo/kartu-promo";
import { DaftarPromo } from "@/components/promo/daftar-promo";
import {
  gambarLokalCadangan,
  gambarPromoPublik,
  isBannerBerandaDicabut,
} from "@/lib/katalog/gambar-resmi";
import {
  ambilRincianHargaTampil,
  buatTautanWaPaket,
  hitungRingkasanAddonDanTagihan,
  type PaketPublik,
  type PromoPublik,
} from "@/lib/katalog/tipe-katalog";
import { isPromoTayangPublik } from "@/lib/validasi/promo";
import { buatPesanWaUmum, buatTautanWaUmum } from "@/lib/whatsapp/buat-tautan-wa";

const promoBelum: PromoPublik = {
  id: "belum",
  slug: "bebas-buffering-400-mbps",
  nama: "Promo 400 Mbps",
  periode: "1–31 Jan 2027",
  periodeMulai: "2027-01-01",
  periodeSelesai: "2027-01-31",
  catatanPublik: null,
  deskripsi: "Deskripsi dari CMS tanpa harga karangan.",
  gambarUrl: null,
};

const paketSekunder: PaketPublik = {
  id: "bisnis",
  slug: "business-100",
  nama: "Business 100",
  kategori: "business",
  subTab: null,
  kecepatanMbps: 100,
  kecepatanBoosterMbps: null,
  hargaBulananIdr: 300000,
  hargaTermasukPpn: false,
  hargaCoretIdr: null,
  idealPerangkat: null,
  maksPerangkat: null,
  addonGratis: [],
  labelUnggulan: null,
  benefit: [],
  catatanPublik: null,
  sudahTerbit: true,
  sumberSekunder: true,
};

describe("data putaran 5", () => {
  afterEach(cleanup);

  it("promo belum dimulai di daftar berlabel Belum Dimulai tanpa CTA Ambil dan tanpa harga hardcode slug", () => {
    render(
      <DaftarPromo
        daftarPromo={[promoBelum]}
        nomorWaSales="6281234567890"
        tanggalHariIni="2026-12-25"
      />
    );
    expect(screen.getAllByText("Belum Dimulai").length).toBeGreaterThan(0);
    expect(screen.queryByRole("link", { name: /Ambil promo/ })).toBeNull();
    expect(screen.getByText(/Deskripsi dari CMS/)).toBeTruthy();
    expect(screen.queryByText(/Rp333\.000/)).toBeNull();
  });

  it("kartu promo slug android memakai deskripsi CMS tanpa harga hardcode", () => {
    render(
      <KartuPromo
        promo={{
          ...promoBelum,
          slug: "android-entertainment-box-85-ribu",
          nama: "Android Entertainment Box",
          deskripsi: "Syarat dari CMS.",
        }}
        nomorWaSales="6281234567890"
        statusPromo="aktif"
      />
    );
    expect(screen.getByText("Syarat dari CMS.")).toBeTruthy();
    expect(screen.queryByText(/Rp94\.350/)).toBeNull();
  });

  it("artwork CMS baru dihormati, mismatch dikenal tetap disembunyikan", () => {
    expect(
      gambarPromoPublik(
        "android-entertainment-box-85-ribu",
        "Android Box",
        "https://cdn.example.com/android-baru.jpg"
      )
    ).toContain("android-baru.jpg");
    expect(
      gambarPromoPublik(
        "gaspol-11-11-gratis-speed-booster",
        "Gaspol",
        "https://sapi.myrepublic.net.id/uploads/Web_Banner_FIN_02_e74831f2f1.jpg"
      )
    ).toBeNull();
    expect(
      isBannerBerandaDicabut({
        slug: "promo-400",
        judul: "Promo 400 Mbps",
        alt: "Promo 400 Mbps",
        gambarUrl: "https://cdn.example.com/banner-400-baru.jpg",
        tautanTujuan: "/promo/bebas-buffering-400-mbps",
      })
    ).toBe(false);
  });

  it("pesan pembuka umum dan nama kontak dipakai CTA umum", () => {
    expect(
      buatPesanWaUmum(
        { namaKontak: "Tim Sales Jakarta", pesanPembukaUmum: "Halo, ini pembuka CMS." },
        "Halo Sales MyRepublic, saya ingin bertanya.",
        "Saya ingin menanyakan ketersediaan layanan MyRepublic."
      )
    ).toBe("Halo, ini pembuka CMS. Saya ingin menanyakan ketersediaan layanan MyRepublic.");
    expect(
      buatPesanWaUmum(
        { namaKontak: "Tim Sales Jakarta", pesanPembukaUmum: "  " },
        "Halo Sales MyRepublic, saya ingin bertanya."
      )
    ).toBe("Halo Tim Sales Jakarta, saya ingin bertanya.");
    const tautan = buatTautanWaUmum(
      {
        nomorWa: "6281234567890",
        namaKontak: "Tim Sales Jakarta",
        pesanPembukaUmum: "Halo, ini pembuka CMS.",
      },
      "Halo Sales MyRepublic, saya ingin bertanya."
    );
    expect(decodeURIComponent(tautan ?? "")).toContain("Halo, ini pembuka CMS.");
  });

  it("artwork eksternal yang gagal jatuh ke berkas lokal", () => {
    expect(gambarLokalCadangan("/images/ott/vidio.webp")).toBe("/images/ott/vidio.webp");
    const { container } = render(
      <GambarKonten
        gambarUrl="/images/ott/vidio.webp"
        alt="Vidio"
        judul="Vidio"
        kategori="ott"
        labelKategori="OTT"
      />
    );
    const gambar = container.querySelector("img");
    expect(gambar?.getAttribute("src")).toContain("myrepublic.co.id");
    if (gambar) fireEvent.error(gambar);
    expect(container.querySelector("img")?.getAttribute("src")).toBe("/images/ott/vidio.webp");
  });

  it("sumber sekunder menghormati flag hargaTermasukPpn", () => {
    const belum = ambilRincianHargaTampil(paketSekunder, "termasuk");
    expect(belum.hargaTampil).toBe(333000);
    expect(belum.totalTermasukPpnIdr).toBe(333000);
    expect(belum.hargaDasarIdr).toBe(300000);
    expect(belum.labelPpn).toContain("Harga termasuk PPN 11%");
    const modeSebelum = ambilRincianHargaTampil(paketSekunder, "sebelum");
    expect(modeSebelum.hargaTampil).toBe(300000);
    expect(modeSebelum.labelPpn).toContain("Belum termasuk PPN 11%");

    const termasuk = ambilRincianHargaTampil(
      { ...paketSekunder, hargaTermasukPpn: true },
      "termasuk"
    );
    expect(termasuk.hargaTampil).toBe(300000);
    expect(termasuk.hargaDasarIdr).toBeNull();

    const tautan = buatTautanWaPaket(paketSekunder, "sebelum", "6281234567890");
    expect(decodeURIComponent(tautan ?? "")).toContain("belum termasuk PPN 11%");

    const ringkasan = hitungRingkasanAddonDanTagihan(paketSekunder, [], [], []);
    expect(ringkasan.hasilEstimasi?.total).toBe(333000);
    expect(ringkasan.hasilEstimasi?.subtotal).toBe(300000);
  });

  it("banner tautan promo berakhir dan belum dimulai tidak layak tampil", () => {
    expect(isPromoTayangPublik("2026-12-01", "2026-12-31", "2026-12-25")).toBe(true);
    expect(isPromoTayangPublik("2026-11-01", "2026-11-30", "2026-12-25")).toBe(false);
    expect(isPromoTayangPublik("2027-01-01", "2027-01-31", "2026-12-25")).toBe(false);
    expect(isPromoTayangPublik(null, null, "2026-12-25")).toBe(true);
  });
});
