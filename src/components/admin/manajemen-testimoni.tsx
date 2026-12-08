"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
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
  buatPembersihErrorForm,
  potongDataHalaman,
  type OpsiFilterTabel,
} from "@/components/admin/kontrol-tabel-admin";
import { ModalKonfirmasiHapus } from "@/components/admin/modal-konfirmasi-hapus";
import { ToastAdmin, useToastAdmin } from "@/components/admin/toast-admin";
import { PesanErrorField } from "@/components/formulir/elemen-formulir";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import {
  hapusTestimoniAdmin,
  simpanTestimoniAdmin,
  ubahTerbitTestimoniAdmin,
  type BarisTestimoniAdmin,
  type MasukanTestimoniAdmin,
} from "@/lib/admin/aksi-konten-lain";
import type { PeranAdmin } from "@/lib/admin/rbac";
import {
  KODE_ERROR,
  buatResponsError,
  type ResponsError,
} from "@/lib/validasi/kode-error";
import {
  petakanErrorSkemaAdmin,
  skemaTestimoniAdmin,
} from "@/lib/validasi/skema-admin";
import {
  isUrlGambarLangsungValid,
  isUrlStorageMediaProyek,
  normalisasiSlugLokasi,
} from "@/lib/validasi/url-dan-formulir";
import styles from "./manajemen-tabel.module.css";

export interface PropsManajemenTestimoni {
  daftarTestimoniAwal: BarisTestimoniAdmin[];
  peran: PeranAdmin;
}

interface StateFormTestimoni {
  id?: string;
  nama: string;
  slug: string;
  segmen: string;
  kategori: string;
  teks: string;
  gambarUrl: string | null;
  sumber: string;
  sudahTerbit: boolean;
}

type KunciFieldTestimoni =
  | "nama"
  | "slug"
  | "segmen"
  | "kategori"
  | "teks"
  | "gambarUrl"
  | "sumber";

const OPSI_FILTER_STATUS_TESTIMONI: readonly OpsiFilterTabel[] = [
  { value: "", label: "Semua Status" },
  { value: "terbit", label: "Terbit" },
  { value: "draf", label: "Draf" },
];

function buatSlugAman(teks: string): string {
  return normalisasiSlugLokasi(teks).slice(0, 160).replace(/-+$/, "");
}

function buatFormKosongTestimoni(): StateFormTestimoni {
  return {
    nama: "",
    slug: "",
    segmen: "",
    kategori: "mygamer",
    teks: "",
    gambarUrl: null,
    sumber: "Admin CMS",
    sudahTerbit: false,
  };
}

function buatFormDariBaris(item: BarisTestimoniAdmin): StateFormTestimoni {
  return {
    id: item.id,
    nama: item.nama,
    slug: item.slug,
    segmen: item.segmen,
    kategori: item.kategori,
    teks: item.teks,
    gambarUrl: item.gambarUrl,
    sumber: item.sumber,
    sudahTerbit: item.sudahTerbit,
  };
}

function ambilUrlGambarAman(gambarUrl: string | null): string | null {
  const bersih = gambarUrl?.trim() ?? "";
  if (
    bersih.length > 0 &&
    (isUrlGambarLangsungValid(bersih) || isUrlStorageMediaProyek(bersih))
  ) {
    return bersih;
  }
  return null;
}

