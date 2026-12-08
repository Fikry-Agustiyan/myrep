"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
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
  hapusArtikelAdmin,
  simpanArtikelAdmin,
  ubahTerbitArtikelAdmin,
  type BarisArtikelAdmin,
  type MasukanArtikelAdmin,
} from "@/lib/admin/aksi-konten-lain";
import type { PeranAdmin } from "@/lib/admin/rbac";
import {
  KODE_ERROR,
  buatResponsError,
  type ResponsError,
} from "@/lib/validasi/kode-error";
import {
  petakanErrorSkemaAdmin,
  skemaArtikelAdmin,
} from "@/lib/validasi/skema-admin";
import {
  isUrlArtikelResmiValid,
  isUrlGambarLangsungValid,
  isUrlStorageMediaProyek,
  normalisasiSlugLokasi,
} from "@/lib/validasi/url-dan-formulir";
import styles from "./manajemen-tabel.module.css";

export interface PropsManajemenArtikel {
  daftarArtikelAwal: BarisArtikelAdmin[];
  peran: PeranAdmin;
}

interface StateFormArtikel {
  id?: string;
  judul: string;
  slug: string;
  url: string;
  gambarUrl: string | null;
  sumber: string;
  sudahTerbit: boolean;
}

type KunciFieldArtikel = "judul" | "slug" | "url" | "gambarUrl" | "sumber";

const OPSI_FILTER_STATUS_ARTIKEL: readonly OpsiFilterTabel[] = [
  { value: "", label: "Semua Status" },
  { value: "terbit", label: "Terbit" },
  { value: "draf", label: "Draf" },
];

function buatSlugAman(teks: string): string {
  return normalisasiSlugLokasi(teks).slice(0, 160).replace(/-+$/, "");
}

function buatFormKosongArtikel(): StateFormArtikel {
  return {
    judul: "",
    slug: "",
    url: "",
    gambarUrl: null,
    sumber: "Admin CMS",
    sudahTerbit: false,
  };
}

