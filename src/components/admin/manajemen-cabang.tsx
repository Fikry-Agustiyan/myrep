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
import {
  hapusCabangAdmin,
  simpanCabangAdmin,
  ubahTerbitCabangAdmin,
  type BarisCabangAdmin,
  type MasukanCabangAdmin,
} from "@/lib/admin/aksi-konten-lain";
import type { PeranAdmin } from "@/lib/admin/rbac";
import {
  KODE_ERROR,
  buatResponsError,
  type ResponsError,
} from "@/lib/validasi/kode-error";
import {
  petakanErrorSkemaAdmin,
  skemaCabangAdmin,
} from "@/lib/validasi/skema-admin";
import { normalisasiSlugLokasi } from "@/lib/validasi/url-dan-formulir";
import styles from "./manajemen-tabel.module.css";

export interface PropsManajemenCabang {
  daftarCabangAwal: BarisCabangAdmin[];
  peran: PeranAdmin;
}

interface StateFormCabang {
  id?: string;
  nama: string;
  slug: string;
  alamat: string;
  sumber: string;
  sudahTerbit: boolean;
}

type KunciFieldCabang = "nama" | "slug" | "alamat" | "sumber";

const OPSI_FILTER_STATUS_CABANG: readonly OpsiFilterTabel[] = [
  { value: "", label: "Semua Status" },
  { value: "terbit", label: "Terbit" },
  { value: "draf", label: "Draf" },
];

function buatSlugAman(teks: string): string {
  return normalisasiSlugLokasi(teks).slice(0, 160).replace(/-+$/, "");
}

function buatFormKosongCabang(): StateFormCabang {
  return {
    nama: "",
    slug: "",
    alamat: "",
    sumber: "Admin CMS",
    sudahTerbit: false,
  };
}

function buatFormDariBaris(item: BarisCabangAdmin): StateFormCabang {
  return {
    id: item.id,
    nama: item.nama,
    slug: item.slug,
    alamat: item.alamat,
    sumber: item.sumber,
    sudahTerbit: item.sudahTerbit,
  };
}

