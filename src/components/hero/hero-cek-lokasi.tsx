"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { CheckCircle2, MapPin } from "lucide-react";
import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import type {
  HasilCakupanLokasi,
  KontakSalesPublik,
  PaketPublik,
} from "@/lib/katalog/cakupan-lokasi";
import { KODE_ERROR, buatResponsError, type ResponsError } from "@/lib/validasi/kode-error";
import { formatKecepatanHero, type RingkasanHero } from "@/lib/katalog/ringkasan-hero";
import { formatRupiah } from "@/lib/validasi/harga-dan-ppn";
import styles from "./hero-cek-lokasi.module.css";

export interface PropsHeroCekLokasi {
  kontakSales: KontakSalesPublik;
  ringkasan: RingkasanHero;
}

const KOTA_POPULER = ["Jakarta Selatan", "Bandung", "Surabaya", "Batam"];

function pilihPaketPratinjauHero(hasil: HasilCakupanLokasi): PaketPublik[] {
  if (hasil.status !== "terjangkau") {
    return hasil.daftarPaket;
  }

  const dipilih: PaketPublik[] = [];
  const sudahId = new Set<string>();

  const tambahPaket = (item: PaketPublik) => {
    if (sudahId.has(item.id) || dipilih.length >= 8) {
      return false;
    }
    sudahId.add(item.id);
    dipilih.push(item);
    return true;
  };

  let hitungInternetOnly = 0;
  for (const item of hasil.daftarPaket) {
    if (item.kategori === "internet_only" && hitungInternetOnly < 6) {
      if (tambahPaket(item)) {
        hitungInternetOnly += 1;
      }
    }
  }

  let hitungAir = 0;
  for (const item of hasil.daftarPaket) {
    if (item.kategori === "myrepublic_air" && hitungAir < 2) {
      if (tambahPaket(item)) {
        hitungAir += 1;
      }
    }
  }

  for (const item of hasil.daftarPaket) {
    if (dipilih.length >= 8) {
      break;
    }
    tambahPaket(item);
  }

  return dipilih;
}