function buatFormDariBaris(item: BarisArtikelAdmin): StateFormArtikel {
  return {
    id: item.id,
    judul: item.judul,
    slug: item.slug,
    url: item.url,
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

export function ManajemenArtikel({
  daftarArtikelAwal,
  peran,
}: PropsManajemenArtikel) {
  const router = useRouter();
  const bolehUbah = peran === "admin" || peran === "editor";

  const [daftarArtikel, setDaftarArtikel] =
    useState<BarisArtikelAdmin[]>(daftarArtikelAwal);
  const [kataKunci, setKataKunci] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [halaman, setHalaman] = useState(1);

  const [modeForm, setModeForm] = useState<"tambah" | "edit" | null>(null);
  const [form, setForm] = useState<StateFormArtikel>(() =>
    buatFormKosongArtikel()
  );
  const [slugManual, setSlugManual] = useState(false);
  const [errorField, setErrorField] = useState<
    Partial<Record<KunciFieldArtikel, ResponsError>>
  >({});
  const [errorForm, setErrorForm] = useState<ResponsError | null>(null);
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const [sedangToggleId, setSedangToggleId] = useState<string | null>(null);
  const [targetHapus, setTargetHapus] = useState<{
    id: string;
    judul: string;
  } | null>(null);
  const [sedangMenghapus, setSedangMenghapus] = useState(false);
  const { toast, tampilkanToast, tutupToast } = useToastAdmin();

  const artikelTersaring = useMemo(() => {
    const kueri = kataKunci.trim().toLowerCase();
    return daftarArtikel.filter((item) => {
      if (filterStatus === "terbit" && !item.sudahTerbit) {
        return false;
      }
      if (filterStatus === "draf" && item.sudahTerbit) {
        return false;
      }
      if (!kueri) {
        return true;
      }
      return [item.judul, item.slug, item.url]
        .join(" ")
        .toLowerCase()
        .includes(kueri);
    });
  }, [daftarArtikel, kataKunci, filterStatus]);

  const artikelHalaman = useMemo(
    () => potongDataHalaman(artikelTersaring, halaman, BARIS_PER_HALAMAN),
    [artikelTersaring, halaman]
  );

  const urlGambarPreviewAman = ambilUrlGambarAman(form.gambarUrl);

  const bersihkanErrorField = buatPembersihErrorForm<KunciFieldArtikel>(
    setErrorField,
    setErrorForm
  );

  function bukaFormTambah() {
    if (!bolehUbah) {
      return;
    }
    setForm(buatFormKosongArtikel());
    setSlugManual(false);
    setErrorField({});
    setErrorForm(null);
    setModeForm("tambah");
  }

  function bukaFormEdit(item: BarisArtikelAdmin) {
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

    const payload: MasukanArtikelAdmin = {
      id: form.id,
      judul: form.judul,
      slug: form.slug,
      url: form.url,
      gambarUrl: form.gambarUrl,
      sumber: form.sumber,
      sudahTerbit: form.sudahTerbit,
    };

    const validasiKlien = skemaArtikelAdmin.safeParse(payload);
    if (!validasiKlien.success) {
      setErrorField(
        petakanErrorSkemaAdmin<KunciFieldArtikel>(validasiKlien.error.issues)
      );
      setErrorForm(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    setSedangMenyimpan(true);

    try {
      const hasil = await simpanArtikelAdmin(validasiKlien.data);
      if (!hasil.sukses) {
        if (hasil.error.kode === KODE_ERROR.URL_ARTIKEL_TIDAK_VALID) {
          setErrorField({ url: hasil.error });
        }
        setErrorForm(hasil.error);
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarArtikel((sebelum) => {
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
      tampilkanToast(`Artikel "${hasil.data.judul}" berhasil disimpan.`);
      router.refresh();
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorForm(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangMenyimpan(false);
    }
  }

  async function tanganiToggleTerbit(item: BarisArtikelAdmin) {
    if (!bolehUbah) {
      return;
    }

    setSedangToggleId(item.id);

    try {
      const hasil = await ubahTerbitArtikelAdmin(item.id, !item.sudahTerbit);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarArtikel((sebelum) =>
        sebelum.map((baris) =>
          baris.id === hasil.data.id ? hasil.data : baris
        )
      );
      tampilkanToast(
        hasil.data.sudahTerbit
          ? `Artikel "${hasil.data.judul}" berhasil diterbitkan.`
          : `Artikel "${hasil.data.judul}" diubah menjadi draf.`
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
      const hasil = await hapusArtikelAdmin(targetHapus.id);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      const sisa = daftarArtikel.filter((baris) => baris.id !== hasil.data.id);
      setDaftarArtikel(sisa);
      setTargetHapus(null);
      const totalHalamanBaru = Math.max(
        1,
        Math.ceil(sisa.length / BARIS_PER_HALAMAN)
      );
      if (halaman > totalHalamanBaru) {
        setHalaman(totalHalamanBaru);
      }
      tampilkanToast(`Artikel "${hasil.data.judul}" berhasil dihapus.`);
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
            penerbitan, dan hapus artikel dinonaktifkan.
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
                  ? "Ubah Data Artikel"
                  : "Tambah Artikel Baru"}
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
              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <label htmlFor="artikel-judul" className={styles["label-field"]}>
                  Judul Artikel
                </label>
                <input
                  id="artikel-judul"
                  type="text"
                  value={form.judul}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    const judulBaru = event.target.value;
                    setForm((sebelum) => ({
                      ...sebelum,
                      judul: judulBaru,
                      slug: slugManual
                        ? sebelum.slug
                        : buatSlugAman(judulBaru),
                    }));
                    bersihkanErrorField("judul");
                  }}
                  aria-invalid={Boolean(errorField.judul)}
                  aria-describedby={
                    errorField.judul ? "artikel-judul-error" : undefined
                  }
                  placeholder="Contoh: Cara Cek Jaringan dan Restart Modem Mandiri"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="artikel-judul-error"
                  error={errorField.judul}
                />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="artikel-slug" className={styles["label-field"]}>
                  Slug Artikel
                </label>
                <input
                  id="artikel-slug"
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
                    errorField.slug ? "artikel-slug-error" : undefined
                  }
                  placeholder="cara-cek-jaringan-dan-restart-modem-mandiri"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="artikel-slug-error"
                  error={errorField.slug}
                />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="artikel-sumber" className={styles["label-field"]}>
                  Sumber Data
                </label>
                <input
                  id="artikel-sumber"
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
                    errorField.sumber ? "artikel-sumber-error" : undefined
                  }
                  placeholder="Admin CMS"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="artikel-sumber-error"
                  error={errorField.sumber}
                />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <label htmlFor="artikel-url" className={styles["label-field"]}>
                  URL Artikel Resmi MyRepublic
                </label>
                <input
                  id="artikel-url"
                  type="url"
                  value={form.url}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      url: event.target.value,
                    }));
                    bersihkanErrorField("url");
                  }}
                  aria-invalid={Boolean(errorField.url)}
                  aria-describedby={
                    errorField.url ? "artikel-url-error" : "artikel-url-petunjuk"
                  }
                  placeholder="https://www.myrepublic.co.id/..."
                  className={styles["input-teks"]}
                />
                <p id="artikel-url-petunjuk" className={styles["petunjuk-field"]}>
                  Hanya menerima tautan HTTPS dari domain resmi
                  myrepublic.co.id atau www.myrepublic.co.id.
                </p>
                <PesanErrorField id="artikel-url-error" error={errorField.url} />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <span className={styles["label-field"]}>
                  Gambar Sampul Artikel (Opsional)
                </span>
                <InputGambarMedia
                  key={`artikel-${modeForm}-${form.id ?? "baru"}`}
                  id="artikel-gambar-url"
                  folder="artikel"
                  nilai={form.gambarUrl}
                  onUbahNilai={(urlBaru) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      gambarUrl: urlBaru,
                    }));
                    bersihkanErrorField("gambarUrl");
                  }}
                  judulPreview={form.judul.trim() || "Judul Artikel"}
                  kategoriPreview="artikel"
                  labelKategoriPreview="Artikel & Berita"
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
                    <span>Terbitkan artikel di halaman berita publik</span>
                  </label>
                </div>
              </div>
            </div>

            {errorForm ? (
              <PesanErrorField id="artikel-form-error" error={errorForm} />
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
                  {sedangMenyimpan ? "Menyimpan..." : "Simpan Artikel"}
                </span>
              </button>
            </div>
          </form>

          <aside
            aria-label="Pratinjau langsung kartu artikel"
            className={styles["kolom-preview"]}
          >
            <div className={styles["kartu-wadah-preview"]}>
              <div className={styles["kepala-preview"]}>
                <h2 className={styles["judul-preview"]}>
                  Live Preview Kartu Artikel
                </h2>
                <span className={styles["badge-preview"]}>Langsung</span>
              </div>

              <article className={styles["kartu-promo-preview"]}>
                <GambarKonten
                  gambarUrl={urlGambarPreviewAman}
                  alt={form.judul.trim() || "Pratinjau artikel"}
                  judul={form.judul.trim() || "Judul Artikel"}
                  kategori="artikel"
                  labelKategori="Artikel"
                  rasio="kartu"
                />

                <h3 className={styles["judul-promo-preview"]}>
                  {form.judul.trim() || "Judul Artikel"}
                </h3>

                <p className={styles["periode-promo-preview"]}>
                  {form.url.trim() || "https://www.myrepublic.co.id/..."}
                </p>

                <span className={styles["tombol-preview-nonaktif"]}>
                  <span>Baca di Situs Resmi</span>
                  <ExternalLink size={16} aria-hidden="true" />
                </span>
              </article>
            </div>
          </aside>
        </div>
      ) : (
        <>
          <div className={styles["baris-kepala-aksi"]}>
            <p className={styles["ringkasan-baris"]}>
              Total {daftarArtikel.length} artikel terdaftar (
              {daftarArtikel.filter((item) => item.sudahTerbit).length} terbit)
            </p>

            {bolehUbah ? (
              <button
                type="button"
                onClick={bukaFormTambah}
                className={styles["tombol-tambah"]}
              >
                <Plus size={18} aria-hidden="true" />
                <span>Tambah Artikel</span>
              </button>
            ) : null}
          </div>

          <KontrolTabelAdmin
            kataKunci={kataKunci}
            onUbahKataKunci={(nilai) => {
              setKataKunci(nilai);
              setHalaman(1);
            }}
            placeholderCari="Cari judul, slug, atau URL artikel..."
            labelCari="Cari artikel"
            filterAktif={filterStatus}
            onUbahFilter={(nilai) => {
              setFilterStatus(nilai);
              setHalaman(1);
            }}
            opsiFilter={OPSI_FILTER_STATUS_ARTIKEL}
            labelFilter="Filter status artikel"
            totalTampil={artikelTersaring.length}
            totalSemua={daftarArtikel.length}
            halamanSaatIni={halaman}
            totalBaris={artikelTersaring.length}
            barisPerHalaman={BARIS_PER_HALAMAN}
            onUbahHalaman={setHalaman}
          >
            <div className={styles["kartu-tabel"]}>
              <div
                tabIndex={0}
                role="region"
                aria-label="Tabel daftar artikel"
                className={styles["bungkus-tabel"]}
              >
                <table className={styles["tabel-admin"]}>
                  <thead>
                    <tr>
                      <th scope="col">Judul Artikel</th>
                      <th scope="col">URL Resmi</th>
                      <th scope="col">Media</th>
                      <th scope="col">Status</th>
                      {bolehUbah ? <th scope="col">Aksi</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {artikelHalaman.length === 0 ? (
                      <tr>
                        <td
                          colSpan={bolehUbah ? 5 : 4}
                          className={styles["keadaan-kosong-tabel"]}
                        >
                          Tidak ada artikel yang cocok dengan pencarian.
                        </td>
                      </tr>
                    ) : (
                      artikelHalaman.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <div className={styles["sel-utama"]}>
                              <span className={styles["teks-primer"]}>
                                {item.judul}
                              </span>
                              <span className={styles["teks-sekunder"]}>
                                {item.slug}
                              </span>
                            </div>
                          </td>
                          <td>
                            {isUrlArtikelResmiValid(item.url) ? (
                              <a
                                href={item.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles["teks-sekunder"]}
                              >
                                {item.url}
                              </a>
                            ) : (
                              <span className={styles["teks-sekunder"]}>
                                {item.url}
                              </span>
                            )}
                          </td>
                          <td>
                            <span
                              className={`${styles["lencana-status"]} ${styles["status-kategori"]}`}
                            >
                              {item.gambarUrl
                                ? "Gambar Khusus"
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
                                      ? `Jadikan draf ${item.judul}`
                                      : `Terbitkan ${item.judul}`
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
                                  aria-label={`Ubah artikel ${item.judul}`}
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
                                      judul: item.judul,
                                    })
                                  }
                                  aria-label={`Hapus artikel ${item.judul}`}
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
          judul="Hapus Artikel"
          namaEntitas={targetHapus?.judul ?? ""}
          sedangMenghapus={sedangMenghapus}
          onBatal={() => setTargetHapus(null)}
          onKonfirmasi={tanganiKonfirmasiHapus}
        />
      ) : null}

      <ToastAdmin toast={toast} onTutup={tutupToast} />
    </div>
  );
}