export function ManajemenCabang({
  daftarCabangAwal,
  peran,
}: PropsManajemenCabang) {
  const router = useRouter();
  const bolehUbah = peran === "admin" || peran === "editor";

  const [daftarCabang, setDaftarCabang] =
    useState<BarisCabangAdmin[]>(daftarCabangAwal);
  const [kataKunci, setKataKunci] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [halaman, setHalaman] = useState(1);

  const [modeForm, setModeForm] = useState<"tambah" | "edit" | null>(null);
  const [form, setForm] = useState<StateFormCabang>(() =>
    buatFormKosongCabang()
  );
  const [slugManual, setSlugManual] = useState(false);
  const [errorField, setErrorField] = useState<
    Partial<Record<KunciFieldCabang, ResponsError>>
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

  const cabangTersaring = useMemo(() => {
    const kueri = kataKunci.trim().toLowerCase();
    return daftarCabang.filter((item) => {
      if (filterStatus === "terbit" && !item.sudahTerbit) {
        return false;
      }
      if (filterStatus === "draf" && item.sudahTerbit) {
        return false;
      }
      if (!kueri) {
        return true;
      }
      return [item.nama, item.slug, item.alamat]
        .join(" ")
        .toLowerCase()
        .includes(kueri);
    });
  }, [daftarCabang, kataKunci, filterStatus]);

  const cabangHalaman = useMemo(
    () => potongDataHalaman(cabangTersaring, halaman, BARIS_PER_HALAMAN),
    [cabangTersaring, halaman]
  );

  const bersihkanErrorField = buatPembersihErrorForm<KunciFieldCabang>(
    setErrorField,
    setErrorForm
  );

  function bukaFormTambah() {
    if (!bolehUbah) {
      return;
    }
    setForm(buatFormKosongCabang());
    setSlugManual(false);
    setErrorField({});
    setErrorForm(null);
    setModeForm("tambah");
  }

  function bukaFormEdit(item: BarisCabangAdmin) {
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

    const payload: MasukanCabangAdmin = {
      id: form.id,
      nama: form.nama,
      slug: form.slug,
      alamat: form.alamat,
      sumber: form.sumber,
      sudahTerbit: form.sudahTerbit,
    };

    const validasiKlien = skemaCabangAdmin.safeParse(payload);
    if (!validasiKlien.success) {
      setErrorField(
        petakanErrorSkemaAdmin<KunciFieldCabang>(validasiKlien.error.issues)
      );
      setErrorForm(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    setSedangMenyimpan(true);

    try {
      const hasil = await simpanCabangAdmin(validasiKlien.data);
      if (!hasil.sukses) {
        setErrorForm(hasil.error);
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarCabang((sebelum) => {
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
      tampilkanToast(`Cabang "${hasil.data.nama}" berhasil disimpan.`);
      router.refresh();
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorForm(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangMenyimpan(false);
    }
  }

  async function tanganiToggleTerbit(item: BarisCabangAdmin) {
    if (!bolehUbah) {
      return;
    }

    setSedangToggleId(item.id);

    try {
      const hasil = await ubahTerbitCabangAdmin(item.id, !item.sudahTerbit);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarCabang((sebelum) =>
        sebelum.map((baris) =>
          baris.id === hasil.data.id ? hasil.data : baris
        )
      );
      tampilkanToast(
        hasil.data.sudahTerbit
          ? `Cabang "${hasil.data.nama}" berhasil diterbitkan.`
          : `Cabang "${hasil.data.nama}" diubah menjadi draf.`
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
      const hasil = await hapusCabangAdmin(targetHapus.id);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      const sisa = daftarCabang.filter((baris) => baris.id !== hasil.data.id);
      setDaftarCabang(sisa);
      setTargetHapus(null);
      const totalHalamanBaru = Math.max(
        1,
        Math.ceil(sisa.length / BARIS_PER_HALAMAN)
      );
      if (halaman > totalHalamanBaru) {
        setHalaman(totalHalamanBaru);
      }
      tampilkanToast(`Cabang "${hasil.data.nama}" berhasil dihapus.`);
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
            penerbitan, dan hapus cabang dinonaktifkan.
          </span>
        </div>
      ) : null}

      {modeForm ? (
        <form
          noValidate
          onSubmit={tanganiSimpanForm}
          className={styles["kartu-form"]}
        >
          <div className={styles["kepala-form"]}>
            <h2 className={styles["judul-form"]}>
              {modeForm === "edit" ? "Ubah Data Cabang" : "Tambah Cabang Baru"}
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
              <label htmlFor="cabang-nama" className={styles["label-field"]}>
                Nama Cabang
              </label>
              <input
                id="cabang-nama"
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
                  errorField.nama ? "cabang-nama-error" : undefined
                }
                placeholder="Contoh: Kantor Cabang MyRepublic Batam"
                className={styles["input-teks"]}
              />
              <PesanErrorField id="cabang-nama-error" error={errorField.nama} />
            </div>

            <div className={styles["grup-field"]}>
              <label htmlFor="cabang-slug" className={styles["label-field"]}>
                Slug Cabang
              </label>
              <input
                id="cabang-slug"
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
                  errorField.slug ? "cabang-slug-error" : undefined
                }
                placeholder="kantor-cabang-myrepublic-batam"
                className={styles["input-teks"]}
              />
              <PesanErrorField id="cabang-slug-error" error={errorField.slug} />
            </div>

            <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
              <label htmlFor="cabang-alamat" className={styles["label-field"]}>
                Alamat Lengkap Cabang
              </label>
              <textarea
                id="cabang-alamat"
                value={form.alamat}
                disabled={sedangMenyimpan}
                onChange={(event) => {
                  setForm((sebelum) => ({
                    ...sebelum,
                    alamat: event.target.value,
                  }));
                  bersihkanErrorField("alamat");
                }}
                aria-invalid={Boolean(errorField.alamat)}
                aria-describedby={
                  errorField.alamat ? "cabang-alamat-error" : undefined
                }
                placeholder="Tuliskan alamat kantor cabang resmi secara lengkap"
                className={styles["input-textarea"]}
              />
              <PesanErrorField
                id="cabang-alamat-error"
                error={errorField.alamat}
              />
            </div>

            <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
              <label htmlFor="cabang-sumber" className={styles["label-field"]}>
                Sumber Data
              </label>
              <input
                id="cabang-sumber"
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
                  errorField.sumber ? "cabang-sumber-error" : undefined
                }
                placeholder="Admin CMS"
                className={styles["input-teks"]}
              />
              <PesanErrorField
                id="cabang-sumber-error"
                error={errorField.sumber}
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
                  <span>Terbitkan cabang di halaman direktori publik</span>
                </label>
              </div>
            </div>
          </div>

          {errorForm ? (
            <PesanErrorField id="cabang-form-error" error={errorForm} />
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
              <span>{sedangMenyimpan ? "Menyimpan..." : "Simpan Cabang"}</span>
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className={styles["baris-kepala-aksi"]}>
            <p className={styles["ringkasan-baris"]}>
              Total {daftarCabang.length} cabang terdaftar (
              {daftarCabang.filter((item) => item.sudahTerbit).length} terbit)
            </p>

            {bolehUbah ? (
              <button
                type="button"
                onClick={bukaFormTambah}
                className={styles["tombol-tambah"]}
              >
                <Plus size={18} aria-hidden="true" />
                <span>Tambah Cabang</span>
              </button>
            ) : null}
          </div>

          <KontrolTabelAdmin
            kataKunci={kataKunci}
            onUbahKataKunci={(nilai) => {
              setKataKunci(nilai);
              setHalaman(1);
            }}
            placeholderCari="Cari nama cabang, slug, atau alamat..."
            labelCari="Cari cabang"
            filterAktif={filterStatus}
            onUbahFilter={(nilai) => {
              setFilterStatus(nilai);
              setHalaman(1);
            }}
            opsiFilter={OPSI_FILTER_STATUS_CABANG}
            labelFilter="Filter status cabang"
            totalTampil={cabangTersaring.length}
            totalSemua={daftarCabang.length}
            halamanSaatIni={halaman}
            totalBaris={cabangTersaring.length}
            barisPerHalaman={BARIS_PER_HALAMAN}
            onUbahHalaman={setHalaman}
          >
            <div className={styles["kartu-tabel"]}>
              <div
                tabIndex={0}
                role="region"
                aria-label="Tabel daftar cabang"
                className={styles["bungkus-tabel"]}
              >
                <table className={styles["tabel-admin"]}>
                  <thead>
                    <tr>
                      <th scope="col">Nama Cabang</th>
                      <th scope="col">Alamat</th>
                      <th scope="col">Sumber</th>
                      <th scope="col">Status</th>
                      {bolehUbah ? <th scope="col">Aksi</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {cabangHalaman.length === 0 ? (
                      <tr>
                        <td
                          colSpan={bolehUbah ? 5 : 4}
                          className={styles["keadaan-kosong-tabel"]}
                        >
                          Tidak ada cabang yang cocok dengan pencarian.
                        </td>
                      </tr>
                    ) : (
                      cabangHalaman.map((item) => (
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
                            <span className={styles["teks-sekunder"]}>
                              {item.alamat}
                            </span>
                          </td>
                          <td>
                            <span className={styles["teks-sekunder"]}>
                              {item.sumber}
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
                                  aria-label={`Ubah cabang ${item.nama}`}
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
                                  aria-label={`Hapus cabang ${item.nama}`}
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
          judul="Hapus Cabang"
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
