import type { Metadata } from "next";
import { metadataSeo } from "@/lib/seo";
import Link from "next/link";
import { ArrowDown, Building2, Info, MessageCircle } from "lucide-react";
import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import { StripPenghargaan } from "@/components/penghargaan/strip-penghargaan";
import { ambilKontakSalesAktif, ambilPaketTerbit } from "@/lib/katalog/ambil-konten-terbit";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import { ambilLabelBiayaInstalasi, type PaketPublik } from "@/lib/katalog/tipe-katalog";
import { formatKecepatan } from "@/lib/validasi/harga-dan-ppn";
import styles from "./bisnis-page.module.css";
import { CtaWa } from "@/components/whatsapp/cta-wa";

export const metadata: Metadata = metadataSeo("/bisnis", {
  title: "MyRepublic Business — Internet Bisnis | MyRepublic",
  description:
    "Informasi layanan internet bisnis MyRepublic yang terintegrasi bersama Moratelindo beserta harga resmi paket Business dan kontak Sales Business.",
});

function nilaiBenefit(daftar: PaketPublik[], pola: RegExp, cadangan: string): string {
  for (const paket of daftar) {
    const cocok = paket.benefit.find((item) => pola.test(item));
    if (cocok) {
      return cocok;
    }
  }
  return cadangan;
}

