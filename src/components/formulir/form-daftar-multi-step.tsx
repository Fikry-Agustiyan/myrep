"use client";

import { useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, MessageCircle } from "lucide-react";
import {
  KartuKonfirmasiWa,
  PesanErrorField,
} from "@/components/formulir/elemen-formulir";
import { PersetujuanPrivasiPdp } from "@/components/formulir/persetujuan-privasi-pdp";
import {
  buatPetaNamaAddon,
  formatNamaAddonDariSlug,
  formatNamaPaketLengkap,
  hitungRingkasanAddonDanTagihan,
  type AddonOttPublik,
  type AddonPerangkatPublik,
  type KontakSalesPublik,
  type PaketPublik,
} from "@/lib/katalog/cakupan-lokasi";
import {
  formatKecepatan,
  formatRupiah,
  hitungDiskonPersen,
} from "@/lib/validasi/harga-dan-ppn";
import {
  KODE_ERROR,
  buatResponsError,
  type ResponsError,
} from "@/lib/validasi/kode-error";
import { petakanErrorZod, skemaPendaftaran } from "@/lib/validasi/url-dan-formulir";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import styles from "./form-daftar-multi-step.module.css";

export interface PropsFormDaftarMultiStep {
  daftarPaket: PaketPublik[];
  daftarAddonPerangkat: AddonPerangkatPublik[];
  daftarAddonOtt: AddonOttPublik[];
  kontakSales: KontakSalesPublik;
  paketAwal?: string;
  addonAwal?: string;
  modeHubungiSales?: boolean;
  lokasiAwal?: string;
}

type NomorLangkah = 1 | 2 | 3;

interface ErrorFormulirDaftar {
  nama?: ResponsError;
  telepon?: ResponsError;
  email?: ResponsError;
  alamat?: ResponsError;
  paketSlug?: ResponsError;
  addonSlugs?: ResponsError;
  catatan?: ResponsError;
  persetujuanPrivasi?: ResponsError;
}

type ItemAddonDaftar = Pick<
  AddonOttPublik,
  "id" | "slug" | "nama" | "hargaBulananIdr" | "hargaCoretIdr"
>;

interface PropsGrupAddonDaftar {
  judul: string;
  daftarAddon: ReadonlyArray<ItemAddonDaftar>;
  setAddonGratis: ReadonlySet<string>;
  setAddonDipilihManual: ReadonlySet<string>;
  onToggleAddon: (slug: string) => void;
  hitungDiskon?: boolean;
}

