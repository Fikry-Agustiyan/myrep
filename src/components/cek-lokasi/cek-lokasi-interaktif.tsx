"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { MapPin, MessageCircle, Search } from "lucide-react";
import { PesanErrorField } from "@/components/formulir/elemen-formulir";
import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import {
  evaluasiCakupanLokasi,
  type HasilCakupanLokasi,
  type KecamatanPublik,
  type KontakSalesPublik,
  type KotaPublik,
  type PaketPublik,
  type ProvinsiPublik,
  type StatistikAreaPublik,
} from "@/lib/katalog/cakupan-lokasi";
import {
  KODE_ERROR,
  PESAN_ERROR,
  buatResponsError,
  type ResponsError,
} from "@/lib/validasi/kode-error";
import {
  normalisasiSlugLokasi,
  skemaQueryCekLokasi,
} from "@/lib/validasi/url-dan-formulir";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import styles from "./cek-lokasi-interaktif.module.css";

export interface PropsCekLokasiInteraktif {
  daftarProvinsi: ProvinsiPublik[];
  daftarKota: KotaPublik[];
  daftarKecamatan: KecamatanPublik[];
  daftarPaket: PaketPublik[];
  statistikArea: StatistikAreaPublik;
  kontakSales: KontakSalesPublik;
  qAwal?: string;
  provinsiAwal?: string;
  kotaAwal?: string;
}

const NILAI_LAINNYA = "__lainnya__";

function cariEntitasLokasiAwal<T extends { slug: string; nama: string }>(
  daftar: readonly T[],
  nilaiAwal?: string
): T | null {
  const bersih = nilaiAwal?.trim();
  if (!bersih) {
    return null;
  }
  const slugCari = normalisasiSlugLokasi(bersih);
  const kecil = bersih.toLowerCase();
  return (
    daftar.find(
      (item) => item.slug === slugCari || item.nama.toLowerCase() === kecil
    ) ?? null
  );
}

function validasiQueryLokasi(
  nilai: string
): { ok: true; data: string } | { ok: false; error: ResponsError } {
  const parsed = skemaQueryCekLokasi.safeParse(nilai);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }
  const kode =
    parsed.error.issues[0]?.message === PESAN_ERROR.LOKASI_TERLALU_PANJANG
      ? KODE_ERROR.LOKASI_TERLALU_PANJANG
      : KODE_ERROR.LOKASI_WAJIB_DIISI;
  return { ok: false, error: buatResponsError(kode) };
}

