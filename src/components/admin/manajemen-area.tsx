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
  Wifi,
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
  hapusKecamatanAdmin,
  hapusKotaAdmin,
  simpanKecamatanAdmin,
  simpanKotaAdmin,
  simpanProvinsiAdmin,
  simpanStatistikAreaAdmin,
  ubahTerbitKecamatanAdmin,
  ubahTerbitKotaAdmin,
  type BarisAreaKecamatanAdmin,
  type BarisAreaKotaAdmin,
  type BarisProvinsiAdmin,
  type MasukanAreaKecamatanAdmin,
  type MasukanAreaKotaAdmin,
  type MasukanProvinsiAdmin,
  type MasukanStatistikAreaAdmin,
} from "@/lib/admin/aksi-area";
import type { PeranAdmin } from "@/lib/admin/rbac";
import {
  KODE_ERROR,
  buatResponsError,
  type ResponsError,
} from "@/lib/validasi/kode-error";
import {
  petakanErrorSkemaAdmin,
  skemaAreaKecamatanAdmin,
  skemaAreaKotaAdmin,
  skemaProvinsiAdmin,
  skemaStatistikAreaAdmin,
} from "@/lib/validasi/skema-admin";
import { normalisasiSlugLokasi } from "@/lib/validasi/url-dan-formulir";
import styles from "./manajemen-tabel.module.css";

export interface DataStatistikAreaAwal {
  id?: string;
  kode: string;
  kota: number;
  kabupaten: number;
  totalKotaKabupaten: number;
  sumber: string;
}

export interface PropsManajemenArea {
  daftarProvinsiAwal: BarisProvinsiAdmin[];
  daftarKotaAwal: BarisAreaKotaAdmin[];
  daftarKecamatanAwal: BarisAreaKecamatanAdmin[];
  statistikAwal: DataStatistikAreaAwal;
  peran: PeranAdmin;
}

type TabArea = "kota" | "kecamatan" | "provinsi" | "statistik";

interface StateFormKota {
  id?: string;
  nama: string;
  slug: string;
  jenis: "kota" | "kabupaten";
  provinsiId: string;
  terjangkau: boolean;
  sudahTerbit: boolean;
  sumber: string;
}

interface StateFormKecamatan {
  id?: string;
  nama: string;
  slug: string;
  kotaId: string;
  sudahTerbit: boolean;
  catatan: string;
}

interface StateFormProvinsi {
  id?: string;
  slug: string;
  nama: string;
  urutan: string;
  wilayahAir: boolean;
  sumber: string;
}

interface StateFormStatistik {
  id?: string;
  kode: string;
  kota: string;
  kabupaten: string;
  totalKotaKabupaten: string;
  sumber: string;
}

type KunciFieldKota = "nama" | "slug" | "jenis" | "provinsiId" | "sumber";
type KunciFieldKecamatan = "nama" | "slug" | "kotaId" | "catatan";
type KunciFieldProvinsi = "nama" | "slug" | "urutan" | "sumber";
type KunciFieldStatistik =
  | "kota"
  | "kabupaten"
  | "totalKotaKabupaten"
  | "sumber";

const OPSI_FILTER_PROVINSI_AIR: readonly OpsiFilterTabel[] = [
  { value: "", label: "Semua Status Air" },
  { value: "air", label: "Wilayah MyRepublic Air" },
  { value: "non_air", label: "Non-Wilayah Air" },
];

function buatFormKosongKota(): StateFormKota {
  return {
    nama: "",
    slug: "",
    jenis: "kota",
    provinsiId: "",
    terjangkau: true,
    sudahTerbit: true,
    sumber: "Admin CMS",
  };
}

function buatFormKotaDariBaris(item: BarisAreaKotaAdmin): StateFormKota {
  return {
    id: item.id,
    nama: item.nama,
    slug: item.slug,
    jenis: item.jenis === "kabupaten" ? "kabupaten" : "kota",
    provinsiId: item.provinsiId,
    terjangkau: item.terjangkau,
    sudahTerbit: item.sudahTerbit,
    sumber: item.sumber,
  };
}

function buatFormKosongKecamatan(): StateFormKecamatan {
  return {
    nama: "",
    slug: "",
    kotaId: "",
    sudahTerbit: true,
    catatan: "",
  };
}

function buatFormKecamatanDariBaris(
  item: BarisAreaKecamatanAdmin
): StateFormKecamatan {
  return {
    id: item.id,
    nama: item.nama,
    slug: item.slug,
    kotaId: item.kotaId,
    sudahTerbit: item.sudahTerbit,
    catatan: item.catatan ?? "",
  };
}

function buatFormProvinsiDariBaris(item: BarisProvinsiAdmin): StateFormProvinsi {
  return {
    id: item.id,
    slug: item.slug,
    nama: item.nama,
    urutan: String(item.urutan),
    wilayahAir: item.wilayahAir,
    sumber: item.sumber,
  };
}