export function HeroCekLokasi({ kontakSales, ringkasan }: PropsHeroCekLokasi) {
  const [lokasi, setLokasi] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [error, setError] = useState<ResponsError | null>(null);
  const [hasil, setHasil] = useState<HasilCakupanLokasi | null>(null);

  async function jalankanPencarian(kueri: string) {
    const bersih = kueri.trim();
    if (!bersih) {
      setError(buatResponsError(KODE_ERROR.LOKASI_WAJIB_DIISI));
      setHasil(null);
      return;
    }

    setError(null);
    setMemuat(true);

    try {
      const respons = await fetch(`/api/cek-lokasi?q=${encodeURIComponent(bersih)}`, {
        cache: "no-store",
      });
      const data = await respons.json();
      if (!respons.ok) {
        setError(data as ResponsError);
        setHasil(null);
        return;
      }
      setHasil(data as HasilCakupanLokasi);
    } catch {
      setError(buatResponsError(KODE_ERROR.KESALAHAN_SERVER));
      setHasil(null);
    } finally {
      setMemuat(false);
    }
  }

  function tanganiSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void jalankanPencarian(lokasi);
  }

  function pilihKotaPopuler(namaKota: string) {
    setLokasi(namaKota);
    void jalankanPencarian(namaKota);
  }

  const paketDitampilkan = hasil ? pilihPaketPratinjauHero(hasil) : [];

  const hargaTampil = ringkasan.hargaMulaiIdr !== null && ringkasan.hargaMulaiTermasukPpn !== null;

  return (
    <section aria-labelledby="judul-hero-utama" className={styles["hero"]}>
      <div className={styles["wadah-hero"]}>
        <div className={styles["kolom-utama"]}>
          <p className={styles["pembuka"]}>Paket Internet Only MyRepublic</p>
          <h1 id="judul-hero-utama" className={styles["judul-hero"]}>
            Satu rumah, semua terhubung.
          </h1>
          <p className={styles["subjudul"]}>
            Cek jangkauan daerahmu berdasarkan kota atau kecamatan, lalu pilih paket untuk kebutuhan
            rumahmu.
          </p>

          <form onSubmit={tanganiSubmit} noValidate className={styles["form-lokasi"]}>
            <label htmlFor="lokasi-hero" className={styles["label-lokasi"]}>
              Kota atau kecamatan
            </label>
            <div className={styles["baris-form-lokasi"]}>
              <input
                id="lokasi-hero"
                type="text"
                value={lokasi}
                onChange={(event) => {
                  setLokasi(event.target.value);
                  if (error) {
                    setError(null);
                  }
                }}
                placeholder="Mis. Jakarta Selatan"
                className={styles["input-lokasi"]}
              />
              <button type="submit" disabled={memuat} className={styles["tombol-cek"]}>
                <MapPin size={18} aria-hidden="true" />
                <span>{memuat ? "Memeriksa..." : "Cek Jangkauan Lokasi"}</span>
              </button>
            </div>
          </form>

          {error ? (
            <div role="alert" className={styles["pesan-error"]}>
              <span>{error.pesan}</span>
            </div>
          ) : null}

          <div role="group" className={styles["wadah-chips"]} aria-label="Kota populer">
            {KOTA_POPULER.map((namaKota) => (
              <button
                key={namaKota}
                type="button"
                onClick={() => pilihKotaPopuler(namaKota)}
                className={styles["chip-kota"]}
              >
                {namaKota}
              </button>
            ))}
          </div>

          {ringkasan.klaim.length > 0 ? (
            <ul className={styles["daftar-klaim"]}>
              {ringkasan.klaim.map((klaim) => (
                <li key={klaim} className={styles["item-klaim"]}>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>{klaim}</span>
                </li>
              ))}
            </ul>
          ) : null}

          <Link href="/paket" className={styles["tautan-lihat-paket"]}>
            Lihat paket
          </Link>
        </div>

        {ringkasan.kecepatanTertinggiMbps !== null ||
        hargaTampil ||
        ringkasan.totalKotaKabupaten !== null ||
        ringkasan.instalasiGratis ? (
          <aside aria-label="Ringkasan paket Internet Only" className={styles["panel-rumah"]}>
            <p className={styles["panel-judul"]}>Ringkasan Internet Only</p>
            {ringkasan.kecepatanTertinggiMbps !== null ? (
              <>
                <p className={styles["angka-kecepatan"]}>
                  {formatKecepatanHero(ringkasan.kecepatanTertinggiMbps)}
                </p>
                <p className={styles["panel-teks"]}>
                  kecepatan dasar tertinggi paket Internet Only saat ini
                  {ringkasan.kecepatanTertinggiAreaTertentu ? " di area tertentu" : ""}
                </p>
              </>
            ) : null}
            {hargaTampil || ringkasan.totalKotaKabupaten !== null || ringkasan.instalasiGratis ? (
              <dl className={styles["daftar-fakta"]}>
                {hargaTampil ? (
                  <div className={styles["baris-fakta"]}>
                    <dt>Harga Internet Only mulai</dt>
                    <dd>
                      {formatRupiah(ringkasan.hargaMulaiIdr as number)}
                      <span className={styles["fakta-kecil"]}>
                        /bulan
                        {ringkasan.hargaMulaiTermasukPpn ? " termasuk PPN" : " sebelum PPN"}
                      </span>
                    </dd>
                  </div>
                ) : null}
                {ringkasan.totalKotaKabupaten !== null ? (
                  <div className={styles["baris-fakta"]}>
                    <dt>Jangkauan MyRepublic</dt>
                    <dd>
                      {new Intl.NumberFormat("id-ID").format(ringkasan.totalKotaKabupaten)}{" "}
                      kota/kabupaten
                    </dd>
                  </div>
                ) : null}
                {ringkasan.instalasiGratis ? (
                  <div className={styles["baris-fakta"]}>
                    <dt>Instalasi</dt>
                    <dd>Gratis untuk paket Internet Only</dd>
                  </div>
                ) : null}
              </dl>
            ) : null}
          </aside>
        ) : null}
      </div>

      {memuat ? (
        <div className={styles["section-hasil"]} aria-live="polite">
          <div className={styles["wadah-hasil"]}>
            <div className={styles["kartu-status-hasil"]}>
              <p className={styles["pesan-status"]}>
                Memeriksa ketersediaan jaringan di lokasi Anda...
              </p>
            </div>
          </div>
        </div>
      ) : hasil ? (
        <div className={styles["section-hasil"]} aria-live="polite">
          <div className={styles["wadah-hasil"]}>
            <div className={styles["kartu-status-hasil"]}>
              <p className={styles["pesan-status"]}>{hasil.pesan}</p>
              {hasil.kotaCocok ? (
                <p className={styles["subteks-status"]}>
                  Hasil pencarian untuk: {hasil.kotaCocok.nama}
                  {hasil.provinsiCocok ? `, ${hasil.provinsiCocok.nama}` : ""}
                </p>
              ) : (
                <p className={styles["subteks-status"]}>Pencarian: {hasil.kueri}</p>
              )}

              {hasil.status === "terjangkau" && hasil.daftarPaket.length > 0 ? (
                <>
                  <p className={styles["subteks-status"]}>
                    Tersedia {hasil.daftarPaket.length} paket di lokasi Anda (menampilkan{" "}
                    {paketDitampilkan.length} paket pilihan).
                  </p>
                  {hasil.daftarPaket.length > paketDitampilkan.length ? (
                    <Link href="/paket" className={styles["tombol-hubungi-sales"]}>
                      Lihat Semua Paket
                    </Link>
                  ) : null}
                </>
              ) : null}

              {hasil.status === "belum_terjangkau_air" ||
              hasil.status === "belum_terjangkau" ||
              hasil.status === "tidak_ditemukan" ? (
                <Link
                  href={`/daftar?mode=hubungi-sales&lokasi=${encodeURIComponent(hasil.kueri)}`}
                  className={styles["tombol-hubungi-sales"]}
                >
                  Hubungi Sales
                </Link>
              ) : null}
            </div>

            {(hasil.status === "terjangkau" || hasil.status === "belum_terjangkau_air") &&
            paketDitampilkan.length > 0 ? (
              <>
                <h2 className="sr-only">Rekomendasi Paket di Lokasi Anda</h2>
                <div className={styles["grid-hasil-paket"]}>
                  {paketDitampilkan.map((paket) => (
                    <KartuPaket
                      key={paket.id}
                      paket={paket}
                      nomorWaSales={kontakSales.nomorWa}
                      tampilkanSublabelKategori
                    />
                  ))}
                </div>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
