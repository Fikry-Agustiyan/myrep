"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { InputGambarMedia } from "@/components/admin/input-gambar-media";
import {
  BARIS_PER_HALAMAN,
  KontrolTabelAdmin,
  OPSI_FILTER_STATUS,
  buatPembersihErrorForm,
  potongDataHalaman,
} from "@/components/admin/kontrol-tabel-admin";
import { ModalKonfirmasiHapus } from "@/components/admin/modal-konfirmasi-hapus";
import { pindahFokusKeTombolSubmit, useFokusJudulForm } from "@/components/admin/fokus-form-admin";
import { ToastAdmin, useToastAdmin } from "@/components/admin/toast-admin";
import { PesanErrorField } from "@/components/formulir/elemen-formulir";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import { LencanaStatusPromo } from "@/components/promo/lencana-status-promo";
import { formatPeriodePromoPublik } from "@/lib/validasi/promo";
import {
  hapusPromoAdmin,
  simpanPromoAdmin,
  ubahTerbitPromoAdmin,
  type BarisPromoAdmin,
} from "@/lib/admin/aksi-promo";
import type { PeranAdmin } from "@/lib/admin/rbac";
import { KODE_ERROR, buatResponsError, type ResponsError } from "@/lib/validasi/kode-error";
import {
  petakanErrorSkemaAdmin,
  skemaPromoAdmin,
  type MasukanPromoAdmin,
} from "@/lib/validasi/skema-admin";
import {
  isUrlGambarLangsungValid,
  isUrlStorageMediaProyek,
  normalisasiSlug,
} from "@/lib/validasi/url-dan-formulir";
import { formatRingkasanStatusPromo } from "@/lib/validasi/promo";
import styles from "./manajemen-tabel.module.css";

export interface PropsManajemenPromo {
  daftarPromoAwal: BarisPromoAdmin[];
  peran: PeranAdmin;
  hariIniJakarta: string;
}

interface StateFormPromo {
  id?: string;
  nama: string;
  slug: string;
  periode: string;
  periodeMulai: string;
  periodeSelesai: string;
  deskripsi: string;
  gambarUrl: string | null;
  catatanPublik: string;
  catatan: string;
  sumber: string;
  sudahTerbit: boolean;
}

type KunciFieldPromo =
  | "nama"
  | "slug"
  | "periode"
  | "periodeMulai"
  | "periodeSelesai"
  | "deskripsi"
  | "gambarUrl"
  | "catatanPublik"
  | "catatan"
  | "sumber";

const REGEX_TANGGAL_ISO_SEDERHANA = /^\d{4}-\d{2}-\d{2}$/;

function buatFormKosongPromo(): StateFormPromo {
  return {
    nama: "",
    slug: "",
    periode: "",
    periodeMulai: "",
    periodeSelesai: "",
    deskripsi: "",
    gambarUrl: null,
    catatanPublik: "",
    catatan: "",
    sumber: "Admin CMS",
    sudahTerbit: false,
  };
}

function buatFormDariBaris(item: BarisPromoAdmin): StateFormPromo {
  return {
    id: item.id,
    nama: item.nama,
    slug: item.slug,
    periode: item.periode,
    periodeMulai: item.periodeMulai ?? "",
    periodeSelesai: item.periodeSelesai ?? "",
    deskripsi: item.deskripsi,
    gambarUrl: item.gambarUrl,
    catatanPublik: item.catatanPublik ?? "",
    catatan: item.catatan ?? "",
    sumber: item.sumber,
    sudahTerbit: item.sudahTerbit,
  };
}