export default async function BisnisPage() {
  const [daftarPaketBisnis, kontakSales] = await Promise.all([
    ambilPaketTerbit("business"),
    ambilKontakSalesAktif(),
  ]);

  const paketReguler = daftarPaketBisnis.filter((paket) => !/businesspro/i.test(paket.nama));
  const paketPro = daftarPaketBisnis.filter((paket) => /businesspro/i.test(paket.nama));
  const barisPerbandingan: ReadonlyArray<readonly [string, string, string]> =
    paketReguler.length > 0 && paketPro.length > 0
      ? [
          [
            "Pilihan kecepatan",
            paketReguler.map((paket) => formatKecepatan(paket.kecepatanMbps)).join(", "),
            paketPro.map((paket) => formatKecepatan(paket.kecepatanMbps)).join(", "),
          ],
          [
            "Alamat IP",
            nilaiBenefit(paketReguler, /dynamic private ip/i, "Tanya Sales"),
            nilaiBenefit(paketPro, /ip public static/i, "Tanya Sales"),
          ],
          [
            "Perangkat termasuk",
            nilaiBenefit(paketReguler, /wi-fi router/i, "Tanya Sales"),
            nilaiBenefit(paketPro, /access point/i, "Tanya Sales"),
          ],
          [
            "Biaya instalasi (sekali bayar)",
            ambilLabelBiayaInstalasi(paketReguler[0]) ?? "Tanya Sales",
            ambilLabelBiayaInstalasi(paketPro[0]) ?? "Tanya Sales",
          ],
          [
            "ONT",
            nilaiBenefit(paketReguler, /ont/i, "Tanya Sales"),
            nilaiBenefit(paketPro, /ont/i, "Tanya Sales"),
          ],
          [
            "Dukungan",
            nilaiBenefit(paketReguler, /cs prioritas/i, "Tanya Sales"),
            nilaiBenefit(paketPro, /cs prioritas/i, "Tanya Sales"),
          ],
        ]
      : [];

  const tautanWaBisnis = buatTautanWa(
    kontakSales.nomorWa,
    "Halo Sales Business MyRepublic, saya ingin mengonfirmasi penawaran resmi paket Business dan integrasi layanan Moratelindo."
  );

  return (
    <div className={styles["halaman-bisnis"]}>
      <header className={styles["header-halaman"]}>
        <div className={styles["wadah-header"]}>
          <nav aria-label="Breadcrumb">
            <ol className={styles["breadcrumb-daftar"]}>
              <li>
                <Link href="/" className={styles["tautan-breadcrumb"]}>
                  Beranda
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">Bisnis</li>
            </ol>
          </nav>

          <div className={styles["isi-hero"]}>
            <span className={styles["lencana-hero"]}>
              <Building2 size={15} aria-hidden="true" />
              <span>MyRepublic Business · Terintegrasi dengan Moratelindo</span>
            </span>

            <h1 className={styles["judul-halaman"]}>Solusi Internet MyRepublic Business</h1>
            <p className={styles["deskripsi-halaman"]}>
              Konektivitas untuk usaha dan korporasi yang kini terintegrasi bersama Moratelindo
              dengan dukungan CS prioritas 24 jam. Business reguler memakai Dynamic Private IP,
              sedangkan BusinessPro memakai 1 IP public static.
            </p>

            <div className={styles["baris-cta-hero"]}>
              <CtaWa
                href={tautanWaBisnis}
                target="_blank"
                rel="noopener noreferrer"
                className={styles["tombol-hero-primary"]}
              >
                <MessageCircle size={16} aria-hidden="true" />
                <span>Hubungi Sales Business</span>
              </CtaWa>
              <a href="#judul-katalog-bisnis" className={styles["tombol-hero-sekunder"]}>
                <span>Lihat Paket Business</span>
                <ArrowDown size={16} aria-hidden="true" />
              </a>
            </div>
          </div>

          <aside className={styles["ringkasan-pilihan"]} aria-label="Ringkasan pilihan Business">
            <h2 className={styles["judul-ringkasan"]}>Pilih sesuai kebutuhan</h2>
            <div className={styles["baris-ringkasan"]}>
              <strong>Business</strong>
              <span>
                Dynamic Private IP, instalasi{" "}
                {paketReguler[0]
                  ? (ambilLabelBiayaInstalasi(paketReguler[0]) ?? "tanya Sales").replace(
                      /^Gratis/,
                      "gratis"
                    )
                  : "tanya Sales"}
                .
              </span>
            </div>
            <div className={styles["baris-ringkasan"]}>
              <strong>BusinessPro</strong>
              <span>
                1 IP public static dan access point, instalasi{" "}
                {paketPro[0]
                  ? (ambilLabelBiayaInstalasi(paketPro[0]) ?? "tanya Sales").replace(
                      /^Gratis/,
                      "gratis"
                    )
                  : "tanya Sales"}
                .
              </span>
            </div>
            <p className={styles["catatan-ringkasan"]}>
              Keduanya didukung CS prioritas 24 jam. Kecepatan upload, kuota/FUP, SLA, dan kontrak
              minimum belum tercantum di halaman Business resmi, jadi konfirmasi ke Sales sebelum
              memilih.
            </p>
          </aside>
        </div>
      </header>

      <div className={styles["wadah-konten"]}>
        <section aria-labelledby="judul-katalog-bisnis" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-katalog-bisnis" className={styles["judul-section"]}>
              Harga Paket Business ({daftarPaketBisnis.length} Paket)
            </h2>
            <p className={styles["subjudul-section"]}>
              Tarif berikut ditampilkan termasuk PPN 11% dari harga resmi, dengan rincian harga
              dasar + PPN di tiap kartu, kecuali paket tanpa harga diterbitkan. Klik Langganan via
              WhatsApp pada masing-masing paket untuk pemesanan, atau Tanya via WhatsApp untuk paket
              tanpa harga diterbitkan.
            </p>
          </div>

          {barisPerbandingan.length > 0 ? (
            <div className={styles["wadah-tabel-perbandingan"]}>
              <table className={styles["tabel-perbandingan"]}>
                <caption>
                  Perbandingan Business dan BusinessPro. Pilih BusinessPro bila usaha Anda
                  membutuhkan IP public static yang alamatnya tetap; Business reguler memakai
                  Dynamic Private IP dengan instalasi gratis pada data paket. Tabel ini hanya memuat
                  aspek yang tercantum pada data paket resmi.
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Aspek</th>
                    <th scope="col">Business</th>
                    <th scope="col">BusinessPro</th>
                  </tr>
                </thead>
                <tbody>
                  {barisPerbandingan.map(([aspek, reguler, pro]) => (
                    <tr key={aspek}>
                      <th scope="row">{aspek}</th>
                      <td>{reguler}</td>
                      <td>{pro}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          <div className={styles["grid-bisnis"]}>
            {[...daftarPaketBisnis]
              .sort((a, b) => a.kecepatanMbps - b.kecepatanMbps)
              .map((paket) => (
                <KartuPaket
                  key={paket.id}
                  paket={paket}
                  nomorWaSales={kontakSales.nomorWa}
                  modePpn="termasuk"
                  tampilkanSublabelKategori
                />
              ))}
          </div>
        </section>
        <section
          aria-labelledby="judul-transparansi-bisnis"
          className={styles["panel-transparansi"]}
        >
          <div className={styles["kepala-transparansi"]}>
            <Info size={20} aria-hidden="true" />
            <h2 id="judul-transparansi-bisnis" className={styles["judul-transparansi"]}>
              Transparansi Sumber Data & Integrasi Moratelindo
            </h2>
          </div>

          <p className={styles["teks-transparansi"]}>
            MyRepublic for Business saat ini telah terintegrasi bersama Moratelindo untuk
            menghadirkan layanan korporasi yang lebih luas. Harga resmi Business 50, Business 100,
            Business 300, BusinessPro 150, dan BusinessPro 500 adalah harga dasar belum termasuk PPN
            11%; harga besar pada kartu di atas adalah total setelah ditambah PPN 11%, dengan
            rincian harga dasar + PPN di tiap kartu. Business 20 tidak diterbitkan harganya,
            sehingga ditampilkan &ldquo;Hubungi Sales untuk harga&rdquo; tanpa harga tampil, dengan
            tombol Tanya via WhatsApp.
          </p>
          <p className={styles["teks-transparansi"]}>
            Biaya instalasi BusinessPro Rp1.000.000 tercantum di halaman Business resmi tanpa
            keterangan status PPN, jadi status PPN-nya belum tercantum dan perlu dikonfirmasi. Mohon
            lakukan konfirmasi dan verifikasi penawaran resmi, biaya instalasi, SLA, kontrak
            minimum, serta ketersediaan area langsung melalui Sales Business MyRepublic sebelum
            melakukan pemesanan.
          </p>
        </section>
      </div>
      <StripPenghargaan />
    </div>
  );
}
