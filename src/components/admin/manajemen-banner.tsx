"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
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
import {
  hapusBannerAdmin,
  pindahBannerAdmin,
  simpanBannerAdmin,
  ubahTerbitBannerAdmin,
  type BarisBannerAdmin,
} from "@/lib/admin/aksi-banner";
import type { PeranAdmin } from "@/lib/admin/rbac";
import { isBannerBerandaDicabut } from "@/lib/katalog/gambar-resmi";
import { KODE_ERROR, buatResponsError, type ResponsError } from "@/lib/validasi/kode-error";
import {
  petakanErrorSkemaAdmin,
  skemaBannerBerandaAdmin,
  type MasukanBannerBerandaAdmin,
} from "@/lib/validasi/skema-admin";
import {
  isTautanTujuanBannerValid,
  isUrlGambarLangsungValid,
  isUrlStorageMediaProyek,
  normalisasiSlug,
} from "@/lib/validasi/url-dan-formulir";
import styles from "./manajemen-tabel.module.css";

export interface PropsManajemenBanner {
  daftarBannerAwal: BarisBannerAdmin[];
  peran: PeranAdmin;
}

interface StateFormBanner {
  id?: string;
  judul: string;
  slug: string;
  alt: string;
  gambarUrl: string | null;
  tautanTujuan: string;
  urutan: string;
  tampilMulai: string;
  tampilSelesai: string;
  sudahTerbit: boolean;
}

type KunciFieldBanner =
  | "judul"
  | "slug"
  | "alt"
  | "gambarUrl"
  | "tautanTujuan"
  | "urutan"
  | "tampilMulai"
  | "tampilSelesai";

function pesanToastError(error: ResponsError): string {
  return error.detail ?? error.pesan;
}

function urutkanBanner(daftar: BarisBannerAdmin[]): BarisBannerAdmin[] {
  return [...daftar].sort((a, b) => a.urutan - b.urutan || a.slug.localeCompare(b.slug));
}

function buatFormKosongBanner(urutanBerikutnya: number): StateFormBanner {
  return {
    judul: "",
    slug: "",
    alt: "",
    gambarUrl: null,
    tautanTujuan: "",
    urutan: String(urutanBerikutnya),
    tampilMulai: "",
    tampilSelesai: "",
    sudahTerbit: false,
  };
}

function buatFormDariBaris(item: BarisBannerAdmin): StateFormBanner {
  return {
    id: item.id,
    judul: item.judul,
    slug: item.slug,
    alt: item.alt,
    gambarUrl: item.gambarUrl,
    tautanTujuan: item.tautanTujuan,
    urutan: String(item.urutan),
    tampilMulai: item.tampilMulai ?? "",
    tampilSelesai: item.tampilSelesai ?? "",
    sudahTerbit: item.sudahTerbit,
  };
}