export function ManajemenTestimoni({
  daftarTestimoniAwal,
  peran,
}: PropsManajemenTestimoni) {
  const router = useRouter();
  const bolehUbah = peran === "admin" || peran === "editor";

  const [daftarTestimoni, setDaftarTestimoni] =
    useState<BarisTestimoniAdmin[]>(daftarTestimoniAwal);
  const [kataKunci, setKataKunci] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [halaman, setHalaman] = useState(1);

  const [modeForm, setModeForm] = useState<"tambah" | "edit" | null>(null);
  const [form, setForm] = useState<StateFormTestimoni>(() =>
    buatFormKosongTestimoni()
  );
  const [slugManual, setSlugManual] = useState(false);
  const [errorField, setErrorField] = useState<
    Partial<Record<KunciFieldTestimoni, ResponsError>>
  >({});
  const [errorForm, setErrorForm] = useState<ResponsError | null>(null);
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const [sedangToggleId, setSedangToggleId] = useState<string | null>(null);
  const [targetHapus, setTargetHapus] = useState<{
    id: string;
    nama: string;
  } | null>(null);
  const [sedangMenghapus, setSedangMenghapus] = useState(false);
  const { toast, tampilkanToast, tutupToast } = useToastAdmin();

  const testimoniTersaring = useMemo(() => {
    const kueri = kataKunci.trim().toLowerCase();
    return daftarTestimoni.filter((item) => {
      if (filterStatus === "terbit" && !item.sudahTerbit) {
        return false;
      }
      if (filterStatus === "draf" && item.sudahTerbit) {
        return false;
      }
      if (!kueri) {
        return true;
      }
      return [item.nama, item.slug, item.segmen, item.kategori, item.teks]
        .join(" ")
        .toLowerCase()
        .includes(kueri);
    });
  }, [daftarTestimoni, kataKunci, filterStatus]);

  const testimoniHalaman = useMemo(
    () => potongDataHalaman(testimoniTersaring, halaman, BARIS_PER_HALAMAN),
    [testimoniTersaring, halaman]
  );

  const urlGambarPreviewAman = ambilUrlGambarAman(form.gambarUrl);

  const bersihkanErrorField = buatPembersihErrorForm<KunciFieldTestimoni>(
    setErrorField,
    setErrorForm
  );

  function bukaFormTambah() {
    if (!bolehUbah) {
      return;
    }
    setForm(buatFormKosongTestimoni());
    setSlugManual(false);
    setErrorField({});
    setErrorForm(null);
    setModeForm("tambah");
  }

  function bukaFormEdit(item: BarisTestimoniAdmin) {
    if (!bolehUbah) {
      return;
    }
    setForm(buatFormDariBaris(item));
    setSlugManual(true);
    setErrorField({});
    setErrorForm(null);
    setModeForm("edit");
  }

  function tutupForm() {
    setModeForm(null);
    setErrorField({});
    setErrorForm(null);
  }

  async function tanganiSimpanForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bolehUbah) {
      return;
    }

    setErrorField({});
    setErrorForm(null);

    const payload: MasukanTestimoniAdmin = {
      id: form.id,
      nama: form.nama,
      slug: form.slug,
      segmen: form.segmen,
      kategori: form.kategori,
      teks: form.teks,
      gambarUrl: form.gambarUrl,
      sumber: form.sumber,
      sudahTerbit: form.sudahTerbit,
    };

    const validasiKlien = skemaTestimoniAdmin.safeParse(payload);
    if (!validasiKlien.success) {
      setErrorField(
        petakanErrorSkemaAdmin<KunciFieldTestimoni>(validasiKlien.error.issues)
      );
      setErrorForm(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    setSedangMenyimpan(true);

    try {
      const hasil = await simpanTestimoniAdmin(validasiKlien.data);
      if (!hasil.sukses) {
        setErrorForm(hasil.error);
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarTestimoni((sebelum) => {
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
      tampilkanToast(`Testimoni "${hasil.data.nama}" berhasil disimpan.`);
      router.refresh();
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorForm(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangMenyimpan(false);
    }
  }

  async function tanganiToggleTerbit(item: BarisTestimoniAdmin) {
    if (!bolehUbah) {
      return;
    }

    setSedangToggleId(item.id);

    try {
      const hasil = await ubahTerbitTestimoniAdmin(item.id, !item.sudahTerbit);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarTestimoni((sebelum) =>
        sebelum.map((baris) =>
          baris.id === hasil.data.id ? hasil.data : baris
        )
      );
      tampilkanToast(
        hasil.data.sudahTerbit
          ? `Testimoni "${hasil.data.nama}" berhasil diterbitkan.`
          : `Testimoni "${hasil.data.nama}" diubah menjadi draf.`
      );
      router.refresh();
    } catch {
      tampilkanToast(
        buatResponsError(KODE_ERROR.KESALAHAN_SERVER).pesan,
        "error"
      );
    } finally {
      setSedangToggleId(null);
    }
  }

  async function tanganiKonfirmasiHapus() {
    if (!bolehUbah || !targetHapus) {
      return;
    }

    setSedangMenghapus(true);

    try {
      const hasil = await hapusTestimoniAdmin(targetHapus.id);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      const sisa = daftarTestimoni.filter(
        (baris) => baris.id !== hasil.data.id
      );
      setDaftarTestimoni(sisa);
      setTargetHapus(null);
      const totalHalamanBaru = Math.max(
        1,
        Math.ceil(sisa.length / BARIS_PER_HALAMAN)
      );
      if (halaman > totalHalamanBaru) {
        setHalaman(totalHalamanBaru);
      }
      tampilkanToast(`Testimoni "${hasil.data.nama}" berhasil dihapus.`);
      router.refresh();
    } catch {
      tampilkanToast(
        buatResponsError(KODE_ERROR.KESALAHAN_SERVER).pesan,
        "error"
      );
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
            Anda masuk dengan peran Viewer (hanya baca). Tindakan tambah, ubah,
            penerbitan, dan hapus testimoni dinonaktifkan.
          </span>
        </div>
      ) : null}

      {modeForm ? (
        <div className={styles["layout-form-preview"]}>
          <form
            noValidate
            onSubmit={tanganiSimpanForm}
            className={styles["kartu-form"]}
          >
            <div className={styles["kepala-form"]}>
              <h2 className={styles["judul-form"]}>
                {modeForm === "edit"
                  ? "Ubah Data Testimoni"
                  : "Tambah Testimoni Baru"}
              </h2>
              <button
                type="button"
                disabled={sedangMenyimpan}
                onClick={tutupForm}
                className={styles["tombol-batal"]}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                <span>Kembali ke Daftar</span>
              </button>
            </div>

            <div className={styles["grid-form-2-kolom"]}>
              <div className={styles["grup-field"]}>
                <label htmlFor="testimoni-nama" className={styles["label-field"]}>
                  Nama Pelanggan
                </label>
                <input
                  id="testimoni-nama"
                  type="text"
                  value={form.nama}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    const namaBaru = event.target.value;
                    setForm((sebelum) => ({
                      ...sebelum,
                      nama: namaBaru,
                      slug: slugManual ? sebelum.slug : buatSlugAman(namaBaru),
                    }));
                    bersihkanErrorField("nama");
                  }}
                  aria-invalid={Boolean(errorField.nama)}
                  aria-describedby={
                    errorField.nama ? "testimoni-nama-error" : undefined
                  }
                  placeholder="Contoh: Achmad Abrar"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="testimoni-nama-error"
                  error={errorField.nama}
                />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="testimoni-slug" className={styles["label-field"]}>
                  Slug Testimoni
                </label>
                <input
                  id="testimoni-slug"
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
                  aria-describedby={
                    errorField.slug ? "testimoni-slug-error" : undefined
                  }
                  placeholder="achmad-abrar"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="testimoni-slug-error"
                  error={errorField.slug}
                />
              </div>

              <div className={styles["grup-field"]}>
                <label
                  htmlFor="testimoni-segmen"
                  className={styles["label-field"]}
                >
                  Segmen Pelanggan
                </label>
                <input
                  id="testimoni-segmen"
                  type="text"
                  value={form.segmen}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      segmen: event.target.value,
                    }));
                    bersihkanErrorField("segmen");
                  }}
                  aria-invalid={Boolean(errorField.segmen)}
                  aria-describedby={
                    errorField.segmen ? "testimoni-segmen-error" : undefined
                  }
                  placeholder="Contoh: Gamers Console"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="testimoni-segmen-error"
                  error={errorField.segmen}
                />
              </div>

              <div className={styles["grup-field"]}>
                <label
                  htmlFor="testimoni-kategori"
                  className={styles["label-field"]}
                >
                  Kategori Testimoni
                </label>
                <input
                  id="testimoni-kategori"
                  type="text"
                  value={form.kategori}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      kategori: event.target.value,
                    }));
                    bersihkanErrorField("kategori");
                  }}
                  aria-invalid={Boolean(errorField.kategori)}
                  aria-describedby={
                    errorField.kategori ? "testimoni-kategori-error" : undefined
                  }
                  placeholder="Contoh: mygamer"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="testimoni-kategori-error"
                  error={errorField.kategori}
                />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <label
                  htmlFor="testimoni-sumber"
                  className={styles["label-field"]}
                >
                  Sumber Data
                </label>
                <input
                  id="testimoni-sumber"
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
                  aria-describedby={
                    errorField.sumber ? "testimoni-sumber-error" : undefined
                  }
                  placeholder="Admin CMS"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="testimoni-sumber-error"
                  error={errorField.sumber}
                />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <label htmlFor="testimoni-teks" className={styles["label-field"]}>
                  Isi Kutipan Testimoni
                </label>
                <textarea
                  id="testimoni-teks"
                  value={form.teks}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      teks: event.target.value,
                    }));
                    bersihkanErrorField("teks");
                  }}
                  aria-invalid={Boolean(errorField.teks)}
                  aria-describedby={
                    errorField.teks ? "testimoni-teks-error" : undefined
                  }
                  placeholder="Tuliskan pengalaman pelanggan menggunakan layanan MyRepublic"
                  className={styles["input-textarea"]}
                />
                <PesanErrorField
                  id="testimoni-teks-error"
                  error={errorField.teks}
                />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <span className={styles["label-field"]}>
                  Foto / Avatar Pelanggan (Opsional)
                </span>
                <InputGambarMedia
                  key={`testimoni-${modeForm}-${form.id ?? "baru"}`}
                  id="testimoni-gambar-url"
                  folder="testimoni"
                  nilai={form.gambarUrl}
                  onUbahNilai={(urlBaru) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      gambarUrl: urlBaru,
                    }));
                    bersihkanErrorField("gambarUrl");
                  }}
                  judulPreview={form.nama.trim() || "Nama Pelanggan"}
                  kategoriPreview="testimoni"
                  labelKategoriPreview={form.kategori.trim() || "Testimoni"}
                  disabled={!bolehUbah || sedangMenyimpan}
                  errorEksternal={errorField.gambarUrl ?? null}
                />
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
                    <span>Terbitkan testimoni di halaman publik</span>
                  </label>
                </div>
              </div>
            </div>

            {errorForm ? (
              <PesanErrorField id="testimoni-form-error" error={errorForm} />
            ) : null}

            <div className={styles["aksi-form"]}>
              <button
                type="button"
                disabled={sedangMenyimpan}
                onClick={tutupForm}
                className={styles["tombol-batal"]}
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={sedangMenyimpan}
                className={styles["tombol-simpan"]}
              >
                <Save size={16} aria-hidden="true" />
                <span>
                  {sedangMenyimpan ? "Menyimpan..." : "Simpan Testimoni"}
                </span>
              </button>
            </div>
          </form>

          <aside
            aria-label="Pratinjau langsung kartu testimoni"
            className={styles["kolom-preview"]}
          >
            <div className={styles["kartu-wadah-preview"]}>
              <div className={styles["kepala-preview"]}>
                <h2 className={styles["judul-preview"]}>
                  Live Preview Kartu Testimoni
                </h2>
                <span className={styles["badge-preview"]}>Langsung</span>
              </div>

              <article className={styles["kartu-promo-preview"]}>
                <GambarKonten
                  gambarUrl={urlGambarPreviewAman}
                  alt={form.nama.trim() || "Pratinjau testimoni"}
                  judul={form.nama.trim() || "Nama Pelanggan"}
                  kategori="testimoni"
                  labelKategori={form.kategori.trim() || "Testimoni"}
                  sublabel={form.segmen.trim() || undefined}
                  rasio="kartu"
                />

                <div className={styles["kepala-kartu-promo"]}>
                  <h3 className={styles["judul-promo-preview"]}>
                    {form.nama.trim() || "Nama Pelanggan"}
                  </h3>
                  <span
                    className={`${styles["lencana-status"]} ${styles["status-kategori"]}`}
                  >
                    {form.kategori.trim() || "mygamer"}
                  </span>
                </div>

                <p className={styles["periode-promo-preview"]}>
                  {form.segmen.trim() || "Segmen Pelanggan"}
                </p>

                <p className={styles["deskripsi-promo-preview"]}>
                  {form.teks.trim() ||
                    "Kutipan testimoni pelanggan akan tampil di sini saat Anda mengetik."}
                </p>
              </article>
            </div>
          </aside>
        </div>
      ) : (
        <>
          <div className={styles["baris-kepala-aksi"]}>
            <p className={styles["ringkasan-baris"]}>
              Total {daftarTestimoni.length} testimoni terdaftar (
              {daftarTestimoni.filter((item) => item.sudahTerbit).length}{" "}
              terbit)
            </p>

            {bolehUbah ? (
              <button
                type="button"
                onClick={bukaFormTambah}
                className={styles["tombol-tambah"]}
              >
                <Plus size={18} aria-hidden="true" />
                <span>Tambah Testimoni</span>
              </button>
            ) : null}
          </div>

          <KontrolTabelAdmin
            kataKunci={kataKunci}
            onUbahKataKunci={(nilai) => {
              setKataKunci(nilai);
              setHalaman(1);
            }}
            placeholderCari="Cari nama, segmen, kategori, atau isi testimoni..."
            labelCari="Cari testimoni"
            filterAktif={filterStatus}
            onUbahFilter={(nilai) => {
              setFilterStatus(nilai);
              setHalaman(1);
            }}
            opsiFilter={OPSI_FILTER_STATUS_TESTIMONI}
            labelFilter="Filter status testimoni"
            totalTampil={testimoniTersaring.length}
            totalSemua={daftarTestimoni.length}
            halamanSaatIni={halaman}
            totalBaris={testimoniTersaring.length}
            barisPerHalaman={BARIS_PER_HALAMAN}
            onUbahHalaman={setHalaman}
          >
            <div className={styles["kartu-tabel"]}>
              <div
                tabIndex={0}
                role="region"
                aria-label="Tabel daftar testimoni"
                className={styles["bungkus-tabel"]}
              >
                <table className={styles["tabel-admin"]}>
                  <thead>
                    <tr>
                      <th scope="col">Pelanggan</th>
                      <th scope="col">Segmen &amp; Kategori</th>
                      <th scope="col">Kutipan</th>
                      <th scope="col">Media</th>
                      <th scope="col">Status</th>
                      {bolehUbah ? <th scope="col">Aksi</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {testimoniHalaman.length === 0 ? (
                      <tr>
                        <td
                          colSpan={bolehUbah ? 6 : 5}
                          className={styles["keadaan-kosong-tabel"]}
                        >
                          Tidak ada testimoni yang cocok dengan pencarian.
                        </td>
                      </tr>
                    ) : (
                      testimoniHalaman.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <div className={styles["sel-utama"]}>
                              <span className={styles["teks-primer"]}>
                                {item.nama}
                              </span>
                              <span className={styles["teks-sekunder"]}>
                                {item.slug}
                              </span>
                            </div>
                          </td>
                          <td>
                            <div className={styles["sel-utama"]}>
                              <span className={styles["teks-primer"]}>
                                {item.segmen}
                              </span>
                              <span
                                className={`${styles["lencana-status"]} ${styles["status-kategori"]}`}
                              >
                                {item.kategori}
                              </span>
                            </div>
                          </td>
                          <td>
                            <span className={styles["teks-sekunder"]}>
                              {item.teks}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`${styles["lencana-status"]} ${styles["status-kategori"]}`}
                            >
                              {item.gambarUrl
                                ? "Foto Khusus"
                                : "Poster Editorial"}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`${styles["lencana-status"]} ${
                                item.sudahTerbit
                                  ? styles["status-terbit"]
                                  : styles["status-draf"]
                              }`}
                            >
                              {item.sudahTerbit ? "Terbit" : "Draf"}
                            </span>
                          </td>
                          {bolehUbah ? (
                            <td>
                              <div className={styles["daftar-aksi-baris"]}>
                                <button
                                  type="button"
                                  disabled={sedangToggleId === item.id}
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
                                  onClick={() => bukaFormEdit(item)}
                                  aria-label={`Ubah testimoni ${item.nama}`}
                                  className={styles["tombol-aksi"]}
                                >
                                  <Pencil size={15} aria-hidden="true" />
                                  <span>Ubah</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setTargetHapus({
                                      id: item.id,
                                      nama: item.nama,
                                    })
                                  }
                                  aria-label={`Hapus testimoni ${item.nama}`}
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
          judul="Hapus Testimoni"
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
