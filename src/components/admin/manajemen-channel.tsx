"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Pencil, Plus, Save, ShieldAlert, Trash2 } from "lucide-react";
import { InputGambarMedia } from "@/components/admin/input-gambar-media";
import {
  BARIS_PER_HALAMAN,
  KontrolTabelAdmin,
  OPSI_FILTER_STATUS,
  ambilUrlGambarAman,
  buatPembersihErrorForm,
  parseAngkaWajib,
  potongDataHalaman,
} from "@/components/admin/kontrol-tabel-admin";
import { ModalKonfirmasiHapus } from "@/components/admin/modal-konfirmasi-hapus";
import { pindahFokusKeTombolSubmit, useFokusJudulForm } from "@/components/admin/fokus-form-admin";
import { ToastAdmin, useToastAdmin } from "@/components/admin/toast-admin";
import { PesanErrorField } from "@/components/formulir/elemen-formulir";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import {
  hapusChannelOttAdmin,
  hapusChannelTvAdmin,
  simpanChannelOttAdmin,
  simpanChannelTvAdmin,
  ubahTerbitChannelOttAdmin,
  ubahTerbitChannelTvAdmin,
  type BarisChannelOttAdmin,
  type BarisChannelTvAdmin,
  type MasukanChannelOttAdmin,
  type MasukanChannelTvAdmin,
} from "@/lib/admin/aksi-channel";
import type { PeranAdmin } from "@/lib/admin/rbac";
import { KODE_ERROR, buatResponsError, type ResponsError } from "@/lib/validasi/kode-error";
import {
  petakanErrorSkemaAdmin,
  skemaChannelOttAdmin,
  skemaChannelTvAdmin,
} from "@/lib/validasi/skema-admin";
import { normalisasiSlug } from "@/lib/validasi/url-dan-formulir";
import styles from "./manajemen-tabel.module.css";

export interface PropsManajemenChannel {
  daftarChannelTvAwal: BarisChannelTvAdmin[];
  daftarChannelOttAwal: BarisChannelOttAdmin[];
  peran: PeranAdmin;
}

type TabChannel = "tv" | "ott";

interface StateFormChannelTv {
  id?: string;
  nomor: string;
  nama: string;
  gambarUrl: string | null;
  sumber: string;
  sudahTerbit: boolean;
}

interface StateFormChannelOtt {
  id?: string;
  nama: string;
  slug: string;
  gambarUrl: string | null;
  sumber: string;
  sudahTerbit: boolean;
}

type KunciFieldChannelTv = "nomor" | "nama" | "gambarUrl" | "sumber";
type KunciFieldChannelOtt = "nama" | "slug" | "gambarUrl" | "sumber";

function buatFormKosongTv(): StateFormChannelTv {
  return {
    nomor: "",
    nama: "",
    gambarUrl: null,
    sumber: "Admin CMS",
    sudahTerbit: false,
  };
}

function buatFormTvDariBaris(item: BarisChannelTvAdmin): StateFormChannelTv {
  return {
    id: item.id,
    nomor: String(item.nomor),
    nama: item.nama,
    gambarUrl: item.gambarUrl,
    sumber: item.sumber,
    sudahTerbit: item.sudahTerbit,
  };
}

function buatFormKosongOtt(): StateFormChannelOtt {
  return {
    nama: "",
    slug: "",
    gambarUrl: null,
    sumber: "Admin CMS",
    sudahTerbit: false,
  };
}

function buatFormOttDariBaris(item: BarisChannelOttAdmin): StateFormChannelOtt {
  return {
    id: item.id,
    nama: item.nama,
    slug: item.slug,
    gambarUrl: item.gambarUrl,
    sumber: item.sumber,
    sudahTerbit: item.sudahTerbit,
  };
}

