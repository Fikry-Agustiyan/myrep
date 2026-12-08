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
  hapusAddonOttAdmin,
  hapusAddonPerangkatAdmin,
  simpanAddonOttAdmin,
  simpanAddonPerangkatAdmin,
  ubahTerbitAddonOttAdmin,
  ubahTerbitAddonPerangkatAdmin,
  type BarisAddonOttAdmin,
  type BarisAddonPerangkatAdmin,
  type MasukanAddonOttAdmin,
  type MasukanAddonPerangkatAdmin,
} from "@/lib/admin/aksi-konten-lain";
import type { PeranAdmin } from "@/lib/admin/rbac";
import { formatRupiah } from "@/lib/validasi/harga-dan-ppn";
import {
  KODE_ERROR,
  buatResponsError,
  type ResponsError,
} from "@/lib/validasi/kode-error";
import {
  parseDaftarBaris,
  petakanErrorSkemaAdmin,
  skemaAddonOttAdmin,
  skemaAddonPerangkatAdmin,
} from "@/lib/validasi/skema-admin";
import { normalisasiSlugLokasi } from "@/lib/validasi/url-dan-formulir";
import styles from "./manajemen-tabel.module.css";

export interface PropsManajemenAddon {
  daftarAddonPerangkatAwal: BarisAddonPerangkatAdmin[];
  daftarAddonOttAwal: BarisAddonOttAdmin[];
  peran: PeranAdmin;
}

type TabAddon = "perangkat" | "ott";

interface StateFormAddonPerangkat {
  id?: string;
  nama: string;
  slug: string;
  hargaBulananIdr: string;
  hargaCoretIdr: string;
  hargaTermasukPpn: boolean;
  benefitTeks: string;
  catatan: string;
  sumber: string;
  sudahTerbit: boolean;
}

interface StateFormAddonOtt {
  id?: string;
  nama: string;
  slug: string;
  hargaBulananIdr: string;
  hargaCoretIdr: string;
  hargaTermasukPpn: boolean;
  catatan: string;
  sumber: string;
  sudahTerbit: boolean;
}

type KunciFieldAddonPerangkat =
  | "nama"
  | "slug"
  | "hargaBulananIdr"
  | "hargaCoretIdr"
  | "benefit"
  | "catatan"
  | "sumber";

type KunciFieldAddonOtt =
  | "nama"
  | "slug"
  | "hargaBulananIdr"
  | "hargaCoretIdr"
  | "catatan"
  | "sumber";

const OPSI_FILTER_STATUS_ADDON: readonly OpsiFilterTabel[] = [
  { value: "", label: "Semua Status" },
  { value: "terbit", label: "Terbit" },
  { value: "draf", label: "Draf" },
];

function buatSlugAman(teks: string): string {
  return normalisasiSlugLokasi(teks).slice(0, 160).replace(/-+$/, "");
}

function buatFormKosongPerangkat(): StateFormAddonPerangkat {
  return {
    nama: "",
    slug: "",
    hargaBulananIdr: "",
    hargaCoretIdr: "",
    hargaTermasukPpn: false,
    benefitTeks: "",
    catatan: "",
    sumber: "Admin CMS",
    sudahTerbit: false,
  };
}

function buatFormPerangkatDariBaris(
  item: BarisAddonPerangkatAdmin
): StateFormAddonPerangkat {
  return {
    id: item.id,
    nama: item.nama,
    slug: item.slug,
    hargaBulananIdr: String(item.hargaBulananIdr),
    hargaCoretIdr:
      item.hargaCoretIdr !== null ? String(item.hargaCoretIdr) : "",
    hargaTermasukPpn: item.hargaTermasukPpn,
    benefitTeks: item.benefit.join("\n"),
    catatan: item.catatan ?? "",
    sumber: item.sumber,
    sudahTerbit: item.sudahTerbit,
  };
}

function buatFormKosongOtt(): StateFormAddonOtt {
  return {
    nama: "",
    slug: "",
    hargaBulananIdr: "",
    hargaCoretIdr: "",
    hargaTermasukPpn: false,
    catatan: "",
    sumber: "Admin CMS",
    sudahTerbit: false,
  };
}

function buatFormOttDariBaris(item: BarisAddonOttAdmin): StateFormAddonOtt {
  return {
    id: item.id,
    nama: item.nama,
    slug: item.slug,
    hargaBulananIdr: String(item.hargaBulananIdr),
    hargaCoretIdr:
      item.hargaCoretIdr !== null ? String(item.hargaCoretIdr) : "",
    hargaTermasukPpn: item.hargaTermasukPpn,
    catatan: item.catatan ?? "",
    sumber: item.sumber,
    sudahTerbit: item.sudahTerbit,
  };
}

function parseAngkaWajib(nilai: string): number {
  const bersih = nilai.trim();
  if (!bersih) {
    return NaN;
  }
  const angka = Number(bersih);
  return Number.isFinite(angka) ? angka : NaN;
}

function parseAngkaOpsional(nilai: string): number | null {
  const bersih = nilai.trim();
  if (!bersih) {
    return null;
  }
  const angka = Number(bersih);
  return Number.isFinite(angka) ? angka : NaN;
}