export function CekLokasiInteraktif({
  daftarProvinsi,
  daftarKota,
  daftarKecamatan,
  daftarPaket,
  statistikArea,
  kontakSales,
  qAwal = "",
  provinsiAwal = "",
  kotaAwal = "",
}: PropsCekLokasiInteraktif) {
  const kotaInit = cariEntitasLokasiAwal(daftarKota, kotaAwal);
  const provinsiInit =
    cariEntitasLokasiAwal(daftarProvinsi, provinsiAwal) ??
    (kotaInit
      ? daftarProvinsi.find((item) => item.id === kotaInit.provinsiId) ?? null
      : null);

  const [kueriCepat, setKueriCepat] = useState(qAwal);
  const [errorCariCepat, setErrorCariCepat] = useState<ResponsError | null>(null);
  const [memuatCepat, setMemuatCepat] = useState(false);

  const [provinsiId, setProvinsiId] = useState(provinsiInit?.id ?? "");
  const [kotaSelect, setKotaSelect] = useState(kotaInit?.id ?? "");
  const [kotaManual, setKotaManual] = useState("");
  const [kecamatanSelect, setKecamatanSelect] = useState("");
  const [alamatManual, setAlamatManual] = useState("");
  const [errorBerjenjang, setErrorBerjenjang] = useState<{
    provinsi?: ResponsError;
    kota?: ResponsError;
    kotaManual?: ResponsError;
  }>({});

  const [labelLokasiTampil, setLabelLokasiTampil] = useState(() => {
    if (qAwal.trim()) {
      return qAwal.trim();
    }
    if (kotaInit && provinsiInit) {
      return `${kotaInit.nama}, ${provinsiInit.nama}`;
    }
    return kotaInit?.nama ?? "";
  });

  const [hasil, setHasil] = useState<HasilCakupanLokasi | null>(() => {
    if (qAwal.trim()) {
      return evaluasiCakupanLokasi(
        qAwal,
        daftarKota,
        daftarProvinsi,
        daftarKecamatan,
        daftarPaket
      );
    }
    if (kotaInit) {
      return evaluasiCakupanLokasi(
        kotaInit.nama,
        daftarKota,
        daftarProvinsi,
        daftarKecamatan,
        daftarPaket
      );
    }
    return null;
  });

  const provinsiTerpilih = useMemo(
    () => daftarProvinsi.find((item) => item.id === provinsiId) ?? null,
    [daftarProvinsi, provinsiId]
  );

  const kotaDalamProvinsi = useMemo(() => {
    if (!provinsiId) {
      return [];
    }
    return daftarKota.filter((item) => item.provinsiId === provinsiId);
  }, [daftarKota, provinsiId]);

  const butuhInputKotaManual =
    Boolean(provinsiTerpilih) &&
    (kotaDalamProvinsi.length === 0 || kotaSelect === NILAI_LAINNYA);

  const kotaTerpilihDariDaftar = useMemo(() => {
    if (!kotaSelect || kotaSelect === NILAI_LAINNYA) {
      return null;
    }
    return kotaDalamProvinsi.find((item) => item.id === kotaSelect) ?? null;
  }, [kotaDalamProvinsi, kotaSelect]);

  const kecamatanDalamKota = useMemo(() => {
    if (!kotaTerpilihDariDaftar) {
      return [];
    }
    return daftarKecamatan.filter(
      (item) => item.kotaId === kotaTerpilihDariDaftar.id
    );
  }, [daftarKecamatan, kotaTerpilihDariDaftar]);

  const kotaSudahSiap =
    Boolean(kotaTerpilihDariDaftar) || butuhInputKotaManual;

  const tampilkanInputAlamatManual =
    kotaSudahSiap &&
    (kecamatanDalamKota.length === 0 ||
      kecamatanSelect === NILAI_LAINNYA ||
      butuhInputKotaManual);

  async function tanganiSubmitCepat(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const hasilValidasi = validasiQueryLokasi(kueriCepat);
    if (!hasilValidasi.ok) {
      setErrorCariCepat(hasilValidasi.error);
      return;
    }

    setErrorCariCepat(null);
    setMemuatCepat(true);
    setLabelLokasiTampil(hasilValidasi.data);

    let dataRespons: HasilCakupanLokasi | null = null;
    try {
      const respons = await fetch(
        `/api/cek-lokasi?q=${encodeURIComponent(hasilValidasi.data)}`,
        { cache: "no-store" }
      );
      if (respons.ok) {
        dataRespons = (await respons.json()) as HasilCakupanLokasi;
      } else if (respons.status === 400) {
        const err = (await respons.json()) as ResponsError;
        setErrorCariCepat(err);
        return;
      }
    } catch {
      dataRespons = null;
    } finally {
      setMemuatCepat(false);
    }

    setHasil(
      dataRespons ??
        evaluasiCakupanLokasi(
          hasilValidasi.data,
          daftarKota,
          daftarProvinsi,
          daftarKecamatan,
          daftarPaket
        )
    );
  }

  function tanganiUbahProvinsi(idBaru: string) {
    setProvinsiId(idBaru);
    setKotaSelect("");
    setKotaManual("");
    setKecamatanSelect("");
    setAlamatManual("");
    setErrorBerjenjang({});
  }

  function tanganiUbahKotaSelect(nilaiBaru: string) {
    setKotaSelect(nilaiBaru);
    setKotaManual("");
    setKecamatanSelect("");
    setAlamatManual("");
    setErrorBerjenjang((sebelum) => ({
      ...sebelum,
      kota: undefined,
      kotaManual: undefined,
    }));
  }

  function tanganiSubmitBerjenjang(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!provinsiTerpilih) {
      setErrorBerjenjang({
        provinsi: buatResponsError(KODE_ERROR.PROVINSI_WAJIB_DIPILIH),
      });
      return;
    }

    if (kotaDalamProvinsi.length > 0 && !kotaSelect) {
      setErrorBerjenjang({
        kota: buatResponsError(KODE_ERROR.KOTA_WAJIB_DIPILIH),
      });
      return;
    }

    let kueriEvaluasi = "";
    let lokasiRingkas = "";

    if (butuhInputKotaManual) {
      const hasilManual = validasiQueryLokasi(kotaManual);
      if (!hasilManual.ok) {
        setErrorBerjenjang({
          kotaManual: hasilManual.error,
        });
        return;
      }
      kueriEvaluasi = hasilManual.data;
      lokasiRingkas = alamatManual.trim()
        ? `${alamatManual.trim()}, ${hasilManual.data}, ${provinsiTerpilih.nama}`
        : `${hasilManual.data}, ${provinsiTerpilih.nama}`;
    } else if (kotaTerpilihDariDaftar) {
      const kecamatanCocok =
        kecamatanSelect && kecamatanSelect !== NILAI_LAINNYA
          ? kecamatanDalamKota.find((item) => item.id === kecamatanSelect) ?? null
          : null;

      if (kecamatanCocok) {
        kueriEvaluasi = kecamatanCocok.nama;
        lokasiRingkas = `${kecamatanCocok.nama}, ${kotaTerpilihDariDaftar.nama}, ${provinsiTerpilih.nama}`;
      } else {
        kueriEvaluasi = kotaTerpilihDariDaftar.nama;
        lokasiRingkas = alamatManual.trim()
          ? `${alamatManual.trim()}, ${kotaTerpilihDariDaftar.nama}, ${provinsiTerpilih.nama}`
          : `${kotaTerpilihDariDaftar.nama}, ${provinsiTerpilih.nama}`;
      }
    }

    setErrorBerjenjang({});
    setLabelLokasiTampil(lokasiRingkas || kueriEvaluasi);
    setHasil(
      evaluasiCakupanLokasi(
        kueriEvaluasi,
        daftarKota,
        daftarProvinsi,
        daftarKecamatan,
        daftarPaket
      )
    );
  }

  const teksLokasiUntukSales =
    labelLokasiTampil || hasil?.kotaCocok?.nama || hasil?.kueri || "";

  const tautanDaftarHubungiSales = `/daftar?mode=hubungi-sales${
    teksLokasiUntukSales
      ? `&lokasi=${encodeURIComponent(teksLokasiUntukSales)}`
      : ""
  }`;

  const tautanWaSales = buatTautanWa(
    kontakSales.nomorWa,
    teksLokasiUntukSales
      ? `Halo Sales MyRepublic Indonesia, saya ingin menanyakan ketersediaan jaringan dan paket internet di lokasi ${teksLokasiUntukSales}.`
      : kontakSales.pesanPembukaUmum
  );

  return (
    <div className={styles["wadah-utama"]}>
      <section aria-label="Statistik jangkauan nasional" className={styles["panel-statistik"]}>
        <div className={styles["kartu-statistik"]}>
          <span className={styles["label-statistik"]}>Jangkauan Kota & Kabupaten</span>
          <p className={styles["nilai-statistik"]}>
            {statistikArea.kota} kota dan {statistikArea.kabupaten} kabupaten, total{" "}
            {statistikArea.totalKotaKabupaten}
          </p>
        </div>
        <div className={styles["kartu-statistik"]}>
          <span className={styles["label-statistik"]}>Cakupan Administratif</span>
          <p className={styles["nilai-statistik"]}>
            {daftarProvinsi.length} provinsi
          </p>
        </div>
      </section>

      <div className={styles["grid-pencarian"]}>
        <section
          aria-labelledby="judul-pencarian-cepat"
          className={styles["kartu-form"]}
        >
          <h2 id="judul-pencarian-cepat" className={styles["judul-kartu"]}>
            Pencarian Cepat Kota atau Kecamatan
          </h2>
          <p className={styles["subjudul-kartu"]}>
            Ketik langsung nama kota, kabupaten, atau kecamatan tempat tinggal Anda.
          </p>

          <form noValidate onSubmit={tanganiSubmitCepat} className={styles["form-vertikal"]}>
            <div className={styles["grup-field"]}>
              <label htmlFor="cari-lokasi-cepat" className={styles["label-field"]}>
                Kota / Kecamatan / Alamat
              </label>
              <div className={styles["baris-cari-cepat"]}>
                <input
                  id="cari-lokasi-cepat"
                  type="text"
                  maxLength={100}
                  value={kueriCepat}
                  onChange={(event) => {
                    setKueriCepat(event.target.value);
                    if (errorCariCepat) {
                      setErrorCariCepat(null);
                    }
                  }}
                  aria-invalid={Boolean(errorCariCepat)}
                  aria-describedby={errorCariCepat ? "error-cari-cepat" : undefined}
                  placeholder="Contoh: Jakarta Selatan, Medan, Kupang, atau Jayapura"
                  className={styles["input-teks"]}
                />
                <button
                  type="submit"
                  disabled={memuatCepat}
                  className={styles["tombol-utama"]}
                >
                  <Search size={18} aria-hidden="true" />
                  <span>{memuatCepat ? "Memeriksa..." : "Cek Lokasi"}</span>
                </button>
              </div>
              {errorCariCepat ? (
                <PesanErrorField id="error-cari-cepat" error={errorCariCepat} />
              ) : null}
            </div>
          </form>
        </section>

        <section
          aria-labelledby="judul-pemilihan-berjenjang"
          className={styles["kartu-form"]}
        >
          <h2 id="judul-pemilihan-berjenjang" className={styles["judul-kartu"]}>
            Pilih Provinsi, Kota, & Kecamatan
          </h2>
          <p className={styles["subjudul-kartu"]}>
            Pilih wilayah secara berjenjang untuk melihat status layanan Fiber maupun MyRepublic Air.
          </p>

          <form noValidate onSubmit={tanganiSubmitBerjenjang} className={styles["form-vertikal"]}>
            <div className={styles["grup-field"]}>
              <label htmlFor="pilih-provinsi" className={styles["label-field"]}>
                1. Provinsi ({daftarProvinsi.length} provinsi)
              </label>
              <select
                id="pilih-provinsi"
                value={provinsiId}
                onChange={(event) => tanganiUbahProvinsi(event.target.value)}
                aria-invalid={Boolean(errorBerjenjang.provinsi)}
                aria-describedby={
                  errorBerjenjang.provinsi ? "error-pilih-provinsi" : undefined
                }
                className={styles["select-wilayah"]}
              >
                <option value="">-- Pilih Provinsi --</option>
                {daftarProvinsi.map((provinsi) => (
                  <option key={provinsi.id} value={provinsi.id}>
                    {provinsi.nama}
                  </option>
                ))}
              </select>
              {errorBerjenjang.provinsi ? (
                <PesanErrorField
                  id="error-pilih-provinsi"
                  error={errorBerjenjang.provinsi}
                />
              ) : null}
            </div>

            {provinsiTerpilih ? (
              <div className={styles["grup-field"]}>
                {kotaDalamProvinsi.length > 0 ? (
                  <>
                    <label htmlFor="pilih-kota" className={styles["label-field"]}>
                      2. Kota / Kabupaten
                    </label>
                    <select
                      id="pilih-kota"
                      value={kotaSelect}
                      onChange={(event) => tanganiUbahKotaSelect(event.target.value)}
                      aria-invalid={Boolean(errorBerjenjang.kota)}
                      aria-describedby={
                        errorBerjenjang.kota ? "error-pilih-kota" : undefined
                      }
                      className={styles["select-wilayah"]}
                    >
                      <option value="">-- Pilih Kota / Kabupaten --</option>
                      {kotaDalamProvinsi.map((kota) => (
                        <option key={kota.id} value={kota.id}>
                          {kota.nama}
                        </option>
                      ))}
                      <option value={NILAI_LAINNYA}>
                        Kota/Kabupaten Lainnya (Tulis Manual)
                      </option>
                    </select>
                    {errorBerjenjang.kota ? (
                      <PesanErrorField
                        id="error-pilih-kota"
                        error={errorBerjenjang.kota}
                      />
                    ) : null}
                  </>
                ) : null}

                {butuhInputKotaManual ? (
                  <div className={styles["grup-field"]}>
                    <label htmlFor="input-kota-manual" className={styles["label-field"]}>
                      {kotaDalamProvinsi.length === 0
                        ? "2. Nama Kota / Kabupaten"
                        : "Tulis Nama Kota / Kabupaten"}
                    </label>
                    <input
                      id="input-kota-manual"
                      type="text"
                      maxLength={100}
                      value={kotaManual}
                      onChange={(event) => {
                        setKotaManual(event.target.value);
                        if (errorBerjenjang.kotaManual) {
                          setErrorBerjenjang((sebelum) => ({
                            ...sebelum,
                            kotaManual: undefined,
                          }));
                        }
                      }}
                      aria-invalid={Boolean(errorBerjenjang.kotaManual)}
                      aria-describedby={
                        errorBerjenjang.kotaManual ? "error-kota-manual" : undefined
                      }
                      placeholder="Masukkan nama kota atau kabupaten Anda"
                      className={styles["input-teks"]}
                    />
                    {errorBerjenjang.kotaManual ? (
                      <PesanErrorField
                        id="error-kota-manual"
                        error={errorBerjenjang.kotaManual}
                      />
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {kotaSudahSiap ? (
              <div className={styles["grup-field"]}>
                {kotaTerpilihDariDaftar && kecamatanDalamKota.length > 0 ? (
                  <>
                    <label htmlFor="pilih-kecamatan" className={styles["label-field"]}>
                      3. Kecamatan
                    </label>
                    <select
                      id="pilih-kecamatan"
                      value={kecamatanSelect}
                      onChange={(event) => {
                        setKecamatanSelect(event.target.value);
                        if (event.target.value !== NILAI_LAINNYA) {
                          setAlamatManual("");
                        }
                      }}
                      className={styles["select-wilayah"]}
                    >
                      <option value="">-- Pilih Kecamatan --</option>
                      {kecamatanDalamKota.map((kecamatan) => (
                        <option key={kecamatan.id} value={kecamatan.id}>
                          {kecamatan.nama}
                        </option>
                      ))}
                      <option value={NILAI_LAINNYA}>
                        Kecamatan Lainnya / Alamat Lengkap
                      </option>
                    </select>
                  </>
                ) : null}

                {tampilkanInputAlamatManual ? (
                  <div className={styles["grup-field"]}>
                    <label htmlFor="input-alamat-manual" className={styles["label-field"]}>
                      3. Kecamatan / Alamat Lengkap
                    </label>
                    <input
                      id="input-alamat-manual"
                      type="text"
                      maxLength={300}
                      value={alamatManual}
                      onChange={(event) => setAlamatManual(event.target.value)}
                      placeholder="Masukkan nama kecamatan, kelurahan, atau jalan"
                      className={styles["input-teks"]}
                    />
                  </div>
                ) : null}
              </div>
            ) : null}

            <button type="submit" className={styles["tombol-utama"]}>
              <MapPin size={18} aria-hidden="true" />
              <span>Periksa Cakupan Wilayah</span>
            </button>
          </form>
        </section>
      </div>

      {hasil ? (
        <section
          aria-live="polite"
          aria-labelledby="judul-hasil-cakupan"
          className={styles["section-hasil"]}
        >
          <div
            className={`${styles["kartu-status"]} ${
              hasil.status === "terjangkau"
                ? styles["status-terjangkau"]
                : styles["status-belum-terjangkau"]
            }`}
          >
            <span className={styles["badge-status"]}>
              {hasil.status === "terjangkau"
                ? "Jaringan Tersedia"
                : hasil.status === "belum_terjangkau_air"
                  ? "Tersedia MyRepublic Air"
                  : "Perlu Konfirmasi Sales"}
            </span>
            <h2 id="judul-hasil-cakupan" className={styles["judul-status"]}>
              {hasil.pesan}
            </h2>
            <p className={styles["info-lokasi-hasil"]}>
              Lokasi diperiksa: <strong>{teksLokasiUntukSales}</strong>
              {hasil.kotaCocok
                ? ` (${hasil.kotaCocok.nama}${
                    hasil.provinsiCocok ? `, ${hasil.provinsiCocok.nama}` : ""
                  })`
                : ""}
            </p>

            {hasil.status === "terjangkau" ? (
              <p className={styles["deskripsi-status"]}>
                Tersedia {hasil.daftarPaket.length} paket layanan di wilayah ini.
                {hasil.provinsiCocok?.wilayahAir
                  ? " Mencakup paket Fiber maupun MyRepublic Air."
                  : " Mencakup layanan internet Fiber MyRepublic."}
              </p>
            ) : null}

            {hasil.status === "belum_terjangkau_air" ? (
              <p className={styles["deskripsi-status"]}>
                Jaringan Fiber optik belum tersedia di kota ini, namun Anda dapat
                memilih layanan MyRepublic Air (fixed wireless) di bawah atau
                menghubungi Sales kami.
              </p>
            ) : null}

            {hasil.status === "belum_terjangkau" ? (
              <p className={styles["deskripsi-status"]}>
                Saat ini area Anda belum terjangkau jaringan Fiber maupun
                MyRepublic Air. Hubungi tim Sales untuk pencatatan minat ekspansi
                wilayah.
              </p>
            ) : null}

            {hasil.status === "tidak_ditemukan" ? (
              <p className={styles["deskripsi-status"]}>
                Lokasi tersebut belum terdata pada daftar cakupan cepat kami.
                Silakan hubungi Sales untuk pengecekan titik koordinat lebih
                lanjut.
              </p>
            ) : null}

            <div className={styles["aksi-status"]}>
              {hasil.status === "terjangkau" ? (
                <Link
                  href={`/daftar?lokasi=${encodeURIComponent(teksLokasiUntukSales)}`}
                  className={styles["tombol-daftar"]}
                >
                  Daftar di Lokasi Ini
                </Link>
              ) : (
                <Link
                  href={tautanDaftarHubungiSales}
                  className={styles["tombol-daftar"]}
                >
                  Hubungi Sales
                </Link>
              )}

              <a
                href={tautanWaSales}
                target="_blank"
                rel="noopener noreferrer"
                className={styles["tombol-wa"]}
              >
                <MessageCircle size={18} aria-hidden="true" />
                <span>Chat Sales via WhatsApp</span>
              </a>
            </div>
          </div>

          {(hasil.status === "terjangkau" ||
            hasil.status === "belum_terjangkau_air") &&
          hasil.daftarPaket.length > 0 ? (
            <div className={styles["blok-paket-hasil"]}>
              <h3 className={styles["judul-paket-hasil"]}>
                {hasil.status === "belum_terjangkau_air"
                  ? `Paket MyRepublic Air Tersedia (${hasil.daftarPaket.length})`
                  : `Paket Tersedia di ${hasil.kotaCocok?.nama ?? teksLokasiUntukSales} (${hasil.daftarPaket.length})`}
              </h3>
              <div className={styles["grid-paket"]}>
                {hasil.daftarPaket.map((paket) => (
                  <KartuPaket
                    key={paket.id}
                    paket={paket}
                    nomorWaSales={kontakSales.nomorWa}
                    tampilkanSublabelKategori
                  />
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