export function ManajemenChannel({
  daftarChannelTvAwal,
  daftarChannelOttAwal,
  peran,
}: PropsManajemenChannel) {
  const router = useRouter();
  const bolehUbah = peran === "admin" || peran === "editor";

  const [tabAktif, setTabAktif] = useState<TabChannel>("tv");
  const [daftarChannelTv, setDaftarChannelTv] =
    useState<BarisChannelTvAdmin[]>(daftarChannelTvAwal);
  const [daftarChannelOtt, setDaftarChannelOtt] =
    useState<BarisChannelOttAdmin[]>(daftarChannelOttAwal);

  const [kataKunci, setKataKunci] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [halaman, setHalaman] = useState(1);

  const [modeForm, setModeForm] = useState<"tambah" | "edit" | null>(null);
  const [formTv, setFormTv] = useState<StateFormChannelTv>(() => buatFormKosongTv());
  const [formOtt, setFormOtt] = useState<StateFormChannelOtt>(() => buatFormKosongOtt());
  const [slugManualOtt, setSlugManualOtt] = useState(false);

  const [errorFieldTv, setErrorFieldTv] = useState<
    Partial<Record<KunciFieldChannelTv, ResponsError>>
  >({});
  const [errorFieldOtt, setErrorFieldOtt] = useState<
    Partial<Record<KunciFieldChannelOtt, ResponsError>>
  >({});
  const [errorForm, setErrorForm] = useState<ResponsError | null>(null);
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const { refJudulForm, catatPemicuForm } = useFokusJudulForm(
    modeForm
      ? `${tabAktif}:${modeForm}:${tabAktif === "tv" ? (formTv.id ?? "baru") : (formOtt.id ?? "baru")}`
      : null
  );
  const [sedangToggleId, setSedangToggleId] = useState<string | null>(null);
  const [targetHapus, setTargetHapus] = useState<{
    tipe: TabChannel;
    id: string;
    nama: string;
  } | null>(null);
  const [sedangMenghapus, setSedangMenghapus] = useState(false);
  const [sedangUnggahGambar, setSedangUnggahGambar] = useState(false);
  const sedangSibuk =
    sedangMenyimpan || sedangToggleId !== null || sedangMenghapus || sedangUnggahGambar;
  const { toast, tampilkanToast, tutupToast } = useToastAdmin();

  const channelTvTersaring = useMemo(() => {
    const kueri = kataKunci.trim().toLowerCase();
    return daftarChannelTv.filter((item) => {
      if (filterStatus === "terbit" && !item.sudahTerbit) {
        return false;
      }
      if (filterStatus === "draf" && item.sudahTerbit) {
        return false;
      }
      if (!kueri) {
        return true;
      }
      return item.nama.toLowerCase().includes(kueri) || String(item.nomor).includes(kueri);
    });
  }, [daftarChannelTv, kataKunci, filterStatus]);

  const channelOttTersaring = useMemo(() => {
    const kueri = kataKunci.trim().toLowerCase();
    return daftarChannelOtt.filter((item) => {
      if (filterStatus === "terbit" && !item.sudahTerbit) {
        return false;
      }
      if (filterStatus === "draf" && item.sudahTerbit) {
        return false;
      }
      if (!kueri) {
        return true;
      }
      return [item.nama, item.slug, item.tipe].join(" ").toLowerCase().includes(kueri);
    });
  }, [daftarChannelOtt, kataKunci, filterStatus]);

  const channelTvHalaman = useMemo(
    () => potongDataHalaman(channelTvTersaring, halaman, BARIS_PER_HALAMAN),
    [channelTvTersaring, halaman]
  );

  const channelOttHalaman = useMemo(
    () => potongDataHalaman(channelOttTersaring, halaman, BARIS_PER_HALAMAN),
    [channelOttTersaring, halaman]
  );

  const bersihkanErrorTv = buatPembersihErrorForm<KunciFieldChannelTv>(
    setErrorFieldTv,
    setErrorForm
  );

  const bersihkanErrorOtt = buatPembersihErrorForm<KunciFieldChannelOtt>(
    setErrorFieldOtt,
    setErrorForm
  );

  function gantiTab(tabBaru: TabChannel) {
    if (sedangSibuk) {
      return;
    }
    if (tabBaru === tabAktif) {
      return;
    }
    setTabAktif(tabBaru);
    setModeForm(null);
    setKataKunci("");
    setFilterStatus("");
    setHalaman(1);
    setErrorFieldTv({});
    setErrorFieldOtt({});
    setErrorForm(null);
    setTargetHapus(null);
  }

  function bukaFormTambahTv() {
    if (!bolehUbah || sedangSibuk) {
      return;
    }
    setFormTv(buatFormKosongTv());
    setErrorFieldTv({});
    setErrorForm(null);
    setModeForm("tambah");
  }

  function bukaFormEditTv(item: BarisChannelTvAdmin) {
    if (!bolehUbah || sedangSibuk) {
      return;
    }
    setFormTv(buatFormTvDariBaris(item));
    setErrorFieldTv({});
    setErrorForm(null);
    setModeForm("edit");
  }

  function bukaFormTambahOtt() {
    if (!bolehUbah || sedangSibuk) {
      return;
    }
    setFormOtt(buatFormKosongOtt());
    setSlugManualOtt(false);
    setErrorFieldOtt({});
    setErrorForm(null);
    setModeForm("tambah");
  }

  function bukaFormEditOtt(item: BarisChannelOttAdmin) {
    if (!bolehUbah || sedangSibuk) {
      return;
    }
    setFormOtt(buatFormOttDariBaris(item));
    setSlugManualOtt(true);
    setErrorFieldOtt({});
    setErrorForm(null);
    setModeForm("edit");
  }

  function tutupForm() {
    if (sedangSibuk) {
      return;
    }
    setModeForm(null);
    setErrorFieldTv({});
    setErrorFieldOtt({});
    setErrorForm(null);
  }

  async function tanganiSimpanTv(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bolehUbah || sedangSibuk) {
      return;
    }
    pindahFokusKeTombolSubmit(event);

    setErrorFieldTv({});
    setErrorForm(null);

    const payload: MasukanChannelTvAdmin = {
      id: formTv.id,
      nomor: parseAngkaWajib(formTv.nomor),
      nama: formTv.nama,
      gambarUrl: formTv.gambarUrl,
      sumber: formTv.sumber,
      sudahTerbit: formTv.sudahTerbit,
    };

    const validasiKlien = skemaChannelTvAdmin.safeParse(payload);
    if (!validasiKlien.success) {
      setErrorFieldTv(petakanErrorSkemaAdmin<KunciFieldChannelTv>(validasiKlien.error.issues));
      setErrorForm(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    setSedangMenyimpan(true);

    try {
      const hasil = await simpanChannelTvAdmin(validasiKlien.data);
      if (!hasil.sukses) {
        setErrorForm(hasil.error);
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarChannelTv((sebelum) => {
        const indeks = sebelum.findIndex((baris) => baris.id === hasil.data.id);
        if (indeks >= 0) {
          const salinan = [...sebelum];
          salinan[indeks] = hasil.data;
          return salinan;
        }
        return [hasil.data, ...sebelum];
      });
      if (!formTv.id) {
        setHalaman(1);
      }

      setModeForm(null);
      tampilkanToast(`Channel TV "${hasil.data.nama}" berhasil disimpan.`);
      router.refresh();
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorForm(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangMenyimpan(false);
    }
  }

  async function tanganiSimpanOtt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bolehUbah || sedangSibuk) {
      return;
    }
    pindahFokusKeTombolSubmit(event);

    setErrorFieldOtt({});
    setErrorForm(null);

    const payload: MasukanChannelOttAdmin = {
      id: formOtt.id,
      nama: formOtt.nama,
      slug: formOtt.slug,
      gambarUrl: formOtt.gambarUrl,
      sumber: formOtt.sumber,
      sudahTerbit: formOtt.sudahTerbit,
    };

    const validasiKlien = skemaChannelOttAdmin.safeParse(payload);
    if (!validasiKlien.success) {
      setErrorFieldOtt(petakanErrorSkemaAdmin<KunciFieldChannelOtt>(validasiKlien.error.issues));
      setErrorForm(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    setSedangMenyimpan(true);

    try {
      const hasil = await simpanChannelOttAdmin(validasiKlien.data);
      if (!hasil.sukses) {
        setErrorForm(hasil.error);
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarChannelOtt((sebelum) => {
        const indeks = sebelum.findIndex((baris) => baris.id === hasil.data.id);
        if (indeks >= 0) {
          const salinan = [...sebelum];
          salinan[indeks] = hasil.data;
          return salinan;
        }
        return [hasil.data, ...sebelum];
      });
      if (!formOtt.id) {
        setHalaman(1);
      }

      setModeForm(null);
      tampilkanToast(`Platform OTT "${hasil.data.nama}" berhasil disimpan.`);
      router.refresh();
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorForm(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangMenyimpan(false);
    }
  }

  async function tanganiToggleTerbitTv(item: BarisChannelTvAdmin) {
    if (!bolehUbah || sedangSibuk) {
      return;
    }

    setSedangToggleId(item.id);

    try {
      const hasil = await ubahTerbitChannelTvAdmin(item.id, !item.sudahTerbit);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarChannelTv((sebelum) =>
        sebelum.map((baris) => (baris.id === hasil.data.id ? hasil.data : baris))
      );
      tampilkanToast(
        hasil.data.sudahTerbit
          ? `Channel TV "${hasil.data.nama}" berhasil diterbitkan.`
          : `Channel TV "${hasil.data.nama}" diubah menjadi draf.`
      );
      router.refresh();
    } catch {
      tampilkanToast(buatResponsError(KODE_ERROR.KESALAHAN_SERVER).pesan, "error");
    } finally {
      setSedangToggleId(null);
    }
  }

  async function tanganiToggleTerbitOtt(item: BarisChannelOttAdmin) {
    if (!bolehUbah || sedangSibuk) {
      return;
    }

    setSedangToggleId(item.id);

    try {
      const hasil = await ubahTerbitChannelOttAdmin(item.id, !item.sudahTerbit);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarChannelOtt((sebelum) =>
        sebelum.map((baris) => (baris.id === hasil.data.id ? hasil.data : baris))
      );
      tampilkanToast(
        hasil.data.sudahTerbit
          ? `Platform OTT "${hasil.data.nama}" berhasil diterbitkan.`
          : `Platform OTT "${hasil.data.nama}" diubah menjadi draf.`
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
      if (targetHapus.tipe === "tv") {
        const hasil = await hapusChannelTvAdmin(targetHapus.id);
        if (!hasil.sukses) {
          tampilkanToast(hasil.error.pesan, "error");
          return;
        }

        const sisa = daftarChannelTv.filter((baris) => baris.id !== hasil.data.id);
        setDaftarChannelTv(sisa);
        setTargetHapus(null);
        const totalHalamanBaru = Math.max(1, Math.ceil(sisa.length / BARIS_PER_HALAMAN));
        if (halaman > totalHalamanBaru) {
          setHalaman(totalHalamanBaru);
        }
        tampilkanToast(`Channel TV "${hasil.data.nama}" berhasil dihapus.`);
      } else {
        const hasil = await hapusChannelOttAdmin(targetHapus.id);
        if (!hasil.sukses) {
          tampilkanToast(hasil.error.pesan, "error");
          return;
        }

        const sisa = daftarChannelOtt.filter((baris) => baris.id !== hasil.data.id);
        setDaftarChannelOtt(sisa);
        setTargetHapus(null);
        const totalHalamanBaru = Math.max(1, Math.ceil(sisa.length / BARIS_PER_HALAMAN));
        if (halaman > totalHalamanBaru) {
          setHalaman(totalHalamanBaru);
        }
        tampilkanToast(`Platform OTT "${hasil.data.nama}" berhasil dihapus.`);
      }

      router.refresh();
    } catch {
      tampilkanToast(buatResponsError(KODE_ERROR.KESALAHAN_SERVER).pesan, "error");
    } finally {
      setSedangMenghapus(false);
    }
  }

  const nomorPreviewTv = (() => {
    const angka = Number(formTv.nomor.trim());
    return Number.isInteger(angka) && angka > 0 ? angka : undefined;
  })();

  const urlGambarPreviewTv = ambilUrlGambarAman(formTv.gambarUrl);
  const urlGambarPreviewOtt = ambilUrlGambarAman(formOtt.gambarUrl);

  return (
    <div className={styles["wadah-manajemen"]}>
      {!bolehUbah ? (
        <div role="note" className={styles["info-mode-baca"]}>
          <ShieldAlert size={18} aria-hidden="true" />
          <span>
            Anda masuk dengan peran Viewer (hanya baca). Tindakan tambah, ubah, penerbitan, dan
            hapus channel dinonaktifkan.
          </span>
        </div>
      ) : null}

      <div
        role="tablist"
        aria-label="Pilih kategori channel"
        className={styles["baris-tab"]}
        onKeyDown={(event) => {
          if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
          event.preventDefault();
          const daftarTab = Array.from(
            event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')
          );
          const indeksAktif = daftarTab.findIndex(
            (tab) => tab.getAttribute("aria-selected") === "true"
          );
          const indeksBerikut =
            event.key === "Home"
              ? 0
              : event.key === "End"
                ? daftarTab.length - 1
                : (indeksAktif + (event.key === "ArrowRight" ? 1 : -1) + daftarTab.length) %
                  daftarTab.length;
          daftarTab[indeksBerikut]?.focus();
          daftarTab[indeksBerikut]?.click();
        }}
      >
        <button
          type="button"
          role="tab"
          id="tab-channel-tv"
          aria-selected={tabAktif === "tv"}
          tabIndex={tabAktif === "tv" ? 0 : -1}
          aria-controls="panel-channel-tv"
          aria-disabled={sedangSibuk || undefined}
          onClick={() => gantiTab("tv")}
          className={`${styles["tombol-tab"]} ${
            tabAktif === "tv" ? styles["tombol-tab-aktif"] : ""
          }`}
        >
          Channel TV ({daftarChannelTv.length})
        </button>

        <button
          type="button"
          role="tab"
          id="tab-channel-ott"
          aria-selected={tabAktif === "ott"}
          tabIndex={tabAktif === "ott" ? 0 : -1}
          aria-controls="panel-channel-ott"
          aria-disabled={sedangSibuk || undefined}
          onClick={() => gantiTab("ott")}
          className={`${styles["tombol-tab"]} ${
            tabAktif === "ott" ? styles["tombol-tab-aktif"] : ""
          }`}
        >
          Platform OTT ({daftarChannelOtt.length})
        </button>
      </div>

      {tabAktif === "tv" ? (
        <section
          role="tabpanel"
          id="panel-channel-tv"
          aria-labelledby="tab-channel-tv"
          className={styles["wadah-manajemen"]}
        >
          {modeForm ? (
            <div className={styles["layout-form-preview"]}>
              <form noValidate onSubmit={tanganiSimpanTv} className={styles["kartu-form"]}>
                <div className={styles["kepala-form"]}>
                  <h2 ref={refJudulForm} tabIndex={-1} className={styles["judul-form"]}>
                    {modeForm === "edit" ? "Ubah Channel TV" : "Tambah Channel TV Baru"}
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
                    <label htmlFor="channel-tv-nomor" className={styles["label-field"]}>
                      Nomor Channel
                    </label>
                    <input
                      id="channel-tv-nomor"
                      type="number"
                      min={1}
                      max={9999}
                      step={1}
                      value={formTv.nomor}
                      disabled={sedangMenyimpan}
                      onChange={(event) => {
                        setFormTv((sebelum) => ({
                          ...sebelum,
                          nomor: event.target.value,
                        }));
                        bersihkanErrorTv("nomor");
                      }}
                      aria-invalid={Boolean(errorFieldTv.nomor)}
                      aria-describedby={errorFieldTv.nomor ? "channel-tv-nomor-error" : undefined}
                      placeholder="Contoh: 146"
                      className={styles["input-teks"]}
                    />
                    <PesanErrorField id="channel-tv-nomor-error" error={errorFieldTv.nomor} />
                  </div>

                  <div className={styles["grup-field"]}>
                    <label htmlFor="channel-tv-nama" className={styles["label-field"]}>
                      Nama Channel TV
                    </label>
                    <input
                      id="channel-tv-nama"
                      type="text"
                      value={formTv.nama}
                      disabled={sedangMenyimpan}
                      onChange={(event) => {
                        setFormTv((sebelum) => ({
                          ...sebelum,
                          nama: event.target.value,
                        }));
                        bersihkanErrorTv("nama");
                      }}
                      aria-invalid={Boolean(errorFieldTv.nama)}
                      aria-describedby={errorFieldTv.nama ? "channel-tv-nama-error" : undefined}
                      placeholder="Contoh: Indosiar"
                      className={styles["input-teks"]}
                    />
                    <PesanErrorField id="channel-tv-nama-error" error={errorFieldTv.nama} />
                  </div>

                  <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                    <label htmlFor="channel-tv-sumber" className={styles["label-field"]}>
                      Sumber Data
                    </label>
                    <input
                      id="channel-tv-sumber"
                      type="text"
                      value={formTv.sumber}
                      disabled={sedangMenyimpan}
                      onChange={(event) => {
                        setFormTv((sebelum) => ({
                          ...sebelum,
                          sumber: event.target.value,
                        }));
                        bersihkanErrorTv("sumber");
                      }}
                      aria-invalid={Boolean(errorFieldTv.sumber)}
                      aria-describedby={errorFieldTv.sumber ? "channel-tv-sumber-error" : undefined}
                      placeholder="Admin CMS"
                      className={styles["input-teks"]}
                    />
                    <PesanErrorField id="channel-tv-sumber-error" error={errorFieldTv.sumber} />
                  </div>

                  <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                    <span className={styles["label-field"]}>
                      Logo / Poster Channel TV (Opsional)
                    </span>
                    <InputGambarMedia
                      key={`tv-${modeForm}-${formTv.id ?? "baru"}`}
                      id="channel-tv-gambar-url"
                      folder="channel"
                      nilai={formTv.gambarUrl}
                      onUbahNilai={(urlBaru) => {
                        setFormTv((sebelum) => ({
                          ...sebelum,
                          gambarUrl: urlBaru,
                        }));
                        bersihkanErrorTv("gambarUrl");
                      }}
                      judulPreview={formTv.nama.trim() || "Nama Channel TV"}
                      kategoriPreview="channel"
                      labelKategoriPreview="Channel TV"
                      disabled={!bolehUbah || (sedangSibuk && !sedangUnggahGambar)}
                      sedangUnggah={sedangUnggahGambar}
                      onStatusUnggahBerubah={setSedangUnggahGambar}
                      errorEksternal={errorFieldTv.gambarUrl ?? null}
                    />
                  </div>

                  <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                    <span className={styles["label-field"]}>Status Penerbitan</span>
                    <div className={styles["baris-checkbox"]}>
                      <label className={styles["label-checkbox"]}>
                        <input
                          type="checkbox"
                          checked={formTv.sudahTerbit}
                          disabled={sedangMenyimpan}
                          onChange={(event) =>
                            setFormTv((sebelum) => ({
                              ...sebelum,
                              sudahTerbit: event.target.checked,
                            }))
                          }
                          className={styles["input-checkbox"]}
                        />
                        <span>Terbitkan di daftar channel publik</span>
                      </label>
                    </div>
                  </div>
                </div>

                {errorForm ? (
                  <PesanErrorField id="channel-tv-form-error" error={errorForm} />
                ) : null}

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
                    <span>{sedangMenyimpan ? "Menyimpan..." : "Simpan Channel TV"}</span>
                  </button>
                </div>
              </form>

              <aside
                aria-label="Pratinjau langsung kartu channel TV"
                className={styles["kolom-preview"]}
              >
                <div className={styles["kartu-wadah-preview"]}>
                  <div className={styles["kepala-preview"]}>
                    <h2 className={styles["judul-preview"]}>Live Preview Channel TV</h2>
                    <span className={styles["badge-preview"]}>Langsung</span>
                  </div>

                  <GambarKonten
                    gambarUrl={urlGambarPreviewTv}
                    alt={formTv.nama.trim() || "Pratinjau channel TV"}
                    judul={formTv.nama.trim() || "Nama Channel TV"}
                    kategori="channel"
                    labelKategori="Channel TV"
                    nomorChannel={nomorPreviewTv}
                    sublabel={nomorPreviewTv ? `Nomor Channel ${nomorPreviewTv}` : undefined}
                    rasio="kartu"
                  />
                </div>
              </aside>
            </div>
          ) : (
            <>
              <div className={styles["baris-kepala-aksi"]}>
                <p className={styles["ringkasan-baris"]}>
                  Total {daftarChannelTv.length} channel TV terdaftar (
                  {daftarChannelTv.filter((item) => item.sudahTerbit).length} terbit)
                </p>

                {bolehUbah ? (
                  <button
                    type="button"
                    aria-disabled={sedangSibuk || undefined}
                    onClick={(event) => {
                      if (sedangSibuk) return;
                      catatPemicuForm(event);
                      bukaFormTambahTv();
                    }}
                    data-fokus-setelah-hapus
                    className={styles["tombol-tambah"]}
                  >
                    <Plus size={18} aria-hidden="true" />
                    <span>Tambah Channel TV</span>
                  </button>
                ) : null}
              </div>

              <KontrolTabelAdmin
                kataKunci={kataKunci}
                onUbahKataKunci={(nilai) => {
                  setKataKunci(nilai);
                  setHalaman(1);
                }}
                placeholderCari="Cari nama channel atau nomor channel..."
                labelCari="Cari channel TV"
                filterAktif={filterStatus}
                onUbahFilter={(nilai) => {
                  setFilterStatus(nilai);
                  setHalaman(1);
                }}
                opsiFilter={OPSI_FILTER_STATUS}
                labelFilter="Filter status channel TV"
                totalTampil={channelTvTersaring.length}
                totalSemua={daftarChannelTv.length}
                halamanSaatIni={halaman}
                totalBaris={channelTvTersaring.length}
                barisPerHalaman={BARIS_PER_HALAMAN}
                onUbahHalaman={setHalaman}
              >
                <div className={styles["kartu-tabel"]}>
                  <div
                    tabIndex={0}
                    role="region"
                    aria-label="Tabel daftar channel TV"
                    className={styles["bungkus-tabel"]}
                  >
                    <table className={styles["tabel-admin"]}>
                      <thead>
                        <tr>
                          <th scope="col">Nomor</th>
                          <th scope="col">Nama Channel</th>
                          <th scope="col">Media</th>
                          <th scope="col">Sumber</th>
                          <th scope="col">Status</th>
                          {bolehUbah ? (
                            <th scope="col" className={styles["kolom-aksi"]}>
                              Aksi
                            </th>
                          ) : null}
                        </tr>
                      </thead>
                      <tbody>
                        {channelTvHalaman.length === 0 ? (
                          <tr>
                            <td
                              colSpan={bolehUbah ? 6 : 5}
                              className={styles["keadaan-kosong-tabel"]}
                            >
                              Tidak ada channel TV yang cocok dengan pencarian.
                            </td>
                          </tr>
                        ) : (
                          channelTvHalaman.map((item) => (
                            <tr key={item.id}>
                              <td className={styles["sel-angka"]}>
                                <span className={styles["teks-primer"]}>{item.nomor}</span>
                              </td>
                              <td>
                                <div className={styles["sel-utama"]}>
                                  <span className={styles["teks-primer"]}>{item.nama}</span>
                                </div>
                              </td>
                              <td>
                                <span
                                  className={`${styles["lencana-status"]} ${styles["status-kategori"]}`}
                                >
                                  {item.gambarUrl ? "Logo Khusus" : "Poster Otomatis"}
                                </span>
                              </td>
                              <td>
                                <span className={styles["teks-sekunder"]}>{item.sumber}</span>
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
                                <td className={styles["kolom-aksi"]}>
                                  <div className={styles["daftar-aksi-baris"]}>
                                    <button
                                      type="button"
                                      aria-disabled={sedangSibuk || undefined}
                                      onClick={() => tanganiToggleTerbitTv(item)}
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
                                        bukaFormEditTv(item);
                                      }}
                                      aria-label={`Ubah channel ${item.nama}`}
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
                                            tipe: "tv",
                                            id: item.id,
                                            nama: item.nama,
                                          });
                                      }}
                                      aria-label={`Hapus channel ${item.nama}`}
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
        </section>
      ) : (
        <section
          role="tabpanel"
          id="panel-channel-ott"
          aria-labelledby="tab-channel-ott"
          className={styles["wadah-manajemen"]}
        >
          {modeForm ? (
            <div className={styles["layout-form-preview"]}>
              <form noValidate onSubmit={tanganiSimpanOtt} className={styles["kartu-form"]}>
                <div className={styles["kepala-form"]}>
                  <h2 ref={refJudulForm} tabIndex={-1} className={styles["judul-form"]}>
                    {modeForm === "edit" ? "Ubah Platform OTT" : "Tambah Platform OTT Baru"}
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
                    <label htmlFor="channel-ott-nama" className={styles["label-field"]}>
                      Nama Platform OTT
                    </label>
                    <input
                      id="channel-ott-nama"
                      type="text"
                      value={formOtt.nama}
                      disabled={sedangMenyimpan}
                      onChange={(event) => {
                        const namaBaru = event.target.value;
                        setFormOtt((sebelum) => ({
                          ...sebelum,
                          nama: namaBaru,
                          slug: slugManualOtt ? sebelum.slug : normalisasiSlug(namaBaru),
                        }));
                        bersihkanErrorOtt("nama");
                      }}
                      aria-invalid={Boolean(errorFieldOtt.nama)}
                      aria-describedby={errorFieldOtt.nama ? "channel-ott-nama-error" : undefined}
                      placeholder="Contoh: Vidio"
                      className={styles["input-teks"]}
                    />
                    <PesanErrorField id="channel-ott-nama-error" error={errorFieldOtt.nama} />
                  </div>

                  <div className={styles["grup-field"]}>
                    <label htmlFor="channel-ott-slug" className={styles["label-field"]}>
                      Slug Platform OTT
                    </label>
                    <input
                      id="channel-ott-slug"
                      type="text"
                      value={formOtt.slug}
                      disabled={sedangMenyimpan}
                      onChange={(event) => {
                        setSlugManualOtt(true);
                        setFormOtt((sebelum) => ({
                          ...sebelum,
                          slug: event.target.value,
                        }));
                        bersihkanErrorOtt("slug");
                      }}
                      aria-invalid={Boolean(errorFieldOtt.slug)}
                      aria-describedby={errorFieldOtt.slug ? "channel-ott-slug-error" : undefined}
                      placeholder="vidio"
                      className={styles["input-teks"]}
                    />
                    <PesanErrorField id="channel-ott-slug-error" error={errorFieldOtt.slug} />
                  </div>

                  <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                    <label htmlFor="channel-ott-sumber" className={styles["label-field"]}>
                      Sumber Data
                    </label>
                    <input
                      id="channel-ott-sumber"
                      type="text"
                      value={formOtt.sumber}
                      disabled={sedangMenyimpan}
                      onChange={(event) => {
                        setFormOtt((sebelum) => ({
                          ...sebelum,
                          sumber: event.target.value,
                        }));
                        bersihkanErrorOtt("sumber");
                      }}
                      aria-invalid={Boolean(errorFieldOtt.sumber)}
                      aria-describedby={
                        errorFieldOtt.sumber ? "channel-ott-sumber-error" : undefined
                      }
                      placeholder="Admin CMS"
                      className={styles["input-teks"]}
                    />
                    <PesanErrorField id="channel-ott-sumber-error" error={errorFieldOtt.sumber} />
                  </div>

                  <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                    <span className={styles["label-field"]}>
                      Logo / Poster Platform OTT (Opsional)
                    </span>
                    <InputGambarMedia
                      key={`ott-${modeForm}-${formOtt.id ?? "baru"}`}
                      id="channel-ott-gambar-url"
                      folder="channel"
                      nilai={formOtt.gambarUrl}
                      onUbahNilai={(urlBaru) => {
                        setFormOtt((sebelum) => ({
                          ...sebelum,
                          gambarUrl: urlBaru,
                        }));
                        bersihkanErrorOtt("gambarUrl");
                      }}
                      judulPreview={formOtt.nama.trim() || "Nama Platform OTT"}
                      kategoriPreview="ott"
                      labelKategoriPreview="Platform OTT"
                      disabled={!bolehUbah || (sedangSibuk && !sedangUnggahGambar)}
                      sedangUnggah={sedangUnggahGambar}
                      onStatusUnggahBerubah={setSedangUnggahGambar}
                      errorEksternal={errorFieldOtt.gambarUrl ?? null}
                    />
                  </div>

                  <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                    <span className={styles["label-field"]}>Status Penerbitan</span>
                    <div className={styles["baris-checkbox"]}>
                      <label className={styles["label-checkbox"]}>
                        <input
                          type="checkbox"
                          checked={formOtt.sudahTerbit}
                          disabled={sedangMenyimpan}
                          onChange={(event) =>
                            setFormOtt((sebelum) => ({
                              ...sebelum,
                              sudahTerbit: event.target.checked,
                            }))
                          }
                          className={styles["input-checkbox"]}
                        />
                        <span>Terbitkan di daftar OTT publik</span>
                      </label>
                    </div>
                  </div>
                </div>

                {errorForm ? (
                  <PesanErrorField id="channel-ott-form-error" error={errorForm} />
                ) : null}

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
                    <span>{sedangMenyimpan ? "Menyimpan..." : "Simpan Platform OTT"}</span>
                  </button>
                </div>
              </form>

              <aside
                aria-label="Pratinjau langsung kartu platform OTT"
                className={styles["kolom-preview"]}
              >
                <div className={styles["kartu-wadah-preview"]}>
                  <div className={styles["kepala-preview"]}>
                    <h2 className={styles["judul-preview"]}>Live Preview Platform OTT</h2>
                    <span className={styles["badge-preview"]}>Langsung</span>
                  </div>

                  <GambarKonten
                    gambarUrl={urlGambarPreviewOtt}
                    alt={formOtt.nama.trim() || "Pratinjau platform OTT"}
                    judul={formOtt.nama.trim() || "Nama Platform OTT"}
                    kategori="ott"
                    labelKategori="Platform OTT"
                    sublabel={formOtt.slug.trim() || undefined}
                    rasio="kartu"
                  />
                </div>
              </aside>
            </div>
          ) : (
            <>
              <div className={styles["baris-kepala-aksi"]}>
                <p className={styles["ringkasan-baris"]}>
                  Total {daftarChannelOtt.length} platform OTT terdaftar (
                  {daftarChannelOtt.filter((item) => item.sudahTerbit).length} terbit)
                </p>

                {bolehUbah ? (
                  <button
                    type="button"
                    aria-disabled={sedangSibuk || undefined}
                    onClick={(event) => {
                      if (sedangSibuk) return;
                      catatPemicuForm(event);
                      bukaFormTambahOtt();
                    }}
                    data-fokus-setelah-hapus
                    className={styles["tombol-tambah"]}
                  >
                    <Plus size={18} aria-hidden="true" />
                    <span>Tambah Platform OTT</span>
                  </button>
                ) : null}
              </div>

              <KontrolTabelAdmin
                kataKunci={kataKunci}
                onUbahKataKunci={(nilai) => {
                  setKataKunci(nilai);
                  setHalaman(1);
                }}
                placeholderCari="Cari nama platform atau slug..."
                labelCari="Cari platform OTT"
                filterAktif={filterStatus}
                onUbahFilter={(nilai) => {
                  setFilterStatus(nilai);
                  setHalaman(1);
                }}
                opsiFilter={OPSI_FILTER_STATUS}
                labelFilter="Filter status platform OTT"
                totalTampil={channelOttTersaring.length}
                totalSemua={daftarChannelOtt.length}
                halamanSaatIni={halaman}
                totalBaris={channelOttTersaring.length}
                barisPerHalaman={BARIS_PER_HALAMAN}
                onUbahHalaman={setHalaman}
              >
                <div className={styles["kartu-tabel"]}>
                  <div
                    tabIndex={0}
                    role="region"
                    aria-label="Tabel daftar platform OTT"
                    className={styles["bungkus-tabel"]}
                  >
                    <table className={styles["tabel-admin"]}>
                      <thead>
                        <tr>
                          <th scope="col">Nama Platform</th>
                          <th scope="col">Tipe</th>
                          <th scope="col">Media</th>
                          <th scope="col">Sumber</th>
                          <th scope="col">Status</th>
                          {bolehUbah ? (
                            <th scope="col" className={styles["kolom-aksi"]}>
                              Aksi
                            </th>
                          ) : null}
                        </tr>
                      </thead>
                      <tbody>
                        {channelOttHalaman.length === 0 ? (
                          <tr>
                            <td
                              colSpan={bolehUbah ? 6 : 5}
                              className={styles["keadaan-kosong-tabel"]}
                            >
                              Tidak ada platform OTT yang cocok dengan pencarian.
                            </td>
                          </tr>
                        ) : (
                          channelOttHalaman.map((item) => (
                            <tr key={item.id}>
                              <td>
                                <div className={styles["sel-utama"]}>
                                  <span className={styles["teks-primer"]}>{item.nama}</span>
                                  <span className={styles["teks-sekunder"]}>{item.slug}</span>
                                </div>
                              </td>
                              <td>
                                <span
                                  className={`${styles["lencana-status"]} ${styles["status-kategori"]}`}
                                >
                                  {item.tipe.toUpperCase()}
                                </span>
                              </td>
                              <td>
                                <span
                                  className={`${styles["lencana-status"]} ${styles["status-kategori"]}`}
                                >
                                  {item.gambarUrl ? "Logo Khusus" : "Poster Otomatis"}
                                </span>
                              </td>
                              <td>
                                <span className={styles["teks-sekunder"]}>{item.sumber}</span>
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
                                <td className={styles["kolom-aksi"]}>
                                  <div className={styles["daftar-aksi-baris"]}>
                                    <button
                                      type="button"
                                      aria-disabled={sedangSibuk || undefined}
                                      onClick={() => tanganiToggleTerbitOtt(item)}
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
                                        bukaFormEditOtt(item);
                                      }}
                                      aria-label={`Ubah platform ${item.nama}`}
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
                                            tipe: "ott",
                                            id: item.id,
                                            nama: item.nama,
                                          });
                                      }}
                                      aria-label={`Hapus platform ${item.nama}`}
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
        </section>
      )}

      {bolehUbah ? (
        <ModalKonfirmasiHapus
          terbuka={Boolean(targetHapus)}
          judul={targetHapus?.tipe === "ott" ? "Hapus Platform OTT" : "Hapus Channel TV"}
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