export function ManajemenAddon({
  daftarAddonPerangkatAwal,
  daftarAddonOttAwal,
  peran,
}: PropsManajemenAddon) {
  const router = useRouter();
  const bolehUbah = peran === "admin" || peran === "editor";

  const [tabAktif, setTabAktif] = useState<TabAddon>("perangkat");
  const [daftarPerangkat, setDaftarPerangkat] =
    useState<BarisAddonPerangkatAdmin[]>(daftarAddonPerangkatAwal);
  const [daftarOtt, setDaftarOtt] =
    useState<BarisAddonOttAdmin[]>(daftarAddonOttAwal);

  const [kataKunci, setKataKunci] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [halaman, setHalaman] = useState(1);

  const [modeForm, setModeForm] = useState<"tambah" | "edit" | null>(null);
  const [formPerangkat, setFormPerangkat] = useState<StateFormAddonPerangkat>(
    () => buatFormKosongPerangkat()
  );
  const [formOtt, setFormOtt] = useState<StateFormAddonOtt>(() =>
    buatFormKosongOtt()
  );
  const [slugManualPerangkat, setSlugManualPerangkat] = useState(false);
  const [slugManualOtt, setSlugManualOtt] = useState(false);

  const [errorFieldPerangkat, setErrorFieldPerangkat] = useState<
    Partial<Record<KunciFieldAddonPerangkat, ResponsError>>
  >({});
  const [errorFieldOtt, setErrorFieldOtt] = useState<
    Partial<Record<KunciFieldAddonOtt, ResponsError>>
  >({});
  const [errorForm, setErrorForm] = useState<ResponsError | null>(null);
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const [sedangToggleId, setSedangToggleId] = useState<string | null>(null);
  const [targetHapus, setTargetHapus] = useState<{
    tipe: TabAddon;
    id: string;
    nama: string;
  } | null>(null);
  const [sedangMenghapus, setSedangMenghapus] = useState(false);
  const { toast, tampilkanToast, tutupToast } = useToastAdmin();

  const perangkatTersaring = useMemo(() => {
    const kueri = kataKunci.trim().toLowerCase();
    return daftarPerangkat.filter((item) => {
      if (filterStatus === "terbit" && !item.sudahTerbit) {
        return false;
      }
      if (filterStatus === "draf" && item.sudahTerbit) {
        return false;
      }
      if (!kueri) {
        return true;
      }
      return [item.nama, item.slug, item.catatan ?? "", ...item.benefit]
        .join(" ")
        .toLowerCase()
        .includes(kueri);
    });
  }, [daftarPerangkat, kataKunci, filterStatus]);

  const ottTersaring = useMemo(() => {
    const kueri = kataKunci.trim().toLowerCase();
    return daftarOtt.filter((item) => {
      if (filterStatus === "terbit" && !item.sudahTerbit) {
        return false;
      }
      if (filterStatus === "draf" && item.sudahTerbit) {
        return false;
      }
      if (!kueri) {
        return true;
      }
      return [item.nama, item.slug, item.catatan ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(kueri);
    });
  }, [daftarOtt, kataKunci, filterStatus]);

  const perangkatHalaman = useMemo(
    () => potongDataHalaman(perangkatTersaring, halaman, BARIS_PER_HALAMAN),
    [perangkatTersaring, halaman]
  );

  const ottHalaman = useMemo(
    () => potongDataHalaman(ottTersaring, halaman, BARIS_PER_HALAMAN),
    [ottTersaring, halaman]
  );

  const bersihkanErrorPerangkat =
    buatPembersihErrorForm<KunciFieldAddonPerangkat>(
      setErrorFieldPerangkat,
      setErrorForm
    );

  const bersihkanErrorOtt = buatPembersihErrorForm<KunciFieldAddonOtt>(
    setErrorFieldOtt,
    setErrorForm
  );

  function gantiTab(tabBaru: TabAddon) {
    if (tabBaru === tabAktif) {
      return;
    }
    setTabAktif(tabBaru);
    setModeForm(null);
    setKataKunci("");
    setFilterStatus("");
    setHalaman(1);
    setErrorFieldPerangkat({});
    setErrorFieldOtt({});
    setErrorForm(null);
    setTargetHapus(null);
  }

  function bukaFormTambahPerangkat() {
    if (!bolehUbah) {
      return;
    }
    setFormPerangkat(buatFormKosongPerangkat());
    setSlugManualPerangkat(false);
    setErrorFieldPerangkat({});
    setErrorForm(null);
    setModeForm("tambah");
  }

  function bukaFormEditPerangkat(item: BarisAddonPerangkatAdmin) {
    if (!bolehUbah) {
      return;
    }
    setFormPerangkat(buatFormPerangkatDariBaris(item));
    setSlugManualPerangkat(true);
    setErrorFieldPerangkat({});
    setErrorForm(null);
    setModeForm("edit");
  }

  function bukaFormTambahOtt() {
    if (!bolehUbah) {
      return;
    }
    setFormOtt(buatFormKosongOtt());
    setSlugManualOtt(false);
    setErrorFieldOtt({});
    setErrorForm(null);
    setModeForm("tambah");
  }

  function bukaFormEditOtt(item: BarisAddonOttAdmin) {
    if (!bolehUbah) {
      return;
    }
    setFormOtt(buatFormOttDariBaris(item));
    setSlugManualOtt(true);
    setErrorFieldOtt({});
    setErrorForm(null);
    setModeForm("edit");
  }

  function tutupForm() {
    setModeForm(null);
    setErrorFieldPerangkat({});
    setErrorFieldOtt({});
    setErrorForm(null);
  }

  async function tanganiSimpanPerangkat(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bolehUbah) {
      return;
    }

    setErrorFieldPerangkat({});
    setErrorForm(null);

    const payload: MasukanAddonPerangkatAdmin = {
      id: formPerangkat.id,
      nama: formPerangkat.nama,
      slug: formPerangkat.slug,
      hargaBulananIdr: parseAngkaWajib(formPerangkat.hargaBulananIdr),
      hargaCoretIdr: parseAngkaOpsional(formPerangkat.hargaCoretIdr),
      hargaTermasukPpn: formPerangkat.hargaTermasukPpn,
      benefit: parseDaftarBaris(formPerangkat.benefitTeks),
      catatan: formPerangkat.catatan || null,
      sumber: formPerangkat.sumber,
      sudahTerbit: formPerangkat.sudahTerbit,
    };

    const validasiKlien = skemaAddonPerangkatAdmin.safeParse(payload);
    if (!validasiKlien.success) {
      setErrorFieldPerangkat(
        petakanErrorSkemaAdmin<KunciFieldAddonPerangkat>(
          validasiKlien.error.issues
        )
      );
      setErrorForm(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    setSedangMenyimpan(true);

    try {
      const hasil = await simpanAddonPerangkatAdmin(validasiKlien.data);
      if (!hasil.sukses) {
        setErrorForm(hasil.error);
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarPerangkat((sebelum) => {
        const indeks = sebelum.findIndex((baris) => baris.id === hasil.data.id);
        if (indeks >= 0) {
          const salinan = [...sebelum];
          salinan[indeks] = hasil.data;
          return salinan;
        }
        return [hasil.data, ...sebelum];
      });
      if (!formPerangkat.id) {
        setHalaman(1);
      }

      setModeForm(null);
      tampilkanToast(`Add-on perangkat "${hasil.data.nama}" berhasil disimpan.`);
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
    if (!bolehUbah) {
      return;
    }

    setErrorFieldOtt({});
    setErrorForm(null);

    const payload: MasukanAddonOttAdmin = {
      id: formOtt.id,
      nama: formOtt.nama,
      slug: formOtt.slug,
      hargaBulananIdr: parseAngkaWajib(formOtt.hargaBulananIdr),
      hargaCoretIdr: parseAngkaOpsional(formOtt.hargaCoretIdr),
      hargaTermasukPpn: formOtt.hargaTermasukPpn,
      catatan: formOtt.catatan || null,
      sumber: formOtt.sumber,
      sudahTerbit: formOtt.sudahTerbit,
    };

    const validasiKlien = skemaAddonOttAdmin.safeParse(payload);
    if (!validasiKlien.success) {
      setErrorFieldOtt(
        petakanErrorSkemaAdmin<KunciFieldAddonOtt>(validasiKlien.error.issues)
      );
      setErrorForm(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    setSedangMenyimpan(true);

    try {
      const hasil = await simpanAddonOttAdmin(validasiKlien.data);
      if (!hasil.sukses) {
        setErrorForm(hasil.error);
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarOtt((sebelum) => {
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
      tampilkanToast(`Add-on OTT "${hasil.data.nama}" berhasil disimpan.`);
      router.refresh();
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorForm(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangMenyimpan(false);
    }
  }

  async function tanganiToggleTerbitPerangkat(item: BarisAddonPerangkatAdmin) {
    if (!bolehUbah) {
      return;
    }

    setSedangToggleId(item.id);

    try {
      const hasil = await ubahTerbitAddonPerangkatAdmin(
        item.id,
        !item.sudahTerbit
      );
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarPerangkat((sebelum) =>
        sebelum.map((baris) =>
          baris.id === hasil.data.id ? hasil.data : baris
        )
      );
      tampilkanToast(
        hasil.data.sudahTerbit
          ? `Add-on perangkat "${hasil.data.nama}" berhasil diterbitkan.`
          : `Add-on perangkat "${hasil.data.nama}" diubah menjadi draf.`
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

  async function tanganiToggleTerbitOtt(item: BarisAddonOttAdmin) {
    if (!bolehUbah) {
      return;
    }

    setSedangToggleId(item.id);

    try {
      const hasil = await ubahTerbitAddonOttAdmin(item.id, !item.sudahTerbit);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarOtt((sebelum) =>
        sebelum.map((baris) =>
          baris.id === hasil.data.id ? hasil.data : baris
        )
      );
      tampilkanToast(
        hasil.data.sudahTerbit
          ? `Add-on OTT "${hasil.data.nama}" berhasil diterbitkan.`
          : `Add-on OTT "${hasil.data.nama}" diubah menjadi draf.`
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
      if (targetHapus.tipe === "perangkat") {
        const hasil = await hapusAddonPerangkatAdmin(targetHapus.id);
        if (!hasil.sukses) {
          tampilkanToast(hasil.error.pesan, "error");
          return;
        }

        const sisa = daftarPerangkat.filter(
          (baris) => baris.id !== hasil.data.id
        );
        setDaftarPerangkat(sisa);
        setTargetHapus(null);
        const totalHalamanBaru = Math.max(
          1,
          Math.ceil(sisa.length / BARIS_PER_HALAMAN)
        );
        if (halaman > totalHalamanBaru) {
          setHalaman(totalHalamanBaru);
        }
        tampilkanToast(
          `Add-on perangkat "${hasil.data.nama}" berhasil dihapus.`
        );
      } else {
        const hasil = await hapusAddonOttAdmin(targetHapus.id);
        if (!hasil.sukses) {
          tampilkanToast(hasil.error.pesan, "error");
          return;
        }

        const sisa = daftarOtt.filter((baris) => baris.id !== hasil.data.id);
        setDaftarOtt(sisa);
        setTargetHapus(null);
        const totalHalamanBaru = Math.max(
          1,
          Math.ceil(sisa.length / BARIS_PER_HALAMAN)
        );
        if (halaman > totalHalamanBaru) {
          setHalaman(totalHalamanBaru);
        }
        tampilkanToast(`Add-on OTT "${hasil.data.nama}" berhasil dihapus.`);
      }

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
            penerbitan, dan hapus add-on dinonaktifkan.
          </span>
        </div>
      ) : null}

      <div
        role="tablist"
        aria-label="Pilih kategori add-on"
        className={styles["baris-tab"]}
      >
        <button
          type="button"
          role="tab"
          id="tab-addon-perangkat"
          aria-selected={tabAktif === "perangkat"}
          aria-controls="panel-addon-perangkat"
          onClick={() => gantiTab("perangkat")}
          className={`${styles["tombol-tab"]} ${
            tabAktif === "perangkat" ? styles["tombol-tab-aktif"] : ""
          }`}
        >
          Add-on Perangkat ({daftarPerangkat.length})
        </button>

        <button
          type="button"
          role="tab"
          id="tab-addon-ott"
          aria-selected={tabAktif === "ott"}
          aria-controls="panel-addon-ott"
          onClick={() => gantiTab("ott")}
          className={`${styles["tombol-tab"]} ${
            tabAktif === "ott" ? styles["tombol-tab-aktif"] : ""
          }`}
        >
          Add-on OTT ({daftarOtt.length})
        </button>
      </div>

      {tabAktif === "perangkat" ? (
        <section
          role="tabpanel"
          id="panel-addon-perangkat"
          aria-labelledby="tab-addon-perangkat"
          className={styles["wadah-manajemen"]}
        >
          {modeForm ? (
            <form
              noValidate
              onSubmit={tanganiSimpanPerangkat}
              className={styles["kartu-form"]}
            >
              <div className={styles["kepala-form"]}>
                <h2 className={styles["judul-form"]}>
                  {modeForm === "edit"
                    ? "Ubah Add-on Perangkat"
                    : "Tambah Add-on Perangkat Baru"}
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
                  <label
                    htmlFor="addon-perangkat-nama"
                    className={styles["label-field"]}
                  >
                    Nama Add-on Perangkat
                  </label>
                  <input
                    id="addon-perangkat-nama"
                    type="text"
                    value={formPerangkat.nama}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      const namaBaru = event.target.value;
                      setFormPerangkat((sebelum) => ({
                        ...sebelum,
                        nama: namaBaru,
                        slug: slugManualPerangkat
                          ? sebelum.slug
                          : buatSlugAman(namaBaru),
                      }));
                      bersihkanErrorPerangkat("nama");
                    }}
                    aria-invalid={Boolean(errorFieldPerangkat.nama)}
                    aria-describedby={
                      errorFieldPerangkat.nama
                        ? "addon-perangkat-nama-error"
                        : undefined
                    }
                    placeholder="Contoh: Wifi Mesh - Dua Wi-Fi Router"
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="addon-perangkat-nama-error"
                    error={errorFieldPerangkat.nama}
                  />
                </div>

                <div className={styles["grup-field"]}>
                  <label
                    htmlFor="addon-perangkat-slug"
                    className={styles["label-field"]}
                  >
                    Slug Add-on Perangkat
                  </label>
                  <input
                    id="addon-perangkat-slug"
                    type="text"
                    value={formPerangkat.slug}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setSlugManualPerangkat(true);
                      setFormPerangkat((sebelum) => ({
                        ...sebelum,
                        slug: event.target.value,
                      }));
                      bersihkanErrorPerangkat("slug");
                    }}
                    aria-invalid={Boolean(errorFieldPerangkat.slug)}
                    aria-describedby={
                      errorFieldPerangkat.slug
                        ? "addon-perangkat-slug-error"
                        : undefined
                    }
                    placeholder="wifi-mesh"
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="addon-perangkat-slug-error"
                    error={errorFieldPerangkat.slug}
                  />
                </div>

                <div className={styles["grup-field"]}>
                  <label
                    htmlFor="addon-perangkat-harga"
                    className={styles["label-field"]}
                  >
                    Harga Bulanan (IDR)
                  </label>
                  <input
                    id="addon-perangkat-harga"
                    type="number"
                    min={1}
                    max={100000000}
                    step={1}
                    value={formPerangkat.hargaBulananIdr}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormPerangkat((sebelum) => ({
                        ...sebelum,
                        hargaBulananIdr: event.target.value,
                      }));
                      bersihkanErrorPerangkat("hargaBulananIdr");
                    }}
                    aria-invalid={Boolean(errorFieldPerangkat.hargaBulananIdr)}
                    aria-describedby={
                      errorFieldPerangkat.hargaBulananIdr
                        ? "addon-perangkat-harga-error"
                        : undefined
                    }
                    placeholder="Contoh: 80000"
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="addon-perangkat-harga-error"
                    error={errorFieldPerangkat.hargaBulananIdr}
                  />
                </div>

                <div className={styles["grup-field"]}>
                  <label
                    htmlFor="addon-perangkat-harga-coret"
                    className={styles["label-field"]}
                  >
                    Harga Coret (IDR, Opsional)
                  </label>
                  <input
                    id="addon-perangkat-harga-coret"
                    type="number"
                    min={1}
                    max={100000000}
                    step={1}
                    value={formPerangkat.hargaCoretIdr}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormPerangkat((sebelum) => ({
                        ...sebelum,
                        hargaCoretIdr: event.target.value,
                      }));
                      bersihkanErrorPerangkat("hargaCoretIdr");
                    }}
                    aria-invalid={Boolean(errorFieldPerangkat.hargaCoretIdr)}
                    aria-describedby={
                      errorFieldPerangkat.hargaCoretIdr
                        ? "addon-perangkat-harga-coret-error"
                        : undefined
                    }
                    placeholder="Kosongkan jika tidak ada diskon"
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="addon-perangkat-harga-coret-error"
                    error={errorFieldPerangkat.hargaCoretIdr}
                  />
                </div>

                <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                  <label
                    htmlFor="addon-perangkat-benefit"
                    className={styles["label-field"]}
                  >
                    Daftar Benefit (Satu poin per baris)
                  </label>
                  <textarea
                    id="addon-perangkat-benefit"
                    value={formPerangkat.benefitTeks}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormPerangkat((sebelum) => ({
                        ...sebelum,
                        benefitTeks: event.target.value,
                      }));
                      bersihkanErrorPerangkat("benefit");
                    }}
                    aria-invalid={Boolean(errorFieldPerangkat.benefit)}
                    aria-describedby={
                      errorFieldPerangkat.benefit
                        ? "addon-perangkat-benefit-error"
                        : undefined
                    }
                    placeholder="Tulis satu poin benefit per baris"
                    className={styles["input-textarea"]}
                  />
                  <PesanErrorField
                    id="addon-perangkat-benefit-error"
                    error={errorFieldPerangkat.benefit}
                  />
                </div>

                <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                  <label
                    htmlFor="addon-perangkat-catatan"
                    className={styles["label-field"]}
                  >
                    Catatan (Opsional)
                  </label>
                  <textarea
                    id="addon-perangkat-catatan"
                    value={formPerangkat.catatan}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormPerangkat((sebelum) => ({
                        ...sebelum,
                        catatan: event.target.value,
                      }));
                      bersihkanErrorPerangkat("catatan");
                    }}
                    aria-invalid={Boolean(errorFieldPerangkat.catatan)}
                    aria-describedby={
                      errorFieldPerangkat.catatan
                        ? "addon-perangkat-catatan-error"
                        : undefined
                    }
                    placeholder="Catatan spesifikasi atau syarat perangkat"
                    className={styles["input-textarea"]}
                  />
                  <PesanErrorField
                    id="addon-perangkat-catatan-error"
                    error={errorFieldPerangkat.catatan}
                  />
                </div>

                <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                  <label
                    htmlFor="addon-perangkat-sumber"
                    className={styles["label-field"]}
                  >
                    Sumber Data
                  </label>
                  <input
                    id="addon-perangkat-sumber"
                    type="text"
                    value={formPerangkat.sumber}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormPerangkat((sebelum) => ({
                        ...sebelum,
                        sumber: event.target.value,
                      }));
                      bersihkanErrorPerangkat("sumber");
                    }}
                    aria-invalid={Boolean(errorFieldPerangkat.sumber)}
                    aria-describedby={
                      errorFieldPerangkat.sumber
                        ? "addon-perangkat-sumber-error"
                        : undefined
                    }
                    placeholder="Admin CMS"
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="addon-perangkat-sumber-error"
                    error={errorFieldPerangkat.sumber}
                  />
                </div>

                <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                  <span className={styles["label-field"]}>Pengaturan Harga &amp; Terbit</span>
                  <div className={styles["baris-checkbox"]}>
                    <label className={styles["label-checkbox"]}>
                      <input
                        type="checkbox"
                        checked={formPerangkat.hargaTermasukPpn}
                        disabled={sedangMenyimpan}
                        onChange={(event) =>
                          setFormPerangkat((sebelum) => ({
                            ...sebelum,
                            hargaTermasukPpn: event.target.checked,
                          }))
                        }
                        className={styles["input-checkbox"]}
                      />
                      <span>Harga sudah termasuk PPN 11%</span>
                    </label>

                    <label className={styles["label-checkbox"]}>
                      <input
                        type="checkbox"
                        checked={formPerangkat.sudahTerbit}
                        disabled={sedangMenyimpan}
                        onChange={(event) =>
                          setFormPerangkat((sebelum) => ({
                            ...sebelum,
                            sudahTerbit: event.target.checked,
                          }))
                        }
                        className={styles["input-checkbox"]}
                      />
                      <span>Terbitkan di halaman add-on publik</span>
                    </label>
                  </div>
                </div>
              </div>

              {errorForm ? (
                <PesanErrorField id="addon-perangkat-form-error" error={errorForm} />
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
                    {sedangMenyimpan
                      ? "Menyimpan..."
                      : "Simpan Add-on Perangkat"}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className={styles["baris-kepala-aksi"]}>
                <p className={styles["ringkasan-baris"]}>
                  Total {daftarPerangkat.length} add-on perangkat terdaftar (
                  {daftarPerangkat.filter((item) => item.sudahTerbit).length}{" "}
                  terbit)
                </p>

                {bolehUbah ? (
                  <button
                    type="button"
                    onClick={bukaFormTambahPerangkat}
                    className={styles["tombol-tambah"]}
                  >
                    <Plus size={18} aria-hidden="true" />
                    <span>Tambah Add-on Perangkat</span>
                  </button>
                ) : null}
              </div>

              <KontrolTabelAdmin
                kataKunci={kataKunci}
                onUbahKataKunci={(nilai) => {
                  setKataKunci(nilai);
                  setHalaman(1);
                }}
                placeholderCari="Cari nama, slug, benefit, atau catatan perangkat..."
                labelCari="Cari add-on perangkat"
                filterAktif={filterStatus}
                onUbahFilter={(nilai) => {
                  setFilterStatus(nilai);
                  setHalaman(1);
                }}
                opsiFilter={OPSI_FILTER_STATUS_ADDON}
                labelFilter="Filter status add-on perangkat"
                totalTampil={perangkatTersaring.length}
                totalSemua={daftarPerangkat.length}
                halamanSaatIni={halaman}
                totalBaris={perangkatTersaring.length}
                barisPerHalaman={BARIS_PER_HALAMAN}
                onUbahHalaman={setHalaman}
              >
                <div className={styles["kartu-tabel"]}>
                  <div
                    tabIndex={0}
                    role="region"
                    aria-label="Tabel daftar add-on perangkat"
                    className={styles["bungkus-tabel"]}
                  >
                    <table className={styles["tabel-admin"]}>
                      <thead>
                        <tr>
                          <th scope="col">Nama Perangkat</th>
                          <th scope="col">Harga Bulanan</th>
                          <th scope="col">Benefit</th>
                          <th scope="col">Sumber</th>
                          <th scope="col">Status</th>
                          {bolehUbah ? <th scope="col">Aksi</th> : null}
                        </tr>
                      </thead>
                      <tbody>
                        {perangkatHalaman.length === 0 ? (
                          <tr>
                            <td
                              colSpan={bolehUbah ? 6 : 5}
                              className={styles["keadaan-kosong-tabel"]}
                            >
                              Tidak ada add-on perangkat yang cocok dengan
                              pencarian.
                            </td>
                          </tr>
                        ) : (
                          perangkatHalaman.map((item) => (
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
                              <td className={styles["sel-angka"]}>
                                <div className={styles["sel-utama"]}>
                                  <span className={styles["teks-primer"]}>
                                    {formatRupiah(item.hargaBulananIdr)}
                                  </span>
                                  {item.hargaCoretIdr !== null ? (
                                    <span className={styles["teks-sekunder"]}>
                                      Coret: {formatRupiah(item.hargaCoretIdr)}
                                    </span>
                                  ) : null}
                                  <span className={styles["teks-sekunder"]}>
                                    {item.hargaTermasukPpn
                                      ? "Termasuk PPN 11%"
                                      : "Sebelum PPN 11%"}
                                  </span>
                                </div>
                              </td>
                              <td>
                                <span
                                  className={`${styles["lencana-status"]} ${styles["status-kategori"]}`}
                                >
                                  {item.benefit.length} poin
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
                                      onClick={() =>
                                        tanganiToggleTerbitPerangkat(item)
                                      }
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
                                      onClick={() => bukaFormEditPerangkat(item)}
                                      aria-label={`Ubah add-on perangkat ${item.nama}`}
                                      className={styles["tombol-aksi"]}
                                    >
                                      <Pencil size={15} aria-hidden="true" />
                                      <span>Ubah</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setTargetHapus({
                                          tipe: "perangkat",
                                          id: item.id,
                                          nama: item.nama,
                                        })
                                      }
                                      aria-label={`Hapus add-on perangkat ${item.nama}`}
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
          id="panel-addon-ott"
          aria-labelledby="tab-addon-ott"
          className={styles["wadah-manajemen"]}
        >
          {modeForm ? (
            <form
              noValidate
              onSubmit={tanganiSimpanOtt}
              className={styles["kartu-form"]}
            >
              <div className={styles["kepala-form"]}>
                <h2 className={styles["judul-form"]}>
                  {modeForm === "edit"
                    ? "Ubah Add-on OTT"
                    : "Tambah Add-on OTT Baru"}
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
                  <label
                    htmlFor="addon-ott-nama"
                    className={styles["label-field"]}
                  >
                    Nama Add-on OTT
                  </label>
                  <input
                    id="addon-ott-nama"
                    type="text"
                    value={formOtt.nama}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      const namaBaru = event.target.value;
                      setFormOtt((sebelum) => ({
                        ...sebelum,
                        nama: namaBaru,
                        slug: slugManualOtt
                          ? sebelum.slug
                          : buatSlugAman(namaBaru),
                      }));
                      bersihkanErrorOtt("nama");
                    }}
                    aria-invalid={Boolean(errorFieldOtt.nama)}
                    aria-describedby={
                      errorFieldOtt.nama ? "addon-ott-nama-error" : undefined
                    }
                    placeholder="Contoh: Vidio Platinum"
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="addon-ott-nama-error"
                    error={errorFieldOtt.nama}
                  />
                </div>

                <div className={styles["grup-field"]}>
                  <label
                    htmlFor="addon-ott-slug"
                    className={styles["label-field"]}
                  >
                    Slug Add-on OTT
                  </label>
                  <input
                    id="addon-ott-slug"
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
                    aria-describedby={
                      errorFieldOtt.slug ? "addon-ott-slug-error" : undefined
                    }
                    placeholder="vidio-platinum"
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="addon-ott-slug-error"
                    error={errorFieldOtt.slug}
                  />
                </div>

                <div className={styles["grup-field"]}>
                  <label
                    htmlFor="addon-ott-harga"
                    className={styles["label-field"]}
                  >
                    Harga Bulanan (IDR)
                  </label>
                  <input
                    id="addon-ott-harga"
                    type="number"
                    min={1}
                    max={100000000}
                    step={1}
                    value={formOtt.hargaBulananIdr}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormOtt((sebelum) => ({
                        ...sebelum,
                        hargaBulananIdr: event.target.value,
                      }));
                      bersihkanErrorOtt("hargaBulananIdr");
                    }}
                    aria-invalid={Boolean(errorFieldOtt.hargaBulananIdr)}
                    aria-describedby={
                      errorFieldOtt.hargaBulananIdr
                        ? "addon-ott-harga-error"
                        : undefined
                    }
                    placeholder="Contoh: 35000"
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="addon-ott-harga-error"
                    error={errorFieldOtt.hargaBulananIdr}
                  />
                </div>

                <div className={styles["grup-field"]}>
                  <label
                    htmlFor="addon-ott-harga-coret"
                    className={styles["label-field"]}
                  >
                    Harga Coret (IDR, Opsional)
                  </label>
                  <input
                    id="addon-ott-harga-coret"
                    type="number"
                    min={1}
                    max={100000000}
                    step={1}
                    value={formOtt.hargaCoretIdr}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormOtt((sebelum) => ({
                        ...sebelum,
                        hargaCoretIdr: event.target.value,
                      }));
                      bersihkanErrorOtt("hargaCoretIdr");
                    }}
                    aria-invalid={Boolean(errorFieldOtt.hargaCoretIdr)}
                    aria-describedby={
                      errorFieldOtt.hargaCoretIdr
                        ? "addon-ott-harga-coret-error"
                        : undefined
                    }
                    placeholder="Contoh: 45000"
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="addon-ott-harga-coret-error"
                    error={errorFieldOtt.hargaCoretIdr}
                  />
                </div>

                <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                  <label
                    htmlFor="addon-ott-catatan"
                    className={styles["label-field"]}
                  >
                    Catatan (Opsional)
                  </label>
                  <textarea
                    id="addon-ott-catatan"
                    value={formOtt.catatan}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormOtt((sebelum) => ({
                        ...sebelum,
                        catatan: event.target.value,
                      }));
                      bersihkanErrorOtt("catatan");
                    }}
                    aria-invalid={Boolean(errorFieldOtt.catatan)}
                    aria-describedby={
                      errorFieldOtt.catatan
                        ? "addon-ott-catatan-error"
                        : undefined
                    }
                    placeholder="Opsi durasi tambahan atau keterangan langganan"
                    className={styles["input-textarea"]}
                  />
                  <PesanErrorField
                    id="addon-ott-catatan-error"
                    error={errorFieldOtt.catatan}
                  />
                </div>

                <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                  <label
                    htmlFor="addon-ott-sumber"
                    className={styles["label-field"]}
                  >
                    Sumber Data
                  </label>
                  <input
                    id="addon-ott-sumber"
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
                      errorFieldOtt.sumber
                        ? "addon-ott-sumber-error"
                        : undefined
                    }
                    placeholder="Admin CMS"
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="addon-ott-sumber-error"
                    error={errorFieldOtt.sumber}
                  />
                </div>

                <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                  <span className={styles["label-field"]}>Pengaturan Harga &amp; Terbit</span>
                  <div className={styles["baris-checkbox"]}>
                    <label className={styles["label-checkbox"]}>
                      <input
                        type="checkbox"
                        checked={formOtt.hargaTermasukPpn}
                        disabled={sedangMenyimpan}
                        onChange={(event) =>
                          setFormOtt((sebelum) => ({
                            ...sebelum,
                            hargaTermasukPpn: event.target.checked,
                          }))
                        }
                        className={styles["input-checkbox"]}
                      />
                      <span>Harga sudah termasuk PPN 11%</span>
                    </label>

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
                      <span>Terbitkan di halaman add-on publik</span>
                    </label>
                  </div>
                </div>
              </div>

              {errorForm ? (
                <PesanErrorField id="addon-ott-form-error" error={errorForm} />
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
                    {sedangMenyimpan ? "Menyimpan..." : "Simpan Add-on OTT"}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className={styles["baris-kepala-aksi"]}>
                <p className={styles["ringkasan-baris"]}>
                  Total {daftarOtt.length} add-on OTT terdaftar (
                  {daftarOtt.filter((item) => item.sudahTerbit).length} terbit)
                </p>

                {bolehUbah ? (
                  <button
                    type="button"
                    onClick={bukaFormTambahOtt}
                    className={styles["tombol-tambah"]}
                  >
                    <Plus size={18} aria-hidden="true" />
                    <span>Tambah Add-on OTT</span>
                  </button>
                ) : null}
              </div>

              <KontrolTabelAdmin
                kataKunci={kataKunci}
                onUbahKataKunci={(nilai) => {
                  setKataKunci(nilai);
                  setHalaman(1);
                }}
                placeholderCari="Cari nama, slug, atau catatan add-on OTT..."
                labelCari="Cari add-on OTT"
                filterAktif={filterStatus}
                onUbahFilter={(nilai) => {
                  setFilterStatus(nilai);
                  setHalaman(1);
                }}
                opsiFilter={OPSI_FILTER_STATUS_ADDON}
                labelFilter="Filter status add-on OTT"
                totalTampil={ottTersaring.length}
                totalSemua={daftarOtt.length}
                halamanSaatIni={halaman}
                totalBaris={ottTersaring.length}
                barisPerHalaman={BARIS_PER_HALAMAN}
                onUbahHalaman={setHalaman}
              >
                <div className={styles["kartu-tabel"]}>
                  <div
                    tabIndex={0}
                    role="region"
                    aria-label="Tabel daftar add-on OTT"
                    className={styles["bungkus-tabel"]}
                  >
                    <table className={styles["tabel-admin"]}>
                      <thead>
                        <tr>
                          <th scope="col">Nama Add-on OTT</th>
                          <th scope="col">Harga Bulanan</th>
                          <th scope="col">Catatan</th>
                          <th scope="col">Sumber</th>
                          <th scope="col">Status</th>
                          {bolehUbah ? <th scope="col">Aksi</th> : null}
                        </tr>
                      </thead>
                      <tbody>
                        {ottHalaman.length === 0 ? (
                          <tr>
                            <td
                              colSpan={bolehUbah ? 6 : 5}
                              className={styles["keadaan-kosong-tabel"]}
                            >
                              Tidak ada add-on OTT yang cocok dengan pencarian.
                            </td>
                          </tr>
                        ) : (
                          ottHalaman.map((item) => (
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
                              <td className={styles["sel-angka"]}>
                                <div className={styles["sel-utama"]}>
                                  <span className={styles["teks-primer"]}>
                                    {formatRupiah(item.hargaBulananIdr)}
                                  </span>
                                  {item.hargaCoretIdr !== null ? (
                                    <span className={styles["teks-sekunder"]}>
                                      Coret: {formatRupiah(item.hargaCoretIdr)}
                                    </span>
                                  ) : null}
                                  <span className={styles["teks-sekunder"]}>
                                    {item.hargaTermasukPpn
                                      ? "Termasuk PPN 11%"
                                      : "Sebelum PPN 11%"}
                                  </span>
                                </div>
                              </td>
                              <td>
                                <span className={styles["teks-sekunder"]}>
                                  {item.catatan ?? "-"}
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
                                      onClick={() =>
                                        tanganiToggleTerbitOtt(item)
                                      }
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
                                      onClick={() => bukaFormEditOtt(item)}
                                      aria-label={`Ubah add-on OTT ${item.nama}`}
                                      className={styles["tombol-aksi"]}
                                    >
                                      <Pencil size={15} aria-hidden="true" />
                                      <span>Ubah</span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        setTargetHapus({
                                          tipe: "ott",
                                          id: item.id,
                                          nama: item.nama,
                                        })
                                      }
                                      aria-label={`Hapus add-on OTT ${item.nama}`}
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
          judul={
            targetHapus?.tipe === "ott"
              ? "Hapus Add-on OTT"
              : "Hapus Add-on Perangkat"
          }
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