function GrupAddonDaftar({
  judul,
  daftarAddon,
  setAddonGratis,
  setAddonDipilihManual,
  onToggleAddon,
  hitungDiskon = false,
}: PropsGrupAddonDaftar) {
  return (
    <div className={styles["grup-addon"]}>
      <h3 className={styles["judul-addon"]}>{judul}</h3>
      <div className={styles["grid-addon"]}>
        {daftarAddon.map((addon) => {
          const gratis = setAddonGratis.has(addon.slug);
          const tercentang = gratis || setAddonDipilihManual.has(addon.slug);
          const diskon = hitungDiskon
            ? hitungDiskonPersen(addon.hargaBulananIdr, addon.hargaCoretIdr)
            : null;
          return (
            <label
              key={addon.id}
              className={`${styles["item-addon"]} ${
                gratis ? styles["item-addon-gratis"] : ""
              }`}
            >
              <input
                type="checkbox"
                checked={tercentang}
                disabled={gratis}
                onChange={() => onToggleAddon(addon.slug)}
                className={styles["checkbox-addon"]}
              />
              <span className={styles["info-addon"]}>
                <span className={styles["nama-addon"]}>{addon.nama}</span>
                <span className={styles["harga-addon"]}>
                  {gratis
                    ? "Rp0 — Gratis (termasuk paket)"
                    : `${formatRupiah(addon.hargaBulananIdr)}/bulan${
                        diskon !== null ? ` (Hemat ${diskon}%)` : ""
                      }`}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

const LANGKAH_STEPS: ReadonlyArray<{ nomor: NomorLangkah; label: string }> = [
  { nomor: 1, label: "Data Kontak" },
  { nomor: 2, label: "Alamat & Paket" },
  { nomor: 3, label: "Ringkasan & Privasi" },
];

export function FormDaftarMultiStep({
  daftarPaket,
  daftarAddonPerangkat,
  daftarAddonOtt,
  kontakSales,
  paketAwal = "",
  addonAwal = "",
  modeHubungiSales = false,
  lokasiAwal = "",
}: PropsFormDaftarMultiStep) {
  const [langkah, setLangkah] = useState<NomorLangkah>(1);
  const [nama, setNama] = useState("");
  const [telepon, setTelepon] = useState("");
  const [email, setEmail] = useState("");
  const [alamat, setAlamat] = useState(() => lokasiAwal.trim());
  const [paketSlug, setPaketSlug] = useState(() =>
    daftarPaket.some((item) => item.slug === paketAwal) ? paketAwal : ""
  );
  const [addonManualSlugs, setAddonManualSlugs] = useState<string[]>(() => {
    if (!addonAwal.trim()) {
      return [];
    }
    const setValid = new Set([
      ...daftarAddonPerangkat.map((item) => item.slug),
      ...daftarAddonOtt.map((item) => item.slug),
    ]);
    return Array.from(
      new Set(
        addonAwal
          .split(",")
          .map((item) => item.trim())
          .filter((item) => item.length > 0 && setValid.has(item))
      )
    );
  });
  const [catatan, setCatatan] = useState("");
  const [persetujuanPrivasi, setPersetujuanPrivasi] = useState(false);
  const [errors, setErrors] = useState<ErrorFormulirDaftar>({});
  const [tautanWaTerkirim, setTautanWaTerkirim] = useState<string | null>(null);

  const paketTerpilih = useMemo(
    () => daftarPaket.find((item) => item.slug === paketSlug) ?? null,
    [daftarPaket, paketSlug]
  );

  const petaNamaAddon = useMemo(
    () => buatPetaNamaAddon(daftarAddonPerangkat, daftarAddonOtt),
    [daftarAddonPerangkat, daftarAddonOtt]
  );

  const {
    hasilEstimasi,
    setAddonGratis,
    setAddonDipilihManual,
    addonDipilihEfektif,
  } = useMemo(
    () =>
      hitungRingkasanAddonDanTagihan(
        paketTerpilih,
        daftarAddonPerangkat,
        daftarAddonOtt,
        addonManualSlugs
      ),
    [paketTerpilih, daftarAddonPerangkat, daftarAddonOtt, addonManualSlugs]
  );

  function cekPaketWajib(err: ErrorFormulirDaftar): void {
    if (!modeHubungiSales && !paketSlug.trim() && !err.paketSlug) {
      err.paketSlug = buatResponsError(KODE_ERROR.PAKET_WAJIB_DIPILIH);
    }
  }

  function bersihkanError(kunci: keyof ErrorFormulirDaftar) {
    setErrors((sebelum) => {
      if (!sebelum[kunci]) {
        return sebelum;
      }
      const salinan = { ...sebelum };
      delete salinan[kunci];
      return salinan;
    });
  }

  function tanganiToggleAddon(slug: string) {
    setAddonManualSlugs((sebelum) =>
      sebelum.includes(slug)
        ? sebelum.filter((item) => item !== slug)
        : [...sebelum, slug]
    );
  }

  function validasiLangkah1(): boolean {
    const parsed = skemaPendaftaran
      .pick({ nama: true, telepon: true, email: true })
      .safeParse({ nama, telepon, email });

    if (!parsed.success) {
      setErrors(petakanErrorZod<keyof ErrorFormulirDaftar>(parsed.error.issues));
      return false;
    }

    setErrors({});
    return true;
  }

  function validasiLangkah2(): boolean {
    const parsed = skemaPendaftaran
      .pick({ alamat: true, paketSlug: true, addonSlugs: true, catatan: true })
      .safeParse({
        alamat,
        paketSlug,
        addonSlugs: addonDipilihEfektif,
        catatan,
      });

    const err: ErrorFormulirDaftar = parsed.success
      ? {}
      : petakanErrorZod<keyof ErrorFormulirDaftar>(parsed.error.issues);

    cekPaketWajib(err);

    if (Object.keys(err).length > 0) {
      setErrors(err);
      return false;
    }

    setErrors({});
    return true;
  }

  function tanganiLanjutLangkah2() {
    if (validasiLangkah1()) {
      setLangkah(2);
    }
  }

  function tanganiLanjutLangkah3() {
    if (validasiLangkah2()) {
      setLangkah(3);
    }
  }

  function susunPesanWhatsApp(data: {
    nama: string;
    telepon: string;
    email: string;
    alamat: string;
    catatan: string;
  }): string {
    const labelPaket = paketTerpilih
      ? `${formatNamaPaketLengkap(paketTerpilih)} (${formatKecepatan(paketTerpilih.kecepatanMbps)})`
      : "Konsultasi Hubungi Sales";

    const daftarAddonTeks =
      addonDipilihEfektif.length > 0
        ? addonDipilihEfektif
            .map((slug) => {
              const namaAddon = formatNamaAddonDariSlug(slug, petaNamaAddon);
              return setAddonGratis.has(slug) ? `${namaAddon} (Gratis)` : namaAddon;
            })
            .join(", ")
        : "Tidak ada";

    let estimasiTeks = "Menunggu konsultasi paket dengan Sales";
    if (paketTerpilih) {
      if (paketTerpilih.hargaBulananIdr === null) {
        estimasiTeks = "Hubungi Sales untuk harga";
      } else if (hasilEstimasi) {
        estimasiTeks = `${formatRupiah(hasilEstimasi.total)} (${hasilEstimasi.labelPeriode}, termasuk PPN 11%)${
          paketTerpilih.sumberSekunder ? " — Estimasi Business inkl. PPN" : ""
        }`;
      }
    }

    const baris = [
      modeHubungiSales
        ? "Halo Sales MyRepublic Indonesia, saya ingin konsultasi ketersediaan layanan dan penawaran:"
        : "Halo Sales MyRepublic Indonesia, saya ingin mendaftar layanan internet dengan rincian berikut:",
      `Nama: ${data.nama}`,
      `No. HP: ${data.telepon}`,
      `Email: ${data.email}`,
      `Alamat Lengkap: ${data.alamat}`,
      `Paket Dipilih: ${labelPaket}`,
      `Add-on Terpilih: ${daftarAddonTeks}`,
      `Estimasi Total/Bulan (termasuk PPN 11%): ${estimasiTeks}`,
    ];

    if (data.catatan) {
      baris.push(`Catatan: ${data.catatan}`);
    }

    return baris.join("\n");
  }

  function tanganiSubmitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (langkah === 1) {
      tanganiLanjutLangkah2();
      return;
    }

    if (langkah === 2) {
      tanganiLanjutLangkah3();
      return;
    }

    const parsed = skemaPendaftaran.safeParse({
      nama,
      telepon,
      email,
      alamat,
      paketSlug,
      addonSlugs: addonDipilihEfektif,
      catatan,
      persetujuanPrivasi,
    });

    const err: ErrorFormulirDaftar = parsed.success
      ? {}
      : petakanErrorZod<keyof ErrorFormulirDaftar>(parsed.error.issues);

    cekPaketWajib(err);

    if (!persetujuanPrivasi && !err.persetujuanPrivasi) {
      err.persetujuanPrivasi = buatResponsError(KODE_ERROR.PERSETUJUAN_PRIVASI_WAJIB);
    }

    if (!parsed.success || Object.keys(err).length > 0) {
      setErrors(err);
      return;
    }

    setErrors({});
    const pesan = susunPesanWhatsApp(parsed.data);
    const tautan = buatTautanWa(kontakSales.nomorWa, pesan);
    window.open(tautan, "_blank", "noopener,noreferrer");
    setTautanWaTerkirim(tautan);
  }

  const labelPaketRingkasan = paketTerpilih
    ? `${formatNamaPaketLengkap(paketTerpilih)} (${formatKecepatan(paketTerpilih.kecepatanMbps)})`
    : "Konsultasi Hubungi Sales";

  return (
    <div className={styles["wadah-utama"]}>
      {modeHubungiSales ? (
        <div role="status" className={styles["banner-hubungi-sales"]}>
          <span className={styles["badge-mode"]}>Mode Hubungi Sales</span>
          <p className={styles["teks-banner"]}>
            Anda dapat mengirim formulir ini untuk konsultasi survei jaringan
            atau rekomendasi paket terbaik tanpa harus memilih paket sekarang.
          </p>
        </div>
      ) : null}

      <ol aria-label="Tahapan pendaftaran" className={styles["stepper"]}>
        {LANGKAH_STEPS.map((item) => {
          const aktif = langkah === item.nomor;
          const selesai = langkah > item.nomor;
          return (
            <li
              key={item.nomor}
              aria-current={aktif ? "step" : undefined}
              className={`${styles["item-step"]} ${
                aktif ? styles["item-step-aktif"] : ""
              } ${selesai ? styles["item-step-selesai"] : ""}`}
            >
              <span className={styles["nomor-step"]}>
                {selesai ? <Check size={16} aria-hidden="true" /> : item.nomor}
              </span>
              <span className={styles["label-step"]}>{item.label}</span>
            </li>
          );
        })}
      </ol>

      {tautanWaTerkirim ? (
        <KartuKonfirmasiWa
          judul="Percakapan WhatsApp Sales Telah Disiapkan"
          pesan="Seluruh rincian pendaftaran Anda telah diformat untuk dikirimkan ke WhatsApp resmi MyRepublic Indonesia. Jika jendela WhatsApp tidak terbuka otomatis, gunakan tombol di bawah ini."
          tautanWa={tautanWaTerkirim}
          labelTombolWa="Buka WhatsApp Sales Sekarang"
          labelTombolUlang="Ubah Data Pendaftaran"
          onUlang={() => setTautanWaTerkirim(null)}
        />
      ) : null}

      <form noValidate onSubmit={tanganiSubmitForm} className={styles["kartu-form"]}>
        {langkah === 1 ? (
          <fieldset className={styles["fieldset"]}>
            <legend className={styles["judul-langkah"]}>
              Langkah 1: Data Kontak Pemohon
            </legend>
            <p className={styles["deskripsi-langkah"]}>
              Isi identitas kontak aktif agar tim Sales MyRepublic dapat
              menghubungi Anda melalui WhatsApp maupun email.
            </p>

            <div className={styles["grup-field"]}>
              <label htmlFor="daftar-nama" className={styles["label-field"]}>
                Nama Lengkap
              </label>
              <input
                id="daftar-nama"
                type="text"
                autoComplete="name"
                maxLength={100}
                value={nama}
                onChange={(event) => {
                  setNama(event.target.value);
                  bersihkanError("nama");
                }}
                aria-invalid={Boolean(errors.nama)}
                aria-describedby={errors.nama ? "error-daftar-nama" : undefined}
                placeholder="Masukkan nama lengkap Anda"
                className={styles["input-teks"]}
              />
              {errors.nama ? (
                <PesanErrorField id="error-daftar-nama" error={errors.nama} />
              ) : null}
            </div>

            <div className={styles["grup-field"]}>
              <label htmlFor="daftar-telepon" className={styles["label-field"]}>
                No. HP / WhatsApp Aktif
              </label>
              <input
                id="daftar-telepon"
                type="tel"
                autoComplete="tel"
                maxLength={25}
                value={telepon}
                onChange={(event) => {
                  setTelepon(event.target.value);
                  bersihkanError("telepon");
                }}
                aria-invalid={Boolean(errors.telepon)}
                aria-describedby={errors.telepon ? "error-daftar-telepon" : undefined}
                placeholder="Contoh: 081234567890 atau +6281234567890"
                className={styles["input-teks"]}
              />
              {errors.telepon ? (
                <PesanErrorField id="error-daftar-telepon" error={errors.telepon} />
              ) : null}
            </div>

            <div className={styles["grup-field"]}>
              <label htmlFor="daftar-email" className={styles["label-field"]}>
                Email Aktif
              </label>
              <input
                id="daftar-email"
                type="email"
                autoComplete="email"
                maxLength={254}
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  bersihkanError("email");
                }}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "error-daftar-email" : undefined}
                placeholder="nama@contoh.com"
                className={styles["input-teks"]}
              />
              {errors.email ? (
                <PesanErrorField id="error-daftar-email" error={errors.email} />
              ) : null}
            </div>

            <div className={styles["baris-tombol"]}>
              <button
                type="button"
                onClick={tanganiLanjutLangkah2}
                className={styles["tombol-utama"]}
              >
                <span>Lanjut ke Langkah 2</span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </fieldset>
        ) : null}

        {langkah === 2 ? (
          <fieldset className={styles["fieldset"]}>
            <legend className={styles["judul-langkah"]}>
              Langkah 2: Alamat Pemasangan & Pilihan Paket
            </legend>
            <p className={styles["deskripsi-langkah"]}>
              Lengkapi alamat pemasangan serta pilih paket dan add-on tambahan
              bila diperlukan.
            </p>

            <div className={styles["grup-field"]}>
              <label htmlFor="daftar-alamat" className={styles["label-field"]}>
                Alamat Lengkap Pemasangan
              </label>
              <textarea
                id="daftar-alamat"
                rows={3}
                maxLength={500}
                value={alamat}
                onChange={(event) => {
                  setAlamat(event.target.value);
                  bersihkanError("alamat");
                }}
                aria-invalid={Boolean(errors.alamat)}
                aria-describedby={errors.alamat ? "error-daftar-alamat" : undefined}
                placeholder="Nama jalan, nomor rumah/blok, RT/RW, kecamatan, kota/kabupaten"
                className={styles["textarea-teks"]}
              />
              {errors.alamat ? (
                <PesanErrorField id="error-daftar-alamat" error={errors.alamat} />
              ) : null}
            </div>

            <div className={styles["grup-field"]}>
              <label htmlFor="daftar-paket" className={styles["label-field"]}>
                {modeHubungiSales
                  ? "Pilihan Paket Internet (Opsional)"
                  : "Pilihan Paket Internet"}
              </label>
              <select
                id="daftar-paket"
                value={paketSlug}
                onChange={(event) => {
                  setPaketSlug(event.target.value);
                  bersihkanError("paketSlug");
                }}
                aria-invalid={Boolean(errors.paketSlug)}
                aria-describedby={errors.paketSlug ? "error-daftar-paket" : undefined}
                className={styles["select-pilihan"]}
              >
                <option value="">
                  {modeHubungiSales
                    ? "-- Konsultasi Hubungi Sales (Tanpa Pilih Paket) --"
                    : "-- Pilih Paket Internet --"}
                </option>
                {daftarPaket.map((paket) => {
                  const teksHarga =
                    paket.hargaBulananIdr === null
                      ? "Hubungi Sales"
                      : `${formatRupiah(paket.hargaBulananIdr)}${
                          paket.kategori === "myrepublic_air" ? "/30 hari" : "/bulan"
                        }${paket.sumberSekunder ? " (Estimasi inkl. PPN)" : ""}`;
                  return (
                    <option key={paket.id} value={paket.slug}>
                      {formatNamaPaketLengkap(paket)} —{" "}
                      {formatKecepatan(paket.kecepatanMbps)} ({teksHarga})
                    </option>
                  );
                })}
              </select>
              {errors.paketSlug ? (
                <PesanErrorField id="error-daftar-paket" error={errors.paketSlug} />
              ) : null}
            </div>

            <GrupAddonDaftar
              judul="Add-on Perangkat (Opsional)"
              daftarAddon={daftarAddonPerangkat}
              setAddonGratis={setAddonGratis}
              setAddonDipilihManual={setAddonDipilihManual}
              onToggleAddon={tanganiToggleAddon}
              hitungDiskon={false}
            />

            <GrupAddonDaftar
              judul="Add-on OTT & Streaming (Opsional)"
              daftarAddon={daftarAddonOtt}
              setAddonGratis={setAddonGratis}
              setAddonDipilihManual={setAddonDipilihManual}
              onToggleAddon={tanganiToggleAddon}
              hitungDiskon={true}
            />

            {errors.addonSlugs ? (
              <PesanErrorField id="error-daftar-addon" error={errors.addonSlugs} />
            ) : null}

            <div className={styles["grup-field"]}>
              <label htmlFor="daftar-catatan" className={styles["label-field"]}>
                Catatan Tambahan (Opsional)
              </label>
              <textarea
                id="daftar-catatan"
                rows={2}
                maxLength={500}
                value={catatan}
                onChange={(event) => {
                  setCatatan(event.target.value);
                  bersihkanError("catatan");
                }}
                aria-invalid={Boolean(errors.catatan)}
                aria-describedby={errors.catatan ? "error-daftar-catatan" : undefined}
                placeholder="Jadwal survei yang diinginkan atau patokan lokasi"
                className={styles["textarea-teks"]}
              />
              {errors.catatan ? (
                <PesanErrorField id="error-daftar-catatan" error={errors.catatan} />
              ) : null}
            </div>

            <div className={styles["baris-tombol"]}>
              <button
                type="button"
                onClick={() => setLangkah(1)}
                className={styles["tombol-sekunder"]}
              >
                <ArrowLeft size={18} aria-hidden="true" />
                <span>Kembali ke Langkah 1</span>
              </button>
              <button
                type="button"
                onClick={tanganiLanjutLangkah3}
                className={styles["tombol-utama"]}
              >
                <span>Lanjut ke Ringkasan</span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </fieldset>
        ) : null}

        {langkah === 3 ? (
          <fieldset className={styles["fieldset"]}>
            <legend className={styles["judul-langkah"]}>
              Langkah 3: Ringkasan & Persetujuan Privasi
            </legend>
            <p className={styles["deskripsi-langkah"]}>
              Periksa kembali seluruh data sebelum mengirimkannya ke WhatsApp
              resmi Sales MyRepublic Indonesia.
            </p>

            <dl className={styles["daftar-ringkasan"]}>
              <div className={styles["baris-ringkasan"]}>
                <dt className={styles["label-ringkasan"]}>Nama Lengkap</dt>
                <dd className={styles["nilai-ringkasan"]}>{nama.trim()}</dd>
              </div>
              <div className={styles["baris-ringkasan"]}>
                <dt className={styles["label-ringkasan"]}>No. HP / WhatsApp</dt>
                <dd className={styles["nilai-ringkasan"]}>{telepon.trim()}</dd>
              </div>
              <div className={styles["baris-ringkasan"]}>
                <dt className={styles["label-ringkasan"]}>Email</dt>
                <dd className={styles["nilai-ringkasan"]}>{email.trim()}</dd>
              </div>
              <div className={styles["baris-ringkasan"]}>
                <dt className={styles["label-ringkasan"]}>Alamat Lengkap</dt>
                <dd className={styles["nilai-ringkasan"]}>{alamat.trim()}</dd>
              </div>
              <div className={styles["baris-ringkasan"]}>
                <dt className={styles["label-ringkasan"]}>Paket Dipilih</dt>
                <dd className={styles["nilai-ringkasan"]}>
                  {labelPaketRingkasan}
                </dd>
              </div>
              <div className={styles["baris-ringkasan"]}>
                <dt className={styles["label-ringkasan"]}>Add-on Terpilih</dt>
                <dd className={styles["nilai-ringkasan"]}>
                  {addonDipilihEfektif.length > 0
                    ? addonDipilihEfektif
                        .map((slug) => {
                          const namaItem = formatNamaAddonDariSlug(slug, petaNamaAddon);
                          return setAddonGratis.has(slug)
                            ? `${namaItem} (Gratis)`
                            : namaItem;
                        })
                        .join(", ")
                    : "Tidak ada add-on tambahan"}
                </dd>
              </div>
              <div className={styles["baris-ringkasan-total"]}>
                <dt className={styles["label-ringkasan"]}>
                  Estimasi Total/Bulan (termasuk PPN 11%)
                </dt>
                <dd className={styles["nilai-total"]}>
                  {!paketTerpilih ? (
                    "Menunggu konsultasi paket dengan Sales"
                  ) : paketTerpilih.hargaBulananIdr === null ? (
                    "Hubungi Sales untuk harga"
                  ) : hasilEstimasi ? (
                    <>
                      <span>{formatRupiah(hasilEstimasi.total)}</span>
                      <span className={styles["keterangan-total"]}>
                        {hasilEstimasi.labelPeriode} · PPN 11%:{" "}
                        {formatRupiah(hasilEstimasi.ppn)}
                        {paketTerpilih.sumberSekunder
                          ? " · Estimasi harga termasuk PPN (konfirmasi penawaran resmi via Sales Business)"
                          : ""}
                      </span>
                    </>
                  ) : null}
                </dd>
              </div>
              {catatan.trim() ? (
                <div className={styles["baris-ringkasan"]}>
                  <dt className={styles["label-ringkasan"]}>Catatan</dt>
                  <dd className={styles["nilai-ringkasan"]}>{catatan.trim()}</dd>
                </div>
              ) : null}
            </dl>

            <PersetujuanPrivasiPdp
              id="daftar-persetujuan-privasi"
              checked={persetujuanPrivasi}
              onChange={(disetujui) => {
                setPersetujuanPrivasi(disetujui);
                if (disetujui) {
                  bersihkanError("persetujuanPrivasi");
                }
              }}
              error={errors.persetujuanPrivasi}
            />

            <div className={styles["baris-tombol"]}>
              <button
                type="button"
                onClick={() => setLangkah(2)}
                className={styles["tombol-sekunder"]}
              >
                <ArrowLeft size={18} aria-hidden="true" />
                <span>Kembali ke Langkah 2</span>
              </button>
              <button type="submit" className={styles["tombol-utama"]}>
                <MessageCircle size={18} aria-hidden="true" />
                <span>Kirim & Chat Sales via WhatsApp</span>
              </button>
            </div>
          </fieldset>
        ) : null}
      </form>
    </div>
  );
}