function buatFormStatistikDariData(
  data: DataStatistikAreaAwal
): StateFormStatistik {
  return {
    id: data.id,
    kode: data.kode,
    kota: String(data.kota),
    kabupaten: String(data.kabupaten),
    totalKotaKabupaten: String(data.totalKotaKabupaten),
    sumber: data.sumber,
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

export function ManajemenArea({
  daftarProvinsiAwal,
  daftarKotaAwal,
  daftarKecamatanAwal,
  statistikAwal,
  peran,
}: PropsManajemenArea) {
  const router = useRouter();
  const bolehUbah = peran === "admin" || peran === "editor";

  const [tabAktif, setTabAktif] = useState<TabArea>("kota");
  const [daftarProvinsi, setDaftarProvinsi] =
    useState<BarisProvinsiAdmin[]>(daftarProvinsiAwal);
  const [daftarKota, setDaftarKota] =
    useState<BarisAreaKotaAdmin[]>(daftarKotaAwal);
  const [daftarKecamatan, setDaftarKecamatan] =
    useState<BarisAreaKecamatanAdmin[]>(daftarKecamatanAwal);

  const [kataKunci, setKataKunci] = useState("");
  const [filterDropdown, setFilterDropdown] = useState("");
  const [halaman, setHalaman] = useState(1);

  const [modeForm, setModeForm] = useState<"tambah" | "edit" | null>(null);
  const [formKota, setFormKota] = useState<StateFormKota>(() =>
    buatFormKosongKota()
  );
  const [slugManualKota, setSlugManualKota] = useState(false);

  const [formKecamatan, setFormKecamatan] = useState<StateFormKecamatan>(() =>
    buatFormKosongKecamatan()
  );
  const [slugManualKecamatan, setSlugManualKecamatan] = useState(false);

  const [formProvinsi, setFormProvinsi] = useState<StateFormProvinsi | null>(
    null
  );

  const [formStatistik, setFormStatistik] = useState<StateFormStatistik>(() =>
    buatFormStatistikDariData(statistikAwal)
  );

  const [errorFieldKota, setErrorFieldKota] = useState<
    Partial<Record<KunciFieldKota, ResponsError>>
  >({});
  const [errorFieldKecamatan, setErrorFieldKecamatan] = useState<
    Partial<Record<KunciFieldKecamatan, ResponsError>>
  >({});
  const [errorFieldProvinsi, setErrorFieldProvinsi] = useState<
    Partial<Record<KunciFieldProvinsi, ResponsError>>
  >({});
  const [errorFieldStatistik, setErrorFieldStatistik] = useState<
    Partial<Record<KunciFieldStatistik, ResponsError>>
  >({});
  const [errorForm, setErrorForm] = useState<ResponsError | null>(null);
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const [sedangToggleId, setSedangToggleId] = useState<string | null>(null);
  const [targetHapus, setTargetHapus] = useState<{
    tipe: "kota" | "kecamatan";
    id: string;
    nama: string;
  } | null>(null);
  const [sedangMenghapus, setSedangMenghapus] = useState(false);
  const { toast, tampilkanToast, tutupToast } = useToastAdmin();

  const petaProvinsi = useMemo(
    () => new Map(daftarProvinsi.map((item) => [item.id, item])),
    [daftarProvinsi]
  );

  const petaKota = useMemo(
    () => new Map(daftarKota.map((item) => [item.id, item])),
    [daftarKota]
  );

  const daftarProvinsiUrut = useMemo(
    () => [...daftarProvinsi].sort((a, b) => a.urutan - b.urutan),
    [daftarProvinsi]
  );

  const daftarKotaUrut = useMemo(
    () =>
      [...daftarKota].sort((a, b) => a.nama.localeCompare(b.nama, "id")),
    [daftarKota]
  );

  const opsiFilterProvinsi: readonly OpsiFilterTabel[] = useMemo(
    () => [
      { value: "", label: "Semua Provinsi" },
      ...daftarProvinsiUrut.map((item) => ({
        value: item.id,
        label: item.nama,
      })),
    ],
    [daftarProvinsiUrut]
  );

  const opsiFilterKota: readonly OpsiFilterTabel[] = useMemo(
    () => [
      { value: "", label: "Semua Kota/Kabupaten" },
      ...daftarKotaUrut.map((item) => ({
        value: item.id,
        label: item.nama,
      })),
    ],
    [daftarKotaUrut]
  );

  const kotaTersaring = useMemo(() => {
    const kueri = kataKunci.trim().toLowerCase();
    return daftarKota.filter((item) => {
      if (filterDropdown && item.provinsiId !== filterDropdown) {
        return false;
      }
      if (!kueri) {
        return true;
      }
      const namaProvinsi = petaProvinsi.get(item.provinsiId)?.nama ?? "";
      return [item.nama, item.slug, item.jenis, namaProvinsi]
        .join(" ")
        .toLowerCase()
        .includes(kueri);
    });
  }, [daftarKota, filterDropdown, kataKunci, petaProvinsi]);

  const kecamatanTersaring = useMemo(() => {
    const kueri = kataKunci.trim().toLowerCase();
    return daftarKecamatan.filter((item) => {
      if (filterDropdown && item.kotaId !== filterDropdown) {
        return false;
      }
      if (!kueri) {
        return true;
      }
      const kotaTerkait = petaKota.get(item.kotaId);
      const namaKota = kotaTerkait?.nama ?? "";
      const namaProvinsi = kotaTerkait
        ? petaProvinsi.get(kotaTerkait.provinsiId)?.nama ?? ""
        : "";
      return [item.nama, item.slug, item.catatan ?? "", namaKota, namaProvinsi]
        .join(" ")
        .toLowerCase()
        .includes(kueri);
    });
  }, [daftarKecamatan, filterDropdown, kataKunci, petaKota, petaProvinsi]);

  const provinsiTersaring = useMemo(() => {
    const kueri = kataKunci.trim().toLowerCase();
    return daftarProvinsiUrut.filter((item) => {
      if (filterDropdown === "air" && !item.wilayahAir) {
        return false;
      }
      if (filterDropdown === "non_air" && item.wilayahAir) {
        return false;
      }
      if (!kueri) {
        return true;
      }
      return [item.nama, item.slug, item.sumber]
        .join(" ")
        .toLowerCase()
        .includes(kueri);
    });
  }, [daftarProvinsiUrut, filterDropdown, kataKunci]);

  const kotaHalaman = useMemo(
    () => potongDataHalaman(kotaTersaring, halaman, BARIS_PER_HALAMAN),
    [kotaTersaring, halaman]
  );

  const kecamatanHalaman = useMemo(
    () => potongDataHalaman(kecamatanTersaring, halaman, BARIS_PER_HALAMAN),
    [kecamatanTersaring, halaman]
  );

  const provinsiHalaman = useMemo(
    () => potongDataHalaman(provinsiTersaring, halaman, BARIS_PER_HALAMAN),
    [provinsiTersaring, halaman]
  );

  const bersihkanErrorKota = buatPembersihErrorForm<KunciFieldKota>(
    setErrorFieldKota,
    setErrorForm
  );
  const bersihkanErrorKecamatan = buatPembersihErrorForm<KunciFieldKecamatan>(
    setErrorFieldKecamatan,
    setErrorForm
  );
  const bersihkanErrorProvinsi = buatPembersihErrorForm<KunciFieldProvinsi>(
    setErrorFieldProvinsi,
    setErrorForm
  );
  const bersihkanErrorStatistik = buatPembersihErrorForm<KunciFieldStatistik>(
    setErrorFieldStatistik,
    setErrorForm
  );

  function gantiTab(tabBaru: TabArea) {
    if (tabBaru === tabAktif) {
      return;
    }
    setTabAktif(tabBaru);
    setModeForm(null);
    setFormProvinsi(null);
    setKataKunci("");
    setFilterDropdown("");
    setHalaman(1);
    setErrorFieldKota({});
    setErrorFieldKecamatan({});
    setErrorFieldProvinsi({});
    setErrorFieldStatistik({});
    setErrorForm(null);
    setTargetHapus(null);
  }

  function tutupSemuaForm() {
    setModeForm(null);
    setFormProvinsi(null);
    setErrorFieldKota({});
    setErrorFieldKecamatan({});
    setErrorFieldProvinsi({});
    setErrorForm(null);
  }

  function bukaFormTambahKota() {
    if (!bolehUbah) {
      return;
    }
    setFormKota(buatFormKosongKota());
    setSlugManualKota(false);
    setErrorFieldKota({});
    setErrorForm(null);
    setModeForm("tambah");
  }

  function bukaFormEditKota(item: BarisAreaKotaAdmin) {
    if (!bolehUbah) {
      return;
    }
    setFormKota(buatFormKotaDariBaris(item));
    setSlugManualKota(true);
    setErrorFieldKota({});
    setErrorForm(null);
    setModeForm("edit");
  }

  function bukaFormTambahKecamatan() {
    if (!bolehUbah) {
      return;
    }
    setFormKecamatan(buatFormKosongKecamatan());
    setSlugManualKecamatan(false);
    setErrorFieldKecamatan({});
    setErrorForm(null);
    setModeForm("tambah");
  }

  function bukaFormEditKecamatan(item: BarisAreaKecamatanAdmin) {
    if (!bolehUbah) {
      return;
    }
    setFormKecamatan(buatFormKecamatanDariBaris(item));
    setSlugManualKecamatan(true);
    setErrorFieldKecamatan({});
    setErrorForm(null);
    setModeForm("edit");
  }

  function bukaFormEditProvinsi(item: BarisProvinsiAdmin) {
    if (!bolehUbah) {
      return;
    }
    setFormProvinsi(buatFormProvinsiDariBaris(item));
    setErrorFieldProvinsi({});
    setErrorForm(null);
  }

  async function tanganiSimpanKota(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bolehUbah) {
      return;
    }

    setErrorFieldKota({});
    setErrorForm(null);

    const payload: MasukanAreaKotaAdmin = {
      id: formKota.id,
      nama: formKota.nama,
      slug: formKota.slug,
      jenis: formKota.jenis,
      provinsiId: formKota.provinsiId,
      terjangkau: formKota.terjangkau,
      sudahTerbit: formKota.sudahTerbit,
      sumber: formKota.sumber,
    };

    const validasiKlien = skemaAreaKotaAdmin.safeParse(payload);
    if (!validasiKlien.success) {
      setErrorFieldKota(
        petakanErrorSkemaAdmin<KunciFieldKota>(validasiKlien.error.issues)
      );
      setErrorForm(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    setSedangMenyimpan(true);

    try {
      const hasil = await simpanKotaAdmin(validasiKlien.data);
      if (!hasil.sukses) {
        setErrorForm(hasil.error);
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarKota((sebelum) => {
        const indeks = sebelum.findIndex((baris) => baris.id === hasil.data.id);
        if (indeks >= 0) {
          const salinan = [...sebelum];
          salinan[indeks] = hasil.data;
          return salinan;
        }
        return [hasil.data, ...sebelum];
      });
      if (!formKota.id) {
        setHalaman(1);
      }

      setModeForm(null);
      tampilkanToast(`Wilayah "${hasil.data.nama}" berhasil disimpan.`);
      router.refresh();
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorForm(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangMenyimpan(false);
    }
  }

  async function tanganiToggleTerbitKota(item: BarisAreaKotaAdmin) {
    if (!bolehUbah) {
      return;
    }

    setSedangToggleId(item.id);

    try {
      const hasil = await ubahTerbitKotaAdmin(item.id, !item.sudahTerbit);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarKota((sebelum) =>
        sebelum.map((baris) =>
          baris.id === hasil.data.id ? hasil.data : baris
        )
      );
      tampilkanToast(
        hasil.data.sudahTerbit
          ? `Wilayah "${hasil.data.nama}" berhasil diterbitkan.`
          : `Wilayah "${hasil.data.nama}" diubah menjadi draf.`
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

  async function tanganiSimpanKecamatan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bolehUbah) {
      return;
    }

    setErrorFieldKecamatan({});
    setErrorForm(null);

    const payload: MasukanAreaKecamatanAdmin = {
      id: formKecamatan.id,
      nama: formKecamatan.nama,
      slug: formKecamatan.slug,
      kotaId: formKecamatan.kotaId,
      sudahTerbit: formKecamatan.sudahTerbit,
      catatan: formKecamatan.catatan || null,
    };

    const validasiKlien = skemaAreaKecamatanAdmin.safeParse(payload);
    if (!validasiKlien.success) {
      setErrorFieldKecamatan(
        petakanErrorSkemaAdmin<KunciFieldKecamatan>(validasiKlien.error.issues)
      );
      setErrorForm(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    setSedangMenyimpan(true);

    try {
      const hasil = await simpanKecamatanAdmin(validasiKlien.data);
      if (!hasil.sukses) {
        setErrorForm(hasil.error);
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarKecamatan((sebelum) => {
        const indeks = sebelum.findIndex((baris) => baris.id === hasil.data.id);
        if (indeks >= 0) {
          const salinan = [...sebelum];
          salinan[indeks] = hasil.data;
          return salinan;
        }
        return [hasil.data, ...sebelum];
      });
      if (!formKecamatan.id) {
        setHalaman(1);
      }

      setModeForm(null);
      tampilkanToast(`Kecamatan "${hasil.data.nama}" berhasil disimpan.`);
      router.refresh();
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorForm(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangMenyimpan(false);
    }
  }

  async function tanganiToggleTerbitKecamatan(item: BarisAreaKecamatanAdmin) {
    if (!bolehUbah) {
      return;
    }

    setSedangToggleId(item.id);

    try {
      const hasil = await ubahTerbitKecamatanAdmin(item.id, !item.sudahTerbit);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarKecamatan((sebelum) =>
        sebelum.map((baris) =>
          baris.id === hasil.data.id ? hasil.data : baris
        )
      );
      tampilkanToast(
        hasil.data.sudahTerbit
          ? `Kecamatan "${hasil.data.nama}" berhasil diterbitkan.`
          : `Kecamatan "${hasil.data.nama}" diubah menjadi draf.`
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

  async function tanganiSimpanProvinsi(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bolehUbah || !formProvinsi) {
      return;
    }

    setErrorFieldProvinsi({});
    setErrorForm(null);

    const payload: MasukanProvinsiAdmin = {
      id: formProvinsi.id,
      slug: formProvinsi.slug,
      nama: formProvinsi.nama,
      urutan: parseAngkaWajib(formProvinsi.urutan),
      wilayahAir: formProvinsi.wilayahAir,
      sumber: formProvinsi.sumber,
    };

    const validasiKlien = skemaProvinsiAdmin.safeParse(payload);
    if (!validasiKlien.success) {
      setErrorFieldProvinsi(
        petakanErrorSkemaAdmin<KunciFieldProvinsi>(validasiKlien.error.issues)
      );
      setErrorForm(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    setSedangMenyimpan(true);

    try {
      const hasil = await simpanProvinsiAdmin(validasiKlien.data);
      if (!hasil.sukses) {
        setErrorForm(hasil.error);
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarProvinsi((sebelum) =>
        sebelum.map((baris) =>
          baris.id === hasil.data.id ? hasil.data : baris
        )
      );
      setFormProvinsi(null);
      tampilkanToast(`Provinsi "${hasil.data.nama}" berhasil disimpan.`);
      router.refresh();
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorForm(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangMenyimpan(false);
    }
  }

  async function tanganiToggleWilayahAirProvinsi(item: BarisProvinsiAdmin) {
    if (!bolehUbah) {
      return;
    }

    setSedangToggleId(item.id);

    try {
      const hasil = await simpanProvinsiAdmin({
        id: item.id,
        slug: item.slug,
        nama: item.nama,
        urutan: item.urutan,
        wilayahAir: !item.wilayahAir,
        sumber: item.sumber,
      });

      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarProvinsi((sebelum) =>
        sebelum.map((baris) =>
          baris.id === hasil.data.id ? hasil.data : baris
        )
      );
      tampilkanToast(
        hasil.data.wilayahAir
          ? `Provinsi "${hasil.data.nama}" diaktifkan sebagai wilayah MyRepublic Air.`
          : `Provinsi "${hasil.data.nama}" dinonaktifkan dari wilayah MyRepublic Air.`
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

  async function tanganiSimpanStatistik(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bolehUbah) {
      return;
    }

    setErrorFieldStatistik({});
    setErrorForm(null);

    const payload: MasukanStatistikAreaAdmin = {
      id: formStatistik.id,
      kode: formStatistik.kode,
      kota: parseAngkaWajib(formStatistik.kota),
      kabupaten: parseAngkaWajib(formStatistik.kabupaten),
      totalKotaKabupaten: parseAngkaWajib(formStatistik.totalKotaKabupaten),
      sumber: formStatistik.sumber,
    };

    const validasiKlien = skemaStatistikAreaAdmin.safeParse(payload);
    if (!validasiKlien.success) {
      setErrorFieldStatistik(
        petakanErrorSkemaAdmin<KunciFieldStatistik>(validasiKlien.error.issues)
      );
      setErrorForm(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    setSedangMenyimpan(true);

    try {
      const hasil = await simpanStatistikAreaAdmin(validasiKlien.data);
      if (!hasil.sukses) {
        setErrorForm(hasil.error);
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setFormStatistik(buatFormStatistikDariData(hasil.data));
      tampilkanToast(
        `Statistik area nasional (${hasil.data.totalKotaKabupaten} kota/kabupaten) berhasil disimpan.`
      );
      router.refresh();
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorForm(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangMenyimpan(false);
    }
  }

  async function tanganiKonfirmasiHapus() {
    if (!bolehUbah || !targetHapus) {
      return;
    }

    setSedangMenghapus(true);

    try {
      if (targetHapus.tipe === "kota") {
        const hasil = await hapusKotaAdmin(targetHapus.id);
        if (!hasil.sukses) {
          tampilkanToast(hasil.error.pesan, "error");
          return;
        }

        const sisaKota = daftarKota.filter(
          (baris) => baris.id !== hasil.data.id
        );
        setDaftarKota(sisaKota);
        setDaftarKecamatan((sebelum) =>
          sebelum.filter((baris) => baris.kotaId !== hasil.data.id)
        );
        setTargetHapus(null);
        const totalHalamanBaru = Math.max(
          1,
          Math.ceil(sisaKota.length / BARIS_PER_HALAMAN)
        );
        if (halaman > totalHalamanBaru) {
          setHalaman(totalHalamanBaru);
        }
        tampilkanToast(`Wilayah "${hasil.data.nama}" berhasil dihapus.`);
      } else {
        const hasil = await hapusKecamatanAdmin(targetHapus.id);
        if (!hasil.sukses) {
          tampilkanToast(hasil.error.pesan, "error");
          return;
        }

        const sisaKecamatan = daftarKecamatan.filter(
          (baris) => baris.id !== hasil.data.id
        );
        setDaftarKecamatan(sisaKecamatan);
        setTargetHapus(null);
        const totalHalamanBaru = Math.max(
          1,
          Math.ceil(sisaKecamatan.length / BARIS_PER_HALAMAN)
        );
        if (halaman > totalHalamanBaru) {
          setHalaman(totalHalamanBaru);
        }
        tampilkanToast(`Kecamatan "${hasil.data.nama}" berhasil dihapus.`);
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
            penerbitan, dan hapus data area dinonaktifkan.
          </span>
        </div>
      ) : null}

      <div
        role="tablist"
        aria-label="Pilih kategori data area jangkauan"
        className={styles["baris-tab"]}
      >
        <button
          type="button"
          role="tab"
          id="tab-area-kota"
          aria-selected={tabAktif === "kota"}
          aria-controls="panel-area-kota"
          onClick={() => gantiTab("kota")}
          className={`${styles["tombol-tab"]} ${
            tabAktif === "kota" ? styles["tombol-tab-aktif"] : ""
          }`}
        >
          Kota/Kabupaten ({daftarKota.length})
        </button>

        <button
          type="button"
          role="tab"
          id="tab-area-kecamatan"
          aria-selected={tabAktif === "kecamatan"}
          aria-controls="panel-area-kecamatan"
          onClick={() => gantiTab("kecamatan")}
          className={`${styles["tombol-tab"]} ${
            tabAktif === "kecamatan" ? styles["tombol-tab-aktif"] : ""
          }`}
        >
          Kecamatan ({daftarKecamatan.length})
        </button>

        <button
          type="button"
          role="tab"
          id="tab-area-provinsi"
          aria-selected={tabAktif === "provinsi"}
          aria-controls="panel-area-provinsi"
          onClick={() => gantiTab("provinsi")}
          className={`${styles["tombol-tab"]} ${
            tabAktif === "provinsi" ? styles["tombol-tab-aktif"] : ""
          }`}
        >
          Provinsi ({daftarProvinsi.length})
        </button>

        <button
          type="button"
          role="tab"
          id="tab-area-statistik"
          aria-selected={tabAktif === "statistik"}
          aria-controls="panel-area-statistik"
          onClick={() => gantiTab("statistik")}
          className={`${styles["tombol-tab"]} ${
            tabAktif === "statistik" ? styles["tombol-tab-aktif"] : ""
          }`}
        >
          Statistik Area
        </button>
      </div>

      {tabAktif === "kota" ? (
        <section
          role="tabpanel"
          id="panel-area-kota"
          aria-labelledby="tab-area-kota"
          className={styles["wadah-manajemen"]}
        >
          {modeForm ? (
            <form
              noValidate
              onSubmit={tanganiSimpanKota}
              className={styles["kartu-form"]}
            >
              <div className={styles["kepala-form"]}>
                <h2 className={styles["judul-form"]}>
                  {modeForm === "edit"
                    ? "Ubah Kota / Kabupaten"
                    : "Tambah Kota / Kabupaten Baru"}
                </h2>
                <button
                  type="button"
                  disabled={sedangMenyimpan}
                  onClick={tutupSemuaForm}
                  className={styles["tombol-batal"]}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  <span>Kembali ke Daftar</span>
                </button>
              </div>

              <div className={styles["grid-form-2-kolom"]}>
                <div className={styles["grup-field"]}>
                  <label htmlFor="kota-nama" className={styles["label-field"]}>
                    Nama Kota / Kabupaten
                  </label>
                  <input
                    id="kota-nama"
                    type="text"
                    value={formKota.nama}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      const namaBaru = event.target.value;
                      setFormKota((sebelum) => ({
                        ...sebelum,
                        nama: namaBaru,
                        slug: slugManualKota
                          ? sebelum.slug
                          : normalisasiSlugLokasi(namaBaru),
                      }));
                      bersihkanErrorKota("nama");
                    }}
                    aria-invalid={Boolean(errorFieldKota.nama)}
                    aria-describedby={
                      errorFieldKota.nama ? "kota-nama-error" : undefined
                    }
                    placeholder="Contoh: Kota Uji"
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="kota-nama-error"
                    error={errorFieldKota.nama}
                  />
                </div>

                <div className={styles["grup-field"]}>
                  <label htmlFor="kota-slug" className={styles["label-field"]}>
                    Slug Wilayah
                  </label>
                  <input
                    id="kota-slug"
                    type="text"
                    value={formKota.slug}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setSlugManualKota(true);
                      setFormKota((sebelum) => ({
                        ...sebelum,
                        slug: event.target.value,
                      }));
                      bersihkanErrorKota("slug");
                    }}
                    aria-invalid={Boolean(errorFieldKota.slug)}
                    aria-describedby={
                      errorFieldKota.slug ? "kota-slug-error" : undefined
                    }
                    placeholder="kota-uji"
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="kota-slug-error"
                    error={errorFieldKota.slug}
                  />
                </div>

                <div className={styles["grup-field"]}>
                  <label
                    htmlFor="kota-provinsi"
                    className={styles["label-field"]}
                  >
                    Provinsi
                  </label>
                  <select
                    id="kota-provinsi"
                    value={formKota.provinsiId}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormKota((sebelum) => ({
                        ...sebelum,
                        provinsiId: event.target.value,
                      }));
                      bersihkanErrorKota("provinsiId");
                    }}
                    aria-invalid={Boolean(errorFieldKota.provinsiId)}
                    aria-describedby={
                      errorFieldKota.provinsiId
                        ? "kota-provinsi-error"
                        : undefined
                    }
                    className={styles["input-select"]}
                  >
                    <option value="">Pilih provinsi</option>
                    {daftarProvinsiUrut.map((prov) => (
                      <option key={prov.id} value={prov.id}>
                        {prov.nama}
                      </option>
                    ))}
                  </select>
                  <PesanErrorField
                    id="kota-provinsi-error"
                    error={errorFieldKota.provinsiId}
                  />
                </div>

                <div className={styles["grup-field"]}>
                  <label htmlFor="kota-jenis" className={styles["label-field"]}>
                    Jenis Wilayah
                  </label>
                  <select
                    id="kota-jenis"
                    value={formKota.jenis}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormKota((sebelum) => ({
                        ...sebelum,
                        jenis: event.target.value as "kota" | "kabupaten",
                      }));
                      bersihkanErrorKota("jenis");
                    }}
                    aria-invalid={Boolean(errorFieldKota.jenis)}
                    aria-describedby={
                      errorFieldKota.jenis ? "kota-jenis-error" : undefined
                    }
                    className={styles["input-select"]}
                  >
                    <option value="kota">Kota</option>
                    <option value="kabupaten">Kabupaten</option>
                  </select>
                  <PesanErrorField
                    id="kota-jenis-error"
                    error={errorFieldKota.jenis}
                  />
                </div>

                <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                  <label htmlFor="kota-sumber" className={styles["label-field"]}>
                    Sumber Data
                  </label>
                  <input
                    id="kota-sumber"
                    type="text"
                    value={formKota.sumber}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormKota((sebelum) => ({
                        ...sebelum,
                        sumber: event.target.value,
                      }));
                      bersihkanErrorKota("sumber");
                    }}
                    aria-invalid={Boolean(errorFieldKota.sumber)}
                    aria-describedby={
                      errorFieldKota.sumber ? "kota-sumber-error" : undefined
                    }
                    placeholder="Admin CMS"
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="kota-sumber-error"
                    error={errorFieldKota.sumber}
                  />
                </div>

                <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                  <span className={styles["label-field"]}>
                    Status Cakupan &amp; Penerbitan
                  </span>
                  <div className={styles["baris-checkbox"]}>
                    <label className={styles["label-checkbox"]}>
                      <input
                        type="checkbox"
                        checked={formKota.terjangkau}
                        disabled={sedangMenyimpan}
                        onChange={(event) =>
                          setFormKota((sebelum) => ({
                            ...sebelum,
                            terjangkau: event.target.checked,
                          }))
                        }
                        className={styles["input-checkbox"]}
                      />
                      <span>Terjangkau jaringan Fiber MyRepublic</span>
                    </label>

                    <label className={styles["label-checkbox"]}>
                      <input
                        type="checkbox"
                        checked={formKota.sudahTerbit}
                        disabled={sedangMenyimpan}
                        onChange={(event) =>
                          setFormKota((sebelum) => ({
                            ...sebelum,
                            sudahTerbit: event.target.checked,
                          }))
                        }
                        className={styles["input-checkbox"]}
                      />
                      <span>Terbitkan di pencarian lokasi publik</span>
                    </label>
                  </div>
                </div>
              </div>

              {errorForm ? (
                <PesanErrorField id="kota-form-error" error={errorForm} />
              ) : null}

              <div className={styles["aksi-form"]}>
                <button
                  type="button"
                  disabled={sedangMenyimpan}
                  onClick={tutupSemuaForm}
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
                    {sedangMenyimpan ? "Menyimpan..." : "Simpan Wilayah"}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className={styles["baris-kepala-aksi"]}>
                <p className={styles["ringkasan-baris"]}>
                  Total {daftarKota.length} kota/kabupaten terdaftar (
                  {daftarKota.filter((item) => item.terjangkau).length}{" "}
                  terjangkau Fiber,{" "}
                  {daftarKota.filter((item) => item.sudahTerbit).length} terbit)
                </p>

                {bolehUbah ? (
                  <button
                    type="button"
                    onClick={bukaFormTambahKota}
                    className={styles["tombol-tambah"]}
                  >
                    <Plus size={18} aria-hidden="true" />
                    <span>Tambah Kota/Kabupaten</span>
                  </button>
                ) : null}
              </div>

              <KontrolTabelAdmin
                kataKunci={kataKunci}
                onUbahKataKunci={(nilai) => {
                  setKataKunci(nilai);
                  setHalaman(1);
                }}
                placeholderCari="Cari nama kota, kabupaten, atau provinsi..."
                labelCari="Cari kota dan kabupaten"
                filterAktif={filterDropdown}
                onUbahFilter={(nilai) => {
                  setFilterDropdown(nilai);
                  setHalaman(1);
                }}
                opsiFilter={opsiFilterProvinsi}
                labelFilter="Filter provinsi"
                totalTampil={kotaTersaring.length}
                totalSemua={daftarKota.length}
                halamanSaatIni={halaman}
                totalBaris={kotaTersaring.length}
                barisPerHalaman={BARIS_PER_HALAMAN}
                onUbahHalaman={setHalaman}
              >
                <div className={styles["kartu-tabel"]}>
                  <div
                    tabIndex={0}
                    role="region"
                    aria-label="Tabel daftar kota dan kabupaten"
                    className={styles["bungkus-tabel"]}
                  >
                    <table className={styles["tabel-admin"]}>
                      <thead>
                        <tr>
                          <th scope="col">Nama Wilayah</th>
                          <th scope="col">Jenis</th>
                          <th scope="col">Provinsi</th>
                          <th scope="col">Jangkauan Fiber</th>
                          <th scope="col">Status</th>
                          {bolehUbah ? <th scope="col">Aksi</th> : null}
                        </tr>
                      </thead>
                      <tbody>
                        {kotaHalaman.length === 0 ? (
                          <tr>
                            <td
                              colSpan={bolehUbah ? 6 : 5}
                              className={styles["keadaan-kosong-tabel"]}
                            >
                              Tidak ada kota atau kabupaten yang cocok dengan
                              filter.
                            </td>
                          </tr>
                        ) : (
                          kotaHalaman.map((item) => {
                            const namaProvinsi =
                              petaProvinsi.get(item.provinsiId)?.nama ?? "-";
                            return (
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
                                  <span
                                    className={`${styles["lencana-status"]} ${styles["status-kategori"]}`}
                                  >
                                    {item.jenis === "kabupaten"
                                      ? "Kabupaten"
                                      : "Kota"}
                                  </span>
                                </td>
                                <td>{namaProvinsi}</td>
                                <td>
                                  <span
                                    className={`${styles["lencana-status"]} ${
                                      item.terjangkau
                                        ? styles["status-terbit"]
                                        : styles["status-draf"]
                                    }`}
                                  >
                                    {item.terjangkau
                                      ? "Terjangkau"
                                      : "Belum Terjangkau"}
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
                                          tanganiToggleTerbitKota(item)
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
                                            <EyeOff
                                              size={15}
                                              aria-hidden="true"
                                            />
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
                                        onClick={() => bukaFormEditKota(item)}
                                        aria-label={`Ubah wilayah ${item.nama}`}
                                        className={styles["tombol-aksi"]}
                                      >
                                        <Pencil size={15} aria-hidden="true" />
                                        <span>Ubah</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          setTargetHapus({
                                            tipe: "kota",
                                            id: item.id,
                                            nama: item.nama,
                                          })
                                        }
                                        aria-label={`Hapus wilayah ${item.nama}`}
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
        </section>
      ) : null}

      {tabAktif === "kecamatan" ? (
        <section
          role="tabpanel"
          id="panel-area-kecamatan"
          aria-labelledby="tab-area-kecamatan"
          className={styles["wadah-manajemen"]}
        >
          {modeForm ? (
            <form
              noValidate
              onSubmit={tanganiSimpanKecamatan}
              className={styles["kartu-form"]}
            >
              <div className={styles["kepala-form"]}>
                <h2 className={styles["judul-form"]}>
                  {modeForm === "edit"
                    ? "Ubah Kecamatan"
                    : "Tambah Kecamatan Baru"}
                </h2>
                <button
                  type="button"
                  disabled={sedangMenyimpan}
                  onClick={tutupSemuaForm}
                  className={styles["tombol-batal"]}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  <span>Kembali ke Daftar</span>
                </button>
              </div>

              <div className={styles["grid-form-2-kolom"]}>
                <div className={styles["grup-field"]}>
                  <label
                    htmlFor="kecamatan-nama"
                    className={styles["label-field"]}
                  >
                    Nama Kecamatan
                  </label>
                  <input
                    id="kecamatan-nama"
                    type="text"
                    value={formKecamatan.nama}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      const namaBaru = event.target.value;
                      setFormKecamatan((sebelum) => ({
                        ...sebelum,
                        nama: namaBaru,
                        slug: slugManualKecamatan
                          ? sebelum.slug
                          : normalisasiSlugLokasi(namaBaru),
                      }));
                      bersihkanErrorKecamatan("nama");
                    }}
                    aria-invalid={Boolean(errorFieldKecamatan.nama)}
                    aria-describedby={
                      errorFieldKecamatan.nama
                        ? "kecamatan-nama-error"
                        : undefined
                    }
                    placeholder="Contoh: Kecamatan Uji"
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="kecamatan-nama-error"
                    error={errorFieldKecamatan.nama}
                  />
                </div>

                <div className={styles["grup-field"]}>
                  <label
                    htmlFor="kecamatan-slug"
                    className={styles["label-field"]}
                  >
                    Slug Kecamatan
                  </label>
                  <input
                    id="kecamatan-slug"
                    type="text"
                    value={formKecamatan.slug}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setSlugManualKecamatan(true);
                      setFormKecamatan((sebelum) => ({
                        ...sebelum,
                        slug: event.target.value,
                      }));
                      bersihkanErrorKecamatan("slug");
                    }}
                    aria-invalid={Boolean(errorFieldKecamatan.slug)}
                    aria-describedby={
                      errorFieldKecamatan.slug
                        ? "kecamatan-slug-error"
                        : undefined
                    }
                    placeholder="kecamatan-uji"
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="kecamatan-slug-error"
                    error={errorFieldKecamatan.slug}
                  />
                </div>

                <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                  <label
                    htmlFor="kecamatan-kota"
                    className={styles["label-field"]}
                  >
                    Kota / Kabupaten Induk
                  </label>
                  <select
                    id="kecamatan-kota"
                    value={formKecamatan.kotaId}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormKecamatan((sebelum) => ({
                        ...sebelum,
                        kotaId: event.target.value,
                      }));
                      bersihkanErrorKecamatan("kotaId");
                    }}
                    aria-invalid={Boolean(errorFieldKecamatan.kotaId)}
                    aria-describedby={
                      errorFieldKecamatan.kotaId
                        ? "kecamatan-kota-error"
                        : undefined
                    }
                    className={styles["input-select"]}
                  >
                    <option value="">Pilih kota atau kabupaten</option>
                    {daftarKotaUrut.map((kota) => (
                      <option key={kota.id} value={kota.id}>
                        {kota.nama}
                      </option>
                    ))}
                  </select>
                  <PesanErrorField
                    id="kecamatan-kota-error"
                    error={errorFieldKecamatan.kotaId}
                  />
                </div>

                <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                  <label
                    htmlFor="kecamatan-catatan"
                    className={styles["label-field"]}
                  >
                    Catatan (Opsional)
                  </label>
                  <textarea
                    id="kecamatan-catatan"
                    value={formKecamatan.catatan}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormKecamatan((sebelum) => ({
                        ...sebelum,
                        catatan: event.target.value,
                      }));
                      bersihkanErrorKecamatan("catatan");
                    }}
                    aria-invalid={Boolean(errorFieldKecamatan.catatan)}
                    aria-describedby={
                      errorFieldKecamatan.catatan
                        ? "kecamatan-catatan-error"
                        : undefined
                    }
                    placeholder="Catatan cakupan perumahan atau wilayah khusus"
                    className={styles["input-textarea"]}
                  />
                  <PesanErrorField
                    id="kecamatan-catatan-error"
                    error={errorFieldKecamatan.catatan}
                  />
                </div>

                <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                  <span className={styles["label-field"]}>
                    Status Penerbitan
                  </span>
                  <div className={styles["baris-checkbox"]}>
                    <label className={styles["label-checkbox"]}>
                      <input
                        type="checkbox"
                        checked={formKecamatan.sudahTerbit}
                        disabled={sedangMenyimpan}
                        onChange={(event) =>
                          setFormKecamatan((sebelum) => ({
                            ...sebelum,
                            sudahTerbit: event.target.checked,
                          }))
                        }
                        className={styles["input-checkbox"]}
                      />
                      <span>Terbitkan di pencarian lokasi publik</span>
                    </label>
                  </div>
                </div>
              </div>

              {errorForm ? (
                <PesanErrorField id="kecamatan-form-error" error={errorForm} />
              ) : null}

              <div className={styles["aksi-form"]}>
                <button
                  type="button"
                  disabled={sedangMenyimpan}
                  onClick={tutupSemuaForm}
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
                    {sedangMenyimpan ? "Menyimpan..." : "Simpan Kecamatan"}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className={styles["baris-kepala-aksi"]}>
                <p className={styles["ringkasan-baris"]}>
                  Total {daftarKecamatan.length} kecamatan terdaftar (
                  {daftarKecamatan.filter((item) => item.sudahTerbit).length}{" "}
                  terbit)
                </p>

                {bolehUbah ? (
                  <button
                    type="button"
                    onClick={bukaFormTambahKecamatan}
                    className={styles["tombol-tambah"]}
                  >
                    <Plus size={18} aria-hidden="true" />
                    <span>Tambah Kecamatan</span>
                  </button>
                ) : null}
              </div>

              <KontrolTabelAdmin
                kataKunci={kataKunci}
                onUbahKataKunci={(nilai) => {
                  setKataKunci(nilai);
                  setHalaman(1);
                }}
                placeholderCari="Cari nama kecamatan, kota, atau catatan..."
                labelCari="Cari kecamatan"
                filterAktif={filterDropdown}
                onUbahFilter={(nilai) => {
                  setFilterDropdown(nilai);
                  setHalaman(1);
                }}
                opsiFilter={opsiFilterKota}
                labelFilter="Filter kota atau kabupaten"
                totalTampil={kecamatanTersaring.length}
                totalSemua={daftarKecamatan.length}
                halamanSaatIni={halaman}
                totalBaris={kecamatanTersaring.length}
                barisPerHalaman={BARIS_PER_HALAMAN}
                onUbahHalaman={setHalaman}
              >
                <div className={styles["kartu-tabel"]}>
                  <div
                    tabIndex={0}
                    role="region"
                    aria-label="Tabel daftar kecamatan"
                    className={styles["bungkus-tabel"]}
                  >
                    <table className={styles["tabel-admin"]}>
                      <thead>
                        <tr>
                          <th scope="col">Nama Kecamatan</th>
                          <th scope="col">Kota / Kabupaten</th>
                          <th scope="col">Provinsi</th>
                          <th scope="col">Status</th>
                          {bolehUbah ? <th scope="col">Aksi</th> : null}
                        </tr>
                      </thead>
                      <tbody>
                        {kecamatanHalaman.length === 0 ? (
                          <tr>
                            <td
                              colSpan={bolehUbah ? 5 : 4}
                              className={styles["keadaan-kosong-tabel"]}
                            >
                              Tidak ada kecamatan yang cocok dengan filter.
                            </td>
                          </tr>
                        ) : (
                          kecamatanHalaman.map((item) => {
                            const kotaTerkait = petaKota.get(item.kotaId);
                            const namaProvinsi = kotaTerkait
                              ? petaProvinsi.get(kotaTerkait.provinsiId)?.nama ??
                                "-"
                              : "-";
                            return (
                              <tr key={item.id}>
                                <td>
                                  <div className={styles["sel-utama"]}>
                                    <span className={styles["teks-primer"]}>
                                      {item.nama}
                                    </span>
                                    <span className={styles["teks-sekunder"]}>
                                      {item.slug}
                                    </span>
                                    {item.catatan ? (
                                      <span className={styles["teks-sekunder"]}>
                                        {item.catatan}
                                      </span>
                                    ) : null}
                                  </div>
                                </td>
                                <td>{kotaTerkait?.nama ?? "-"}</td>
                                <td>{namaProvinsi}</td>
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
                                          tanganiToggleTerbitKecamatan(item)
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
                                            <EyeOff
                                              size={15}
                                              aria-hidden="true"
                                            />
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
                                        onClick={() =>
                                          bukaFormEditKecamatan(item)
                                        }
                                        aria-label={`Ubah kecamatan ${item.nama}`}
                                        className={styles["tombol-aksi"]}
                                      >
                                        <Pencil size={15} aria-hidden="true" />
                                        <span>Ubah</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          setTargetHapus({
                                            tipe: "kecamatan",
                                            id: item.id,
                                            nama: item.nama,
                                          })
                                        }
                                        aria-label={`Hapus kecamatan ${item.nama}`}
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
        </section>
      ) : null}

      {tabAktif === "provinsi" ? (
        <section
          role="tabpanel"
          id="panel-area-provinsi"
          aria-labelledby="tab-area-provinsi"
          className={styles["wadah-manajemen"]}
        >
          {formProvinsi ? (
            <form
              noValidate
              onSubmit={tanganiSimpanProvinsi}
              className={styles["kartu-form"]}
            >
              <div className={styles["kepala-form"]}>
                <h2 className={styles["judul-form"]}>Ubah Data Provinsi</h2>
                <button
                  type="button"
                  disabled={sedangMenyimpan}
                  onClick={tutupSemuaForm}
                  className={styles["tombol-batal"]}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  <span>Kembali ke Daftar</span>
                </button>
              </div>

              <div className={styles["grid-form-2-kolom"]}>
                <div className={styles["grup-field"]}>
                  <label
                    htmlFor="provinsi-nama"
                    className={styles["label-field"]}
                  >
                    Nama Provinsi
                  </label>
                  <input
                    id="provinsi-nama"
                    type="text"
                    value={formProvinsi.nama}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormProvinsi((sebelum) =>
                        sebelum
                          ? { ...sebelum, nama: event.target.value }
                          : null
                      );
                      bersihkanErrorProvinsi("nama");
                    }}
                    aria-invalid={Boolean(errorFieldProvinsi.nama)}
                    aria-describedby={
                      errorFieldProvinsi.nama
                        ? "provinsi-nama-error"
                        : undefined
                    }
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="provinsi-nama-error"
                    error={errorFieldProvinsi.nama}
                  />
                </div>

                <div className={styles["grup-field"]}>
                  <label
                    htmlFor="provinsi-slug"
                    className={styles["label-field"]}
                  >
                    Slug Provinsi
                  </label>
                  <input
                    id="provinsi-slug"
                    type="text"
                    value={formProvinsi.slug}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormProvinsi((sebelum) =>
                        sebelum
                          ? { ...sebelum, slug: event.target.value }
                          : null
                      );
                      bersihkanErrorProvinsi("slug");
                    }}
                    aria-invalid={Boolean(errorFieldProvinsi.slug)}
                    aria-describedby={
                      errorFieldProvinsi.slug
                        ? "provinsi-slug-error"
                        : undefined
                    }
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="provinsi-slug-error"
                    error={errorFieldProvinsi.slug}
                  />
                </div>

                <div className={styles["grup-field"]}>
                  <label
                    htmlFor="provinsi-urutan"
                    className={styles["label-field"]}
                  >
                    Urutan Tampil
                  </label>
                  <input
                    id="provinsi-urutan"
                    type="number"
                    min={1}
                    max={999}
                    step={1}
                    value={formProvinsi.urutan}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormProvinsi((sebelum) =>
                        sebelum
                          ? { ...sebelum, urutan: event.target.value }
                          : null
                      );
                      bersihkanErrorProvinsi("urutan");
                    }}
                    aria-invalid={Boolean(errorFieldProvinsi.urutan)}
                    aria-describedby={
                      errorFieldProvinsi.urutan
                        ? "provinsi-urutan-error"
                        : undefined
                    }
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="provinsi-urutan-error"
                    error={errorFieldProvinsi.urutan}
                  />
                </div>

                <div className={styles["grup-field"]}>
                  <label
                    htmlFor="provinsi-sumber"
                    className={styles["label-field"]}
                  >
                    Sumber Data
                  </label>
                  <input
                    id="provinsi-sumber"
                    type="text"
                    value={formProvinsi.sumber}
                    disabled={sedangMenyimpan}
                    onChange={(event) => {
                      setFormProvinsi((sebelum) =>
                        sebelum
                          ? { ...sebelum, sumber: event.target.value }
                          : null
                      );
                      bersihkanErrorProvinsi("sumber");
                    }}
                    aria-invalid={Boolean(errorFieldProvinsi.sumber)}
                    aria-describedby={
                      errorFieldProvinsi.sumber
                        ? "provinsi-sumber-error"
                        : undefined
                    }
                    className={styles["input-teks"]}
                  />
                  <PesanErrorField
                    id="provinsi-sumber-error"
                    error={errorFieldProvinsi.sumber}
                  />
                </div>

                <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                  <span className={styles["label-field"]}>
                    Status Wilayah MyRepublic Air
                  </span>
                  <div className={styles["baris-checkbox"]}>
                    <label className={styles["label-checkbox"]}>
                      <input
                        type="checkbox"
                        checked={formProvinsi.wilayahAir}
                        disabled={sedangMenyimpan}
                        onChange={(event) =>
                          setFormProvinsi((sebelum) =>
                            sebelum
                              ? {
                                  ...sebelum,
                                  wilayahAir: event.target.checked,
                                }
                              : null
                          )
                        }
                        className={styles["input-checkbox"]}
                      />
                      <span>Termasuk wilayah layanan MyRepublic Air</span>
                    </label>
                  </div>
                </div>
              </div>

              {errorForm ? (
                <PesanErrorField id="provinsi-form-error" error={errorForm} />
              ) : null}

              <div className={styles["aksi-form"]}>
                <button
                  type="button"
                  disabled={sedangMenyimpan}
                  onClick={tutupSemuaForm}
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
                    {sedangMenyimpan ? "Menyimpan..." : "Simpan Provinsi"}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className={styles["baris-kepala-aksi"]}>
                <p className={styles["ringkasan-baris"]}>
                  Total {daftarProvinsi.length} provinsi terdaftar (
                  {daftarProvinsi.filter((item) => item.wilayahAir).length}{" "}
                  wilayah MyRepublic Air)
                </p>
              </div>

              <KontrolTabelAdmin
                kataKunci={kataKunci}
                onUbahKataKunci={(nilai) => {
                  setKataKunci(nilai);
                  setHalaman(1);
                }}
                placeholderCari="Cari nama provinsi atau slug..."
                labelCari="Cari provinsi"
                filterAktif={filterDropdown}
                onUbahFilter={(nilai) => {
                  setFilterDropdown(nilai);
                  setHalaman(1);
                }}
                opsiFilter={OPSI_FILTER_PROVINSI_AIR}
                labelFilter="Filter status MyRepublic Air"
                totalTampil={provinsiTersaring.length}
                totalSemua={daftarProvinsi.length}
                halamanSaatIni={halaman}
                totalBaris={provinsiTersaring.length}
                barisPerHalaman={BARIS_PER_HALAMAN}
                onUbahHalaman={setHalaman}
              >
                <div className={styles["kartu-tabel"]}>
                  <div
                    tabIndex={0}
                    role="region"
                    aria-label="Tabel daftar provinsi"
                    className={styles["bungkus-tabel"]}
                  >
                    <table className={styles["tabel-admin"]}>
                      <thead>
                        <tr>
                          <th scope="col">Urutan</th>
                          <th scope="col">Nama Provinsi</th>
                          <th scope="col">Wilayah MyRepublic Air</th>
                          <th scope="col">Sumber</th>
                          {bolehUbah ? <th scope="col">Aksi</th> : null}
                        </tr>
                      </thead>
                      <tbody>
                        {provinsiHalaman.length === 0 ? (
                          <tr>
                            <td
                              colSpan={bolehUbah ? 5 : 4}
                              className={styles["keadaan-kosong-tabel"]}
                            >
                              Tidak ada provinsi yang cocok dengan filter.
                            </td>
                          </tr>
                        ) : (
                          provinsiHalaman.map((item) => (
                            <tr key={item.id}>
                              <td className={styles["sel-angka"]}>
                                {item.urutan}
                              </td>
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
                                <span
                                  className={`${styles["lencana-status"]} ${
                                    item.wilayahAir
                                      ? styles["status-sekunder"]
                                      : styles["status-kategori"]
                                  }`}
                                >
                                  {item.wilayahAir
                                    ? "Wilayah Air"
                                    : "Non-Wilayah Air"}
                                </span>
                              </td>
                              <td>
                                <span className={styles["teks-sekunder"]}>
                                  {item.sumber}
                                </span>
                              </td>
                              {bolehUbah ? (
                                <td>
                                  <div className={styles["daftar-aksi-baris"]}>
                                    <button
                                      type="button"
                                      disabled={sedangToggleId === item.id}
                                      onClick={() =>
                                        tanganiToggleWilayahAirProvinsi(item)
                                      }
                                      aria-label={
                                        item.wilayahAir
                                          ? `Nonaktifkan wilayah Air ${item.nama}`
                                          : `Aktifkan wilayah Air ${item.nama}`
                                      }
                                      className={
                                        item.wilayahAir
                                          ? styles["tombol-aksi"]
                                          : styles["tombol-aksi-terbit"]
                                      }
                                    >
                                      <Wifi size={15} aria-hidden="true" />
                                      <span>
                                        {item.wilayahAir
                                          ? "Nonaktifkan Air"
                                          : "Aktifkan Air"}
                                      </span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => bukaFormEditProvinsi(item)}
                                      aria-label={`Ubah provinsi ${item.nama}`}
                                      className={styles["tombol-aksi"]}
                                    >
                                      <Pencil size={15} aria-hidden="true" />
                                      <span>Ubah</span>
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
      ) : null}

      {tabAktif === "statistik" ? (
        <section
          role="tabpanel"
          id="panel-area-statistik"
          aria-labelledby="tab-area-statistik"
          className={styles["wadah-manajemen"]}
        >
          <div className={styles["kartu-statistik-preview"]}>
            <div className={styles["kotak-angka-statistik"]}>
              <span className={styles["label-angka-statistik"]}>
                Kota Terjangkau
              </span>
              <span className={styles["nilai-angka-statistik"]}>
                {formStatistik.kota || "0"}
              </span>
            </div>

            <div className={styles["kotak-angka-statistik"]}>
              <span className={styles["label-angka-statistik"]}>
                Kabupaten Terjangkau
              </span>
              <span className={styles["nilai-angka-statistik"]}>
                {formStatistik.kabupaten || "0"}
              </span>
            </div>

            <div className={styles["kotak-angka-statistik"]}>
              <span className={styles["label-angka-statistik"]}>
                Total Kota &amp; Kabupaten
              </span>
              <span className={styles["nilai-angka-statistik"]}>
                {formStatistik.totalKotaKabupaten || "0"}
              </span>
            </div>
          </div>

          <form
            noValidate
            onSubmit={tanganiSimpanStatistik}
            className={styles["kartu-form"]}
          >
            <div className={styles["kepala-form"]}>
              <h2 className={styles["judul-form"]}>
                Statistik Cakupan Area Nasional
              </h2>
            </div>

            <div className={styles["grid-form-2-kolom"]}>
              <div className={styles["grup-field"]}>
                <label
                  htmlFor="statistik-kota"
                  className={styles["label-field"]}
                >
                  Jumlah Kota Terjangkau
                </label>
                <input
                  id="statistik-kota"
                  type="number"
                  min={0}
                  max={10000}
                  step={1}
                  value={formStatistik.kota}
                  disabled={!bolehUbah || sedangMenyimpan}
                  onChange={(event) => {
                    setFormStatistik((sebelum) => ({
                      ...sebelum,
                      kota: event.target.value,
                    }));
                    bersihkanErrorStatistik("kota");
                  }}
                  aria-invalid={Boolean(errorFieldStatistik.kota)}
                  aria-describedby={
                    errorFieldStatistik.kota
                      ? "statistik-kota-error"
                      : undefined
                  }
                  placeholder="64"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="statistik-kota-error"
                  error={errorFieldStatistik.kota}
                />
              </div>

              <div className={styles["grup-field"]}>
                <label
                  htmlFor="statistik-kabupaten"
                  className={styles["label-field"]}
                >
                  Jumlah Kabupaten Terjangkau
                </label>
                <input
                  id="statistik-kabupaten"
                  type="number"
                  min={0}
                  max={10000}
                  step={1}
                  value={formStatistik.kabupaten}
                  disabled={!bolehUbah || sedangMenyimpan}
                  onChange={(event) => {
                    setFormStatistik((sebelum) => ({
                      ...sebelum,
                      kabupaten: event.target.value,
                    }));
                    bersihkanErrorStatistik("kabupaten");
                  }}
                  aria-invalid={Boolean(errorFieldStatistik.kabupaten)}
                  aria-describedby={
                    errorFieldStatistik.kabupaten
                      ? "statistik-kabupaten-error"
                      : undefined
                  }
                  placeholder="98"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="statistik-kabupaten-error"
                  error={errorFieldStatistik.kabupaten}
                />
              </div>

              <div className={styles["grup-field"]}>
                <label
                  htmlFor="statistik-total"
                  className={styles["label-field"]}
                >
                  Total Kota &amp; Kabupaten
                </label>
                <input
                  id="statistik-total"
                  type="number"
                  min={0}
                  max={20000}
                  step={1}
                  value={formStatistik.totalKotaKabupaten}
                  disabled={!bolehUbah || sedangMenyimpan}
                  onChange={(event) => {
                    setFormStatistik((sebelum) => ({
                      ...sebelum,
                      totalKotaKabupaten: event.target.value,
                    }));
                    bersihkanErrorStatistik("totalKotaKabupaten");
                  }}
                  aria-invalid={Boolean(errorFieldStatistik.totalKotaKabupaten)}
                  aria-describedby={
                    errorFieldStatistik.totalKotaKabupaten
                      ? "statistik-total-error"
                      : undefined
                  }
                  placeholder="162"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="statistik-total-error"
                  error={errorFieldStatistik.totalKotaKabupaten}
                />
              </div>

              <div className={styles["grup-field"]}>
                <label
                  htmlFor="statistik-sumber"
                  className={styles["label-field"]}
                >
                  Sumber Data
                </label>
                <input
                  id="statistik-sumber"
                  type="text"
                  value={formStatistik.sumber}
                  disabled={!bolehUbah || sedangMenyimpan}
                  onChange={(event) => {
                    setFormStatistik((sebelum) => ({
                      ...sebelum,
                      sumber: event.target.value,
                    }));
                    bersihkanErrorStatistik("sumber");
                  }}
                  aria-invalid={Boolean(errorFieldStatistik.sumber)}
                  aria-describedby={
                    errorFieldStatistik.sumber
                      ? "statistik-sumber-error"
                      : undefined
                  }
                  placeholder="Admin CMS"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="statistik-sumber-error"
                  error={errorFieldStatistik.sumber}
                />
              </div>
            </div>

            {errorForm ? (
              <PesanErrorField id="statistik-form-error" error={errorForm} />
            ) : null}

            {bolehUbah ? (
              <div className={styles["aksi-form"]}>
                <button
                  type="submit"
                  disabled={sedangMenyimpan}
                  className={styles["tombol-simpan"]}
                >
                  <Save size={16} aria-hidden="true" />
                  <span>
                    {sedangMenyimpan ? "Menyimpan..." : "Simpan Statistik Area"}
                  </span>
                </button>
              </div>
            ) : null}
          </form>
        </section>
      ) : null}

      {bolehUbah ? (
        <ModalKonfirmasiHapus
          terbuka={Boolean(targetHapus)}
          judul={
            targetHapus?.tipe === "kota"
              ? "Hapus Kota / Kabupaten"
              : "Hapus Kecamatan"
          }
          namaEntitas={targetHapus?.nama ?? ""}
          deskripsi={
            targetHapus?.tipe === "kota"
              ? "Menghapus wilayah ini juga akan menghapus seluruh kecamatan di bawahnya:"
              : undefined
          }
          sedangMenghapus={sedangMenghapus}
          onBatal={() => setTargetHapus(null)}
          onKonfirmasi={tanganiKonfirmasiHapus}
        />
      ) : null}

      <ToastAdmin toast={toast} onTutup={tutupToast} />
    </div>
  );
}