export function ManajemenBanner({ daftarBannerAwal, peran }: PropsManajemenBanner) {
  const router = useRouter();
  const bolehUbah = peran === "admin" || peran === "editor";
  const [daftarBanner, setDaftarBanner] = useState<BarisBannerAdmin[]>(() =>
    urutkanBanner(daftarBannerAwal)
  );
  const [kataKunci, setKataKunci] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [halaman, setHalaman] = useState(1);
  const [modeForm, setModeForm] = useState<"tambah" | "edit" | null>(null);
  const [form, setForm] = useState<StateFormBanner>(() => buatFormKosongBanner(1));
  const [slugManual, setSlugManual] = useState(false);
  const [errorField, setErrorField] = useState<Partial<Record<KunciFieldBanner, ResponsError>>>({});
  const [errorForm, setErrorForm] = useState<ResponsError | null>(null);
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const { refJudulForm, catatPemicuForm } = useFokusJudulForm(
    modeForm ? `${modeForm}:${form.id ?? "baru"}` : null
  );
  const [sedangAksiId, setSedangAksiId] = useState<string | null>(null);
  const [targetHapus, setTargetHapus] = useState<{ id: string; judul: string } | null>(null);
  const [sedangMenghapus, setSedangMenghapus] = useState(false);
  const [sedangUnggahGambar, setSedangUnggahGambar] = useState(false);
  const sedangSibuk =
    sedangMenyimpan || sedangAksiId !== null || sedangMenghapus || sedangUnggahGambar;
  const { toast, tampilkanToast, tutupToast } = useToastAdmin();

  const bannerTersaring = useMemo(() => {
    const kueri = kataKunci.trim().toLowerCase();
    return daftarBanner.filter((item) => {
      if (filterStatus === "terbit" && !item.sudahTerbit) {
        return false;
      }
      if (filterStatus === "draf" && item.sudahTerbit) {
        return false;
      }
      if (!kueri) {
        return true;
      }
      return [item.judul, item.slug, item.alt, item.tautanTujuan]
        .join(" ")
        .toLowerCase()
        .includes(kueri);
    });
  }, [daftarBanner, kataKunci, filterStatus]);

  const bannerHalaman = useMemo(
    () => potongDataHalaman(bannerTersaring, halaman, BARIS_PER_HALAMAN),
    [bannerTersaring, halaman]
  );

  const urlGambarBersih = form.gambarUrl?.trim() ?? "";
  const urlGambarPreviewAman =
    urlGambarBersih.length > 0 &&
    (isUrlGambarLangsungValid(urlGambarBersih) || isUrlStorageMediaProyek(urlGambarBersih))
      ? urlGambarBersih
      : null;
  const tautanPreviewAman = isTautanTujuanBannerValid(form.tautanTujuan.trim())
    ? form.tautanTujuan.trim()
    : null;
  const bersihkanErrorField = buatPembersihErrorForm<KunciFieldBanner>(setErrorField, setErrorForm);

  function bukaFormTambah() {
    if (!bolehUbah || sedangSibuk) {
      return;
    }
    const urutanBerikutnya =
      daftarBanner.reduce((terbesar, item) => Math.max(terbesar, item.urutan), 0) + 1;
    setForm(buatFormKosongBanner(urutanBerikutnya));
    setSlugManual(false);
    setErrorField({});
    setErrorForm(null);
    setModeForm("tambah");
  }

  function bukaFormEdit(item: BarisBannerAdmin) {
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

    const payload: MasukanBannerBerandaAdmin = {
      id: form.id,
      judul: form.judul,
      slug: form.slug,
      alt: form.alt,
      gambarUrl: form.gambarUrl ?? "",
      tautanTujuan: form.tautanTujuan,
      urutan: Number(form.urutan),
      tampilMulai: form.tampilMulai || null,
      tampilSelesai: form.tampilSelesai || null,
      sudahTerbit: form.sudahTerbit,
    };

    const validasiKlien = skemaBannerBerandaAdmin.safeParse(payload);
    if (!validasiKlien.success) {
      setErrorField(petakanErrorSkemaAdmin<KunciFieldBanner>(validasiKlien.error.issues));
      setErrorForm(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    setSedangMenyimpan(true);
    try {
      const hasil = await simpanBannerAdmin(validasiKlien.data);
      if (!hasil.sukses) {
        setErrorForm(hasil.error);
        tampilkanToast(pesanToastError(hasil.error), "error");
        return;
      }

      setDaftarBanner((sebelum) => {
        const indeks = sebelum.findIndex((baris) => baris.id === hasil.data.id);
        if (indeks >= 0) {
          const salinan = [...sebelum];
          salinan[indeks] = hasil.data;
          return urutkanBanner(salinan);
        }
        return urutkanBanner([...sebelum, hasil.data]);
      });
      setModeForm(null);
      tampilkanToast(`Banner "${hasil.data.judul}" berhasil disimpan.`);
      router.refresh();
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorForm(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangMenyimpan(false);
    }
  }

  async function tanganiToggleTerbit(item: BarisBannerAdmin) {
    if (!bolehUbah || sedangSibuk) {
      return;
    }
    setSedangAksiId(item.id);
    try {
      const hasil = await ubahTerbitBannerAdmin(item.id, !item.sudahTerbit);
      if (!hasil.sukses) {
        tampilkanToast(pesanToastError(hasil.error), "error");
        return;
      }
      setDaftarBanner((sebelum) =>
        urutkanBanner(sebelum.map((baris) => (baris.id === hasil.data.id ? hasil.data : baris)))
      );
      tampilkanToast(
        hasil.data.sudahTerbit
          ? `Banner "${hasil.data.judul}" berhasil diterbitkan.`
          : `Banner "${hasil.data.judul}" disembunyikan dari beranda.`
      );
      router.refresh();
    } catch {
      tampilkanToast(buatResponsError(KODE_ERROR.KESALAHAN_SERVER).pesan, "error");
    } finally {
      setSedangAksiId(null);
    }
  }

  async function tanganiPindah(item: BarisBannerAdmin, arah: "naik" | "turun") {
    if (!bolehUbah || sedangSibuk) {
      return;
    }
    setSedangAksiId(item.id);
    try {
      const hasil = await pindahBannerAdmin(item.id, arah);
      if (!hasil.sukses) {
        tampilkanToast(pesanToastError(hasil.error), "error");
        return;
      }
      setDaftarBanner(urutkanBanner(hasil.data));
      tampilkanToast(`Urutan banner "${item.judul}" berhasil diubah.`);
      router.refresh();
    } catch {
      tampilkanToast(buatResponsError(KODE_ERROR.KESALAHAN_SERVER).pesan, "error");
    } finally {
      setSedangAksiId(null);
    }
  }

  async function tanganiKonfirmasiHapus() {
    if (!bolehUbah || !targetHapus || sedangSibuk) {
      return;
    }
    setSedangMenghapus(true);
    try {
      const hasil = await hapusBannerAdmin(targetHapus.id);
      if (!hasil.sukses) {
        tampilkanToast(pesanToastError(hasil.error), "error");
        return;
      }
      const sisa = daftarBanner.filter((baris) => baris.id !== hasil.data.id);
      setDaftarBanner(sisa);
      setTargetHapus(null);
      const totalHalamanBaru = Math.max(1, Math.ceil(sisa.length / BARIS_PER_HALAMAN));
      if (halaman > totalHalamanBaru) {
        setHalaman(totalHalamanBaru);
      }
      tampilkanToast(`Banner "${hasil.data.judul}" berhasil dihapus.`);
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
            Anda masuk dengan peran Viewer (hanya baca). Tindakan tambah, ubah urutan, penerbitan,
            dan hapus banner dinonaktifkan.
          </span>
        </div>
      ) : null}

      {modeForm ? (
        <div className={styles["layout-form-preview"]}>
          <form noValidate onSubmit={tanganiSimpanForm} className={styles["kartu-form"]}>
            <div className={styles["kepala-form"]}>
              <h2 ref={refJudulForm} tabIndex={-1} className={styles["judul-form"]}>
                {modeForm === "edit" ? "Ubah Banner Beranda" : "Tambah Banner Beranda"}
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
                <label htmlFor="banner-judul" className={styles["label-field"]}>
                  Judul Banner
                </label>
                <input
                  id="banner-judul"
                  type="text"
                  value={form.judul}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    const judulBaru = event.target.value;
                    setForm((sebelum) => ({
                      ...sebelum,
                      judul: judulBaru,
                      slug: slugManual ? sebelum.slug : normalisasiSlug(judulBaru),
                    }));
                    bersihkanErrorField("judul");
                  }}
                  aria-invalid={Boolean(errorField.judul)}
                  aria-describedby={errorField.judul ? "banner-judul-error" : undefined}
                  placeholder="Contoh: Promo Internet Rumah"
                  className={styles["input-teks"]}
                />
                <PesanErrorField id="banner-judul-error" error={errorField.judul} />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="banner-slug" className={styles["label-field"]}>
                  Slug Banner
                </label>
                <input
                  id="banner-slug"
                  type="text"
                  value={form.slug}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setSlugManual(true);
                    setForm((sebelum) => ({ ...sebelum, slug: event.target.value }));
                    bersihkanErrorField("slug");
                  }}
                  aria-invalid={Boolean(errorField.slug)}
                  aria-describedby={errorField.slug ? "banner-slug-error" : undefined}
                  placeholder="promo-internet-rumah"
                  className={styles["input-teks"]}
                />
                <PesanErrorField id="banner-slug-error" error={errorField.slug} />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="banner-alt" className={styles["label-field"]}>
                  Teks Alternatif Gambar
                </label>
                <input
                  id="banner-alt"
                  type="text"
                  value={form.alt}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({ ...sebelum, alt: event.target.value }));
                    bersihkanErrorField("alt");
                  }}
                  aria-invalid={Boolean(errorField.alt)}
                  aria-describedby={errorField.alt ? "banner-alt-error" : undefined}
                  placeholder="Jelaskan isi banner untuk pembaca layar"
                  className={styles["input-teks"]}
                />
                <PesanErrorField id="banner-alt-error" error={errorField.alt} />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="banner-urutan" className={styles["label-field"]}>
                  Urutan Tampil
                </label>
                <input
                  id="banner-urutan"
                  type="number"
                  min={1}
                  max={9999}
                  step={1}
                  inputMode="numeric"
                  value={form.urutan}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({ ...sebelum, urutan: event.target.value }));
                    bersihkanErrorField("urutan");
                  }}
                  aria-invalid={Boolean(errorField.urutan)}
                  aria-describedby={errorField.urutan ? "banner-urutan-error" : undefined}
                  className={styles["input-teks"]}
                />
                <PesanErrorField id="banner-urutan-error" error={errorField.urutan} />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <span className={styles["label-field"]}>Gambar Banner</span>
                <InputGambarMedia
                  key={`${modeForm}-${form.id ?? "baru"}`}
                  id="banner-gambar-url"
                  folder="banner"
                  nilai={form.gambarUrl}
                  onUbahNilai={(urlBaru) => {
                    setForm((sebelum) => ({ ...sebelum, gambarUrl: urlBaru }));
                    bersihkanErrorField("gambarUrl");
                  }}
                  judulPreview={form.judul.trim() || "Banner Beranda"}
                  kategoriPreview="banner"
                  labelKategoriPreview="Banner Beranda"
                  disabled={!bolehUbah || (sedangSibuk && !sedangUnggahGambar)}
                  sedangUnggah={sedangUnggahGambar}
                  onStatusUnggahBerubah={setSedangUnggahGambar}
                  errorEksternal={errorField.gambarUrl ?? null}
                />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <label htmlFor="banner-tautan-tujuan" className={styles["label-field"]}>
                  Tautan Tujuan
                </label>
                <input
                  id="banner-tautan-tujuan"
                  type="text"
                  value={form.tautanTujuan}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({ ...sebelum, tautanTujuan: event.target.value }));
                    bersihkanErrorField("tautanTujuan");
                  }}
                  aria-invalid={Boolean(errorField.tautanTujuan)}
                  aria-describedby={
                    errorField.tautanTujuan
                      ? "banner-tautan-tujuan-error"
                      : "banner-tautan-petunjuk"
                  }
                  placeholder="/promo/nama-promo"
                  className={styles["input-teks"]}
                />
                <p id="banner-tautan-petunjuk" className={styles["petunjuk-field"]}>
                  Gunakan rute internal yang tersedia atau URL HTTPS publik. Tautan lokal, IP, dan
                  skrip akan ditolak.
                </p>
                <PesanErrorField id="banner-tautan-tujuan-error" error={errorField.tautanTujuan} />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="banner-tampil-mulai" className={styles["label-field"]}>
                  Mulai Tampil (opsional)
                </label>
                <input
                  id="banner-tampil-mulai"
                  type="date"
                  value={form.tampilMulai}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({ ...sebelum, tampilMulai: event.target.value }));
                    bersihkanErrorField("tampilMulai");
                  }}
                  aria-invalid={Boolean(errorField.tampilMulai)}
                  aria-describedby={
                    errorField.tampilMulai ? "banner-tampil-mulai-error" : undefined
                  }
                  className={styles["input-teks"]}
                />
                <PesanErrorField id="banner-tampil-mulai-error" error={errorField.tampilMulai} />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="banner-tampil-selesai" className={styles["label-field"]}>
                  Selesai Tampil (opsional)
                </label>
                <input
                  id="banner-tampil-selesai"
                  type="date"
                  value={form.tampilSelesai}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({ ...sebelum, tampilSelesai: event.target.value }));
                    bersihkanErrorField("tampilSelesai");
                  }}
                  aria-invalid={Boolean(errorField.tampilSelesai)}
                  aria-describedby={
                    errorField.tampilSelesai
                      ? "banner-tampil-selesai-error"
                      : "banner-tampil-petunjuk"
                  }
                  className={styles["input-teks"]}
                />
                <p id="banner-tampil-petunjuk" className={styles["petunjuk-field"]}>
                  Banner otomatis berhenti tampil di beranda setelah tanggal selesai tampil.
                </p>
                <PesanErrorField
                  id="banner-tampil-selesai-error"
                  error={errorField.tampilSelesai}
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
                        setForm((sebelum) => ({ ...sebelum, sudahTerbit: event.target.checked }))
                      }
                      className={styles["input-checkbox"]}
                    />
                    <span>Tampilkan banner di beranda</span>
                  </label>
                </div>
              </div>
            </div>

            {isBannerBerandaDicabut({
              slug: form.slug,
              judul: form.judul,
              alt: form.alt,
              gambarUrl: form.gambarUrl ?? "",
              tautanTujuan: form.tautanTujuan,
            }) ? (
              <p role="alert" className={styles["petunjuk-field"]}>
                Peringatan: banner ini tidak akan tampil di beranda karena gambarnya terdaftar
                sebagai artwork lama yang tidak cocok, atau judul/alt masih memuat klaim lama. Ganti
                gambar lewat upload atau link gambar langsung yang baru, lalu simpan ulang.
              </p>
            ) : null}

            {errorForm ? <PesanErrorField id="banner-form-error" error={errorForm} /> : null}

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
                <span>{sedangMenyimpan ? "Menyimpan..." : "Simpan Banner"}</span>
              </button>
            </div>
          </form>

          <aside aria-label="Pratinjau langsung banner beranda" className={styles["kolom-preview"]}>
            <div className={styles["kartu-wadah-preview"]}>
              <div className={styles["kepala-preview"]}>
                <h2 className={styles["judul-preview"]}>Live Preview Banner</h2>
                <span className={styles["badge-preview"]}>Langsung</span>
              </div>
              <article className={styles["kartu-promo-preview"]}>
                <GambarKonten
                  gambarUrl={urlGambarPreviewAman}
                  alt={form.alt.trim() || form.judul.trim() || "Pratinjau banner beranda"}
                  judul={form.judul.trim() || "Banner Beranda"}
                  kategori="banner"
                  labelKategori="Banner Beranda"
                  rasio="banner"
                />
                <h3 className={styles["judul-promo-preview"]}>
                  {form.judul.trim() || "Judul Banner"}
                </h3>
                <p className={styles["deskripsi-promo-preview"]}>
                  {tautanPreviewAman
                    ? `Tujuan: ${tautanPreviewAman}`
                    : "Tautan tujuan belum valid atau belum diisi."}
                </p>
                <p className={styles["periode-promo-preview"]}>
                  Urutan {form.urutan || "-"} · {form.sudahTerbit ? "Terbit" : "Draf"}
                </p>
              </article>
            </div>
          </aside>
        </div>
      ) : (
        <>
          <div className={styles["baris-kepala-aksi"]}>
            <p className={styles["ringkasan-baris"]}>
              Total {daftarBanner.length} banner terdaftar (
              {daftarBanner.filter((item) => item.sudahTerbit).length} terbit; yang tampil di
              beranda bisa lebih sedikit bila periode tampil atau promo tujuan berakhir, tautan
              tidak valid, atau banner dicabut)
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
                <span>Tambah Banner</span>
              </button>
            ) : null}
          </div>

          <KontrolTabelAdmin
            kataKunci={kataKunci}
            onUbahKataKunci={(nilai) => {
              setKataKunci(nilai);
              setHalaman(1);
            }}
            placeholderCari="Cari judul, slug, alt, atau tautan tujuan..."
            labelCari="Cari banner beranda"
            filterAktif={filterStatus}
            onUbahFilter={(nilai) => {
              setFilterStatus(nilai);
              setHalaman(1);
            }}
            opsiFilter={OPSI_FILTER_STATUS}
            labelFilter="Filter status banner"
            totalTampil={bannerTersaring.length}
            totalSemua={daftarBanner.length}
            halamanSaatIni={halaman}
            totalBaris={bannerTersaring.length}
            barisPerHalaman={BARIS_PER_HALAMAN}
            onUbahHalaman={setHalaman}
          >
            <div className={styles["kartu-tabel"]}>
              <div
                tabIndex={0}
                role="region"
                aria-label="Tabel daftar banner beranda"
                className={styles["bungkus-tabel"]}
              >
                <table className={styles["tabel-admin"]}>
                  <thead>
                    <tr>
                      <th scope="col">Urutan</th>
                      <th scope="col">Banner</th>
                      <th scope="col">Tautan Tujuan</th>
                      <th scope="col">Status</th>
                      {bolehUbah ? (
                        <th scope="col" className={styles["kolom-aksi"]}>
                          Aksi
                        </th>
                      ) : null}
                    </tr>
                  </thead>
                  <tbody>
                    {bannerHalaman.length === 0 ? (
                      <tr>
                        <td colSpan={bolehUbah ? 5 : 4} className={styles["keadaan-kosong-tabel"]}>
                          Tidak ada banner yang cocok dengan filter pencarian.
                        </td>
                      </tr>
                    ) : (
                      bannerHalaman.map((item) => {
                        const indeksGlobal = daftarBanner.findIndex(
                          (baris) => baris.id === item.id
                        );
                        return (
                          <tr key={item.id}>
                            <td className={styles["sel-angka"]}>{item.urutan}</td>
                            <td>
                              <div className={styles["sel-utama"]}>
                                <span className={styles["teks-primer"]}>{item.judul}</span>
                                <span className={styles["teks-sekunder"]}>{item.slug}</span>
                                <span className={styles["teks-sekunder"]}>Alt: {item.alt}</span>
                                {item.tampilMulai || item.tampilSelesai ? (
                                  <span className={styles["teks-sekunder"]}>
                                    Tampil {item.tampilMulai ?? "sekarang"} s.d.{" "}
                                    {item.tampilSelesai ?? "tanpa batas"}
                                  </span>
                                ) : null}
                              </div>
                            </td>
                            <td>
                              <span className={styles["teks-sekunder"]}>{item.tautanTujuan}</span>
                            </td>
                            <td>
                              <span
                                className={`${styles["lencana-status"]} ${
                                  item.sudahTerbit ? styles["status-terbit"] : styles["status-draf"]
                                }`}
                              >
                                {item.sudahTerbit ? "Terbit" : "Draf"}
                              </span>
                              {item.sudahTerbit && isBannerBerandaDicabut(item) ? (
                                <span className={styles["teks-sekunder"]}>
                                  Tidak tampil di beranda: artwork lama tidak cocok, ganti gambar
                                  banner ini.
                                </span>
                              ) : null}
                              {item.sudahTerbit && !isTautanTujuanBannerValid(item.tautanTujuan) ? (
                                <span className={styles["teks-sekunder"]}>
                                  Tidak tampil di beranda: tautan tujuan tidak valid, perbaiki
                                  tautan banner ini.
                                </span>
                              ) : null}
                            </td>
                            {bolehUbah ? (
                              <td className={styles["kolom-aksi"]}>
                                <div className={styles["daftar-aksi-baris"]}>
                                  <button
                                    type="button"
                                    aria-disabled={sedangSibuk || indeksGlobal <= 0 || undefined}
                                    onClick={() => tanganiPindah(item, "naik")}
                                    aria-label={`Naikkan urutan banner ${item.judul}`}
                                    className={styles["tombol-aksi"]}
                                  >
                                    <ArrowUp size={15} aria-hidden="true" />
                                    <span>Naik</span>
                                  </button>
                                  <button
                                    type="button"
                                    aria-disabled={
                                      sedangSibuk ||
                                      indeksGlobal >= daftarBanner.length - 1 ||
                                      undefined
                                    }
                                    onClick={() => tanganiPindah(item, "turun")}
                                    aria-label={`Turunkan urutan banner ${item.judul}`}
                                    className={styles["tombol-aksi"]}
                                  >
                                    <ArrowDown size={15} aria-hidden="true" />
                                    <span>Turun</span>
                                  </button>
                                  <button
                                    type="button"
                                    aria-disabled={sedangSibuk || undefined}
                                    onClick={() => tanganiToggleTerbit(item)}
                                    aria-label={
                                      item.sudahTerbit
                                        ? `Sembunyikan banner ${item.judul}`
                                        : `Terbitkan banner ${item.judul}`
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
                                        <span>Sembunyikan</span>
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
                                    aria-label={`Ubah banner ${item.judul}`}
                                    className={styles["tombol-aksi"]}
                                  >
                                    <Pencil size={15} aria-hidden="true" />
                                    <span>Ubah</span>
                                  </button>
                                  <button
                                    type="button"
                                    aria-disabled={sedangSibuk || undefined}
                                    onClick={() => {
                                      if (!sedangSibuk) {
                                        setTargetHapus({ id: item.id, judul: item.judul });
                                      }
                                    }}
                                    aria-label={`Hapus banner ${item.judul}`}
                                    className={styles["tombol-aksi-hapus"]}
                                  >
                                    <Trash2 size={15} aria-hidden="true" />
                                    <span>Hapus</span>
                                  </button>
                                </div>
                              </td>
                            ) : null}
                          </tr>
                        );
                      })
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
          judul="Hapus Banner Beranda"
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