export function ManajemenPromo({ daftarPromoAwal, peran, hariIniJakarta }: PropsManajemenPromo) {
  const router = useRouter();
  const bolehUbah = peran === "admin" || peran === "editor";

  const [daftarPromo, setDaftarPromo] = useState<BarisPromoAdmin[]>(daftarPromoAwal);
  const [kataKunci, setKataKunci] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [halaman, setHalaman] = useState(1);

  const [modeForm, setModeForm] = useState<"tambah" | "edit" | null>(null);
  const [form, setForm] = useState<StateFormPromo>(() => buatFormKosongPromo());
  const [slugManual, setSlugManual] = useState(false);
  const [errorField, setErrorField] = useState<Partial<Record<KunciFieldPromo, ResponsError>>>({});
  const [errorForm, setErrorForm] = useState<ResponsError | null>(null);
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const { refJudulForm, catatPemicuForm } = useFokusJudulForm(
    modeForm ? `${modeForm}:${form.id ?? "baru"}` : null
  );
  const [sedangToggleId, setSedangToggleId] = useState<string | null>(null);
  const [targetHapus, setTargetHapus] = useState<{
    id: string;
    nama: string;
  } | null>(null);
  const [sedangMenghapus, setSedangMenghapus] = useState(false);
  const [sedangUnggahGambar, setSedangUnggahGambar] = useState(false);
  const sedangSibuk =
    sedangMenyimpan || sedangToggleId !== null || sedangMenghapus || sedangUnggahGambar;
  const { toast, tampilkanToast, tutupToast } = useToastAdmin();

  const promoTersaring = useMemo(() => {
    const kueri = kataKunci.trim().toLowerCase();
    return daftarPromo.filter((item) => {
      if (filterStatus === "terbit" && !item.sudahTerbit) {
        return false;
      }
      if (filterStatus === "draf" && item.sudahTerbit) {
        return false;
      }
      if (!kueri) {
        return true;
      }
      const gabungan = [item.nama, item.periode, item.slug].join(" ").toLowerCase();
      return gabungan.includes(kueri);
    });
  }, [daftarPromo, kataKunci, filterStatus]);

  const promoHalaman = useMemo(
    () => potongDataHalaman(promoTersaring, halaman, BARIS_PER_HALAMAN),
    [promoTersaring, halaman]
  );

  const urlGambarBersih = form.gambarUrl?.trim() ?? "";
  const urlGambarPreviewAman =
    urlGambarBersih.length > 0 &&
    (isUrlGambarLangsungValid(urlGambarBersih) || isUrlStorageMediaProyek(urlGambarBersih))
      ? urlGambarBersih
      : null;

  const periodeMulaiPreview = REGEX_TANGGAL_ISO_SEDERHANA.test(form.periodeMulai.trim())
    ? form.periodeMulai.trim()
    : null;
  const periodeSelesaiPreview = REGEX_TANGGAL_ISO_SEDERHANA.test(form.periodeSelesai.trim())
    ? form.periodeSelesai.trim()
    : null;

  const bersihkanErrorField = buatPembersihErrorForm<KunciFieldPromo>(setErrorField, setErrorForm);

  function bukaFormTambah() {
    if (!bolehUbah || sedangSibuk) {
      return;
    }
    setForm(buatFormKosongPromo());
    setSlugManual(false);
    setErrorField({});
    setErrorForm(null);
    setModeForm("tambah");
  }

  function bukaFormEdit(item: BarisPromoAdmin) {
    if (!bolehUbah || sedangSibuk) {
      return;
    }
    setForm(buatFormDariBaris(item));
    setSlugManual(true);
    setErrorField({});
    setErrorForm(null);
    setModeForm("edit");
  }

  function tutupForm() {
    if (sedangSibuk) {
      return;
    }
    setModeForm(null);
    setErrorField({});
    setErrorForm(null);
  }

  async function tanganiSimpanForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bolehUbah || sedangSibuk) {
      return;
    }
    pindahFokusKeTombolSubmit(event);

    setErrorField({});
    setErrorForm(null);

    const payload: MasukanPromoAdmin = {
      id: form.id,
      nama: form.nama,
      slug: form.slug,
      periode: form.periode,
      periodeMulai: form.periodeMulai || null,
      periodeSelesai: form.periodeSelesai || null,
      deskripsi: form.deskripsi,
      gambarUrl: form.gambarUrl,
      catatanPublik: form.catatanPublik || null,
      catatan: form.catatan || null,
      sumber: form.sumber,
      sudahTerbit: form.sudahTerbit,
    };

    const validasiKlien = skemaPromoAdmin.safeParse(payload);
    if (!validasiKlien.success) {
      setErrorField(petakanErrorSkemaAdmin<KunciFieldPromo>(validasiKlien.error.issues));
      setErrorForm(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    setSedangMenyimpan(true);

    try {
      const hasil = await simpanPromoAdmin(validasiKlien.data);
      if (!hasil.sukses) {
        setErrorForm(hasil.error);
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarPromo((sebelum) => {
        const indeks = sebelum.findIndex((baris) => baris.id === hasil.data.id);
        if (indeks >= 0) {
          const salinan = [...sebelum];
          salinan[indeks] = hasil.data;
          return salinan;
        }
        return [hasil.data, ...sebelum];
      });
      if (!form.id) {
        setHalaman(1);
      }

      setModeForm(null);
      tampilkanToast(`Promo "${hasil.data.nama}" berhasil disimpan.`);
      router.refresh();
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorForm(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangMenyimpan(false);
    }
  }

  async function tanganiToggleTerbit(item: BarisPromoAdmin) {
    if (!bolehUbah || sedangSibuk) {
      return;
    }

    setSedangToggleId(item.id);

    try {
      const hasil = await ubahTerbitPromoAdmin(item.id, !item.sudahTerbit);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarPromo((sebelum) =>
        sebelum.map((baris) => (baris.id === hasil.data.id ? hasil.data : baris))
      );
      tampilkanToast(
        hasil.data.sudahTerbit
          ? `Promo "${hasil.data.nama}" berhasil diterbitkan.`
          : `Promo "${hasil.data.nama}" diubah menjadi draf.`
      );
      router.refresh();
    } catch {
      tampilkanToast(buatResponsError(KODE_ERROR.KESALAHAN_SERVER).pesan, "error");
    } finally {
      setSedangToggleId(null);
    }
  }

  async function tanganiKonfirmasiHapus() {
    if (!bolehUbah || !targetHapus || sedangSibuk) {
      return;
    }

    setSedangMenghapus(true);

    try {
      const hasil = await hapusPromoAdmin(targetHapus.id);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      const sisa = daftarPromo.filter((baris) => baris.id !== hasil.data.id);
      setDaftarPromo(sisa);
      setTargetHapus(null);
      const totalHalamanBaru = Math.max(1, Math.ceil(sisa.length / BARIS_PER_HALAMAN));
      if (halaman > totalHalamanBaru) {
        setHalaman(totalHalamanBaru);
      }
      tampilkanToast(`Promo "${hasil.data.nama}" berhasil dihapus.`);
      router.refresh();
    } catch {
      tampilkanToast(buatResponsError(KODE_ERROR.KESALAHAN_SERVER).pesan, "error");
    } finally {
      setSedangMenghapus(false);
    }
  }

  return (
    <div className={styles["wadah-manajemen"]}>
      {!bolehUbah ? (
        <div role="note" className={styles["info-mode-baca"]}>
          <ShieldAlert size={18} aria-hidden="true" />
          <span>
            Anda masuk dengan peran Viewer (hanya baca). Tindakan tambah, ubah, penerbitan, dan
            hapus promo dinonaktifkan.
          </span>
        </div>
      ) : null}

      {modeForm ? (
        <div className={styles["layout-form-preview"]}>
          <form noValidate onSubmit={tanganiSimpanForm} className={styles["kartu-form"]}>
            <div className={styles["kepala-form"]}>
              <h2 ref={refJudulForm} tabIndex={-1} className={styles["judul-form"]}>
                {modeForm === "edit" ? "Ubah Data Promo" : "Tambah Promo Baru"}
              </h2>
              <button
                type="button"
                aria-disabled={sedangSibuk || undefined}
                onClick={tutupForm}
                className={styles["tombol-batal"]}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Kembali ke Daftar</span>
              </button>
            </div>

            <div className={styles["grid-form-2-kolom"]}>
              <div className={styles["grup-field"]}>
                <label htmlFor="promo-nama" className={styles["label-field"]}>
                  Nama Promo
                </label>
                <input
                  id="promo-nama"
                  type="text"
                  value={form.nama}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    const namaBaru = event.target.value;
                    setForm((sebelum) => ({
                      ...sebelum,
                      nama: namaBaru,
                      slug: slugManual ? sebelum.slug : normalisasiSlug(namaBaru),
                    }));
                    bersihkanErrorField("nama");
                  }}
                  aria-invalid={Boolean(errorField.nama)}
                  aria-describedby={errorField.nama ? "promo-nama-error" : undefined}
                  placeholder="Contoh: Promo Akhir Tahun"
                  className={styles["input-teks"]}
                />
                <PesanErrorField id="promo-nama-error" error={errorField.nama} />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="promo-slug" className={styles["label-field"]}>
                  Slug URL Promo
                </label>
                <input
                  id="promo-slug"
                  type="text"
                  value={form.slug}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setSlugManual(true);
                    setForm((sebelum) => ({
                      ...sebelum,
                      slug: event.target.value,
                    }));
                    bersihkanErrorField("slug");
                  }}
                  aria-invalid={Boolean(errorField.slug)}
                  aria-describedby={errorField.slug ? "promo-slug-error" : undefined}
                  placeholder="promo-akhir-tahun"
                  className={styles["input-teks"]}
                />
                <PesanErrorField id="promo-slug-error" error={errorField.slug} />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="promo-periode" className={styles["label-field"]}>
                  Label Periode Tampil
                </label>
                <input
                  id="promo-periode"
                  type="text"
                  value={form.periode}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      periode: event.target.value,
                    }));
                    bersihkanErrorField("periode");
                  }}
                  aria-invalid={Boolean(errorField.periode)}
                  aria-describedby={errorField.periode ? "promo-periode-error" : undefined}
                  placeholder="Contoh: 1-31 Des 2026"
                  className={styles["input-teks"]}
                />
                <PesanErrorField id="promo-periode-error" error={errorField.periode} />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="promo-sumber" className={styles["label-field"]}>
                  Sumber Data
                </label>
                <input
                  id="promo-sumber"
                  type="text"
                  value={form.sumber}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      sumber: event.target.value,
                    }));
                    bersihkanErrorField("sumber");
                  }}
                  aria-invalid={Boolean(errorField.sumber)}
                  aria-describedby={errorField.sumber ? "promo-sumber-error" : undefined}
                  placeholder="Admin CMS"
                  className={styles["input-teks"]}
                />
                <PesanErrorField id="promo-sumber-error" error={errorField.sumber} />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="promo-periode-mulai" className={styles["label-field"]}>
                  Tanggal Mulai (Opsional)
                </label>
                <input
                  id="promo-periode-mulai"
                  type="date"
                  value={form.periodeMulai}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      periodeMulai: event.target.value,
                    }));
                    bersihkanErrorField("periodeMulai");
                  }}
                  aria-invalid={Boolean(errorField.periodeMulai)}
                  aria-describedby={
                    errorField.periodeMulai ? "promo-periode-mulai-error" : undefined
                  }
                  className={styles["input-teks"]}
                />
                <PesanErrorField id="promo-periode-mulai-error" error={errorField.periodeMulai} />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="promo-periode-selesai" className={styles["label-field"]}>
                  Tanggal Selesai (Opsional)
                </label>
                <input
                  id="promo-periode-selesai"
                  type="date"
                  value={form.periodeSelesai}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      periodeSelesai: event.target.value,
                    }));
                    bersihkanErrorField("periodeSelesai");
                  }}
                  aria-invalid={Boolean(errorField.periodeSelesai)}
                  aria-describedby={
                    errorField.periodeSelesai ? "promo-periode-selesai-error" : undefined
                  }
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="promo-periode-selesai-error"
                  error={errorField.periodeSelesai}
                />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <label htmlFor="promo-deskripsi" className={styles["label-field"]}>
                  Deskripsi Promo
                </label>
                <textarea
                  id="promo-deskripsi"
                  value={form.deskripsi}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      deskripsi: event.target.value,
                    }));
                    bersihkanErrorField("deskripsi");
                  }}
                  aria-invalid={Boolean(errorField.deskripsi)}
                  aria-describedby={errorField.deskripsi ? "promo-deskripsi-error" : undefined}
                  placeholder="Jelaskan ketentuan, kecepatan, atau keuntungan promo"
                  className={styles["input-textarea"]}
                />
                <PesanErrorField id="promo-deskripsi-error" error={errorField.deskripsi} />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <span className={styles["label-field"]}>Gambar Banner Promo (Opsional)</span>
                <InputGambarMedia
                  key={`${modeForm}-${form.id ?? "baru"}`}
                  id="promo-gambar-url"
                  folder="promo"
                  nilai={form.gambarUrl}
                  onUbahNilai={(urlBaru) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      gambarUrl: urlBaru,
                    }));
                    bersihkanErrorField("gambarUrl");
                  }}
                  judulPreview={form.nama.trim() || "Nama Promo"}
                  kategoriPreview="promo"
                  labelKategoriPreview="Promo"
                  disabled={!bolehUbah || (sedangSibuk && !sedangUnggahGambar)}
                  sedangUnggah={sedangUnggahGambar}
                  onStatusUnggahBerubah={setSedangUnggahGambar}
                  errorEksternal={errorField.gambarUrl ?? null}
                />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <label htmlFor="promo-catatan-publik" className={styles["label-field"]}>
                  Catatan Publik (Tampil di kartu promo, opsional)
                </label>
                <textarea
                  id="promo-catatan-publik"
                  value={form.catatanPublik}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      catatanPublik: event.target.value,
                    }));
                    bersihkanErrorField("catatanPublik");
                  }}
                  aria-invalid={Boolean(errorField.catatanPublik)}
                  aria-describedby={
                    errorField.catatanPublik ? "promo-catatan-publik-error" : undefined
                  }
                  placeholder="Khusus pelanggan baru selama periode berlangsung"
                  className={styles["input-textarea"]}
                />
                <PesanErrorField id="promo-catatan-publik-error" error={errorField.catatanPublik} />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <label htmlFor="promo-catatan" className={styles["label-field"]}>
                  Catatan Internal CMS (Opsional)
                </label>
                <textarea
                  id="promo-catatan"
                  value={form.catatan}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      catatan: event.target.value,
                    }));
                    bersihkanErrorField("catatan");
                  }}
                  aria-invalid={Boolean(errorField.catatan)}
                  aria-describedby={errorField.catatan ? "promo-catatan-error" : undefined}
                  placeholder="Catatan sumber atau selisih periode internal"
                  className={styles["input-textarea"]}
                />
                <PesanErrorField id="promo-catatan-error" error={errorField.catatan} />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <span className={styles["label-field"]}>Status Penerbitan</span>
                <div className={styles["baris-checkbox"]}>
                  <label className={styles["label-checkbox"]}>
                    <input
                      type="checkbox"
                      checked={form.sudahTerbit}
                      disabled={sedangMenyimpan}
                      onChange={(event) =>
                        setForm((sebelum) => ({
                          ...sebelum,
                          sudahTerbit: event.target.checked,
                        }))
                      }
                      className={styles["input-checkbox"]}
                    />
                    <span>Terbitkan promo di halaman publik</span>
                  </label>
                </div>
              </div>
            </div>

            {errorForm ? <PesanErrorField id="promo-form-error" error={errorForm} /> : null}

            <div className={styles["aksi-form"]}>
              <button
                type="button"
                aria-disabled={sedangSibuk || undefined}
                onClick={tutupForm}
                className={styles["tombol-batal"]}
              >
                Batal
              </button>
              <button
                type="submit"
                aria-disabled={sedangSibuk || undefined}
                className={styles["tombol-simpan"]}
              >
                <Save size={16} aria-hidden="true" />
                <span>{sedangMenyimpan ? "Menyimpan..." : "Simpan Promo"}</span>
              </button>
            </div>
          </form>

          <aside aria-label="Pratinjau langsung kartu promo" className={styles["kolom-preview"]}>
            <div className={styles["kartu-wadah-preview"]}>
              <div className={styles["kepala-preview"]}>
                <h2 className={styles["judul-preview"]}>Live Preview Kartu Promo</h2>
                <span className={styles["badge-preview"]}>Langsung</span>
              </div>

              <article className={styles["kartu-promo-preview"]}>
                <GambarKonten
                  gambarUrl={urlGambarPreviewAman}
                  alt={form.nama.trim() || "Pratinjau promo"}
                  judul={form.nama.trim() || "Nama Promo"}
                  kategori="promo"
                  labelKategori="Promo"
                  rasio="kartu"
                />

                <div className={styles["kepala-kartu-promo"]}>
                  <h3 className={styles["judul-promo-preview"]}>
                    {form.nama.trim() || "Nama Promo"}
                  </h3>
                  <LencanaStatusPromo
                    periodeMulai={periodeMulaiPreview}
                    periodeSelesai={periodeSelesaiPreview}
                  />
                </div>

                <p className={styles["periode-promo-preview"]}>
                  {formatPeriodePromoPublik(
                    periodeMulaiPreview,
                    periodeSelesaiPreview,
                    form.periode
                  )}
                </p>

                <p className={styles["deskripsi-promo-preview"]}>
                  {form.deskripsi.trim() ||
                    "Deskripsi promo akan tampil di sini saat Anda mengetik."}
                </p>

                {form.catatanPublik.trim() ? (
                  <p className={styles["catatan-promo-preview"]}>{form.catatanPublik.trim()}</p>
                ) : null}

                <span className={styles["tombol-preview-nonaktif"]}>
                  <span>Lihat Detail Promo</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </span>
              </article>
            </div>
          </aside>
        </div>
      ) : (
        <>
          <div className={styles["baris-kepala-aksi"]}>
            <p className={styles["ringkasan-baris"]}>
              Total {daftarPromo.length} promo terdaftar (
              {daftarPromo.filter((item) => item.sudahTerbit).length} terbit:{" "}
              {formatRingkasanStatusPromo(
                daftarPromo.filter((item) => item.sudahTerbit),
                hariIniJakarta
              )}
              )
            </p>

            {bolehUbah ? (
              <button
                type="button"
                aria-disabled={sedangSibuk || undefined}
                onClick={(event) => {
                  if (sedangSibuk) return;
                  catatPemicuForm(event);
                  bukaFormTambah();
                }}
                data-fokus-setelah-hapus
                className={styles["tombol-tambah"]}
              >
                <Plus size={18} aria-hidden="true" />
                <span>Tambah Promo</span>
              </button>
            ) : null}
          </div>

          <KontrolTabelAdmin
            kataKunci={kataKunci}
            onUbahKataKunci={(nilai) => {
              setKataKunci(nilai);
              setHalaman(1);
            }}
            placeholderCari="Cari nama promo, periode, atau slug..."
            labelCari="Cari promo"
            filterAktif={filterStatus}
            onUbahFilter={(nilai) => {
              setFilterStatus(nilai);
              setHalaman(1);
            }}
            opsiFilter={OPSI_FILTER_STATUS}
            labelFilter="Filter status promo"
            totalTampil={promoTersaring.length}
            totalSemua={daftarPromo.length}
            halamanSaatIni={halaman}
            totalBaris={promoTersaring.length}
            barisPerHalaman={BARIS_PER_HALAMAN}
            onUbahHalaman={setHalaman}
          >
            <div className={styles["kartu-tabel"]}>
              <div
                tabIndex={0}
                role="region"
                aria-label="Tabel daftar promo"
                className={styles["bungkus-tabel"]}
              >
                <table className={styles["tabel-admin"]}>
                  <thead>
                    <tr>
                      <th scope="col">Nama Promo</th>
                      <th scope="col">Periode</th>
                      <th scope="col">Media</th>
                      <th scope="col">Status</th>
                      {bolehUbah ? (
                        <th scope="col" className={styles["kolom-aksi"]}>
                          Aksi
                        </th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody>
                    {promoHalaman.length === 0 ? (
                      <tr>
                        <td colSpan={bolehUbah ? 5 : 4} className={styles["keadaan-kosong-tabel"]}>
                          Tidak ada promo yang cocok dengan filter pencarian.
                        </td>
                      </tr>
                    ) : (
                      promoHalaman.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <div className={styles["sel-utama"]}>
                              <span className={styles["teks-primer"]}>{item.nama}</span>
                              <span className={styles["teks-sekunder"]}>{item.slug}</span>
                            </div>
                          </td>
                          <td>
                            <div className={styles["sel-utama"]}>
                              <span className={styles["teks-primer"]}>
                                {formatPeriodePromoPublik(
                                  item.periodeMulai,
                                  item.periodeSelesai,
                                  item.periode
                                )}
                              </span>
                              <div className={styles["baris-lencana"]}>
                                {item.periodeMulai || item.periodeSelesai ? (
                                  <span className={styles["teks-sekunder"]}>
                                    {item.periodeMulai ?? "?"} s.d.{" "}
                                    {item.periodeSelesai ?? "Belum tercantum"}
                                  </span>
                                ) : null}
                                <LencanaStatusPromo
                                  periodeMulai={item.periodeMulai}
                                  periodeSelesai={item.periodeSelesai}
                                />
                              </div>
                            </div>
                          </td>
                          <td>
                            <span
                              className={`${styles["lencana-status"]} ${styles["status-kategori"]}`}
                            >
                              {item.gambarUrl ? "Gambar Khusus" : "Poster Editorial"}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`${styles["lencana-status"]} ${
                                item.sudahTerbit ? styles["status-terbit"] : styles["status-draf"]
                              }`}
                            >
                              {item.sudahTerbit ? "Terbit" : "Draf"}
                            </span>
                          </td>
                          {bolehUbah ? (
                            <td className={styles["kolom-aksi"]}>
                              <div className={styles["daftar-aksi-baris"]}>
                                <button
                                  type="button"
                                  aria-disabled={sedangSibuk || undefined}
                                  onClick={() => tanganiToggleTerbit(item)}
                                  aria-label={
                                    item.sudahTerbit
                                      ? `Jadikan draf ${item.nama}`
                                      : `Terbitkan ${item.nama}`
                                  }
                                  className={
                                    item.sudahTerbit
                                      ? styles["tombol-aksi"]
                                      : styles["tombol-aksi-terbit"]
                                  }
                                >
                                  {item.sudahTerbit ? (
                                    <>
                                      <EyeOff size={15} aria-hidden="true" />
                                      <span>Jadikan Draf</span>
                                    </>
                                  ) : (
                                    <>
                                      <Eye size={15} aria-hidden="true" />
                                      <span>Terbitkan</span>
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  aria-disabled={sedangSibuk || undefined}
                                  onClick={(event) => {
                                    if (sedangSibuk) return;
                                    catatPemicuForm(event);
                                    bukaFormEdit(item);
                                  }}
                                  aria-label={`Ubah promo ${item.nama}`}
                                  className={styles["tombol-aksi"]}
                                >
                                  <Pencil size={15} aria-hidden="true" />
                                  <span>Ubah</span>
                                </button>

                                <button
                                  type="button"
                                  aria-disabled={sedangSibuk || undefined}
                                  onClick={() => {
                                    if (!sedangSibuk)
                                      setTargetHapus({
                                        id: item.id,
                                        nama: item.nama,
                                      });
                                  }}
                                  aria-label={`Hapus promo ${item.nama}`}
                                  className={styles["tombol-aksi-hapus"]}
                                >
                                  <Trash2 size={15} aria-hidden="true" />
                                  <span>Hapus</span>
                                </button>
                              </div>
                            </td>
                          ) : null}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </KontrolTabelAdmin>
        </>
      )}

      {bolehUbah ? (
        <ModalKonfirmasiHapus
          terbuka={Boolean(targetHapus)}
          judul="Hapus Promo"
          namaEntitas={targetHapus?.nama ?? ""}
          sedangMenghapus={sedangMenghapus}
          onBatal={() => setTargetHapus(null)}
          onKonfirmasi={tanganiKonfirmasiHapus}
        />
      ) : null}

      <ToastAdmin toast={toast} onTutup={tutupToast} />
    </div>
  );
}
