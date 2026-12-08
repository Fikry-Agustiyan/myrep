"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Pencil, Plus, Save, ShieldAlert, Trash2 } from "lucide-react";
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
import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import {
  hapusPaketAdmin,
  simpanPaketAdmin,
  ubahTerbitPaketAdmin,
  type BarisPaketAdmin,
} from "@/lib/admin/aksi-paket";
import type { PeranAdmin } from "@/lib/admin/rbac";
import {
  LABEL_KATEGORI_PAKET,
  type KategoriPaket,
  type PaketPublik,
} from "@/lib/katalog/cakupan-lokasi";
import { formatKecepatan, formatRupiah } from "@/lib/validasi/harga-dan-ppn";
import {
  KODE_ERROR,
  buatResponsError,
  type ResponsError,
} from "@/lib/validasi/kode-error";
import {
  DAFTAR_KATEGORI_PAKET_ADMIN,
  parseDaftarBaris,
  petakanErrorSkemaAdmin,
  skemaPaketAdmin,
  type MasukanPaketAdmin,
} from "@/lib/validasi/skema-admin";
import { normalisasiSlugLokasi } from "@/lib/validasi/url-dan-formulir";
import styles from "./manajemen-tabel.module.css";

export interface PropsManajemenPaket {
  daftarPaketAwal: BarisPaketAdmin[];
  nomorWaSales: string;
  peran: PeranAdmin;
}

interface StateFormPaket {
  id?: string;
  nama: string;
  slug: string;
  kategori: KategoriPaket;
  subTab: string;
  kecepatanMbps: string;
  kecepatanBoosterMbps: string;
  hargaBulananIdr: string;
  hargaCoretIdr: string;
  hargaTermasukPpn: boolean;
  idealPerangkat: string;
  maksPerangkat: string;
  labelUnggulan: string;
  addonGratisTeks: string;
  benefitTeks: string;
  catatanPublik: string;
  catatan: string;
  sumber: string;
  sudahTerbit: boolean;
  sumberSekunder: boolean;
}

type KunciFieldPaket =
  | "nama"
  | "slug"
  | "kategori"
  | "subTab"
  | "kecepatanMbps"
  | "kecepatanBoosterMbps"
  | "hargaBulananIdr"
  | "hargaCoretIdr"
  | "idealPerangkat"
  | "maksPerangkat"
  | "labelUnggulan"
  | "addonGratis"
  | "benefit"
  | "catatanPublik"
  | "catatan"
  | "sumber";

const OPSI_FILTER_KATEGORI: readonly OpsiFilterTabel[] = [
  { value: "", label: "Semua Kategori" },
  ...DAFTAR_KATEGORI_PAKET_ADMIN.map((kategori) => ({
    value: kategori,
    label: LABEL_KATEGORI_PAKET[kategori],
  })),
];

function buatFormKosongPaket(): StateFormPaket {
  return {
    nama: "",
    slug: "",
    kategori: "internet_only",
    subTab: "",
    kecepatanMbps: "150",
    kecepatanBoosterMbps: "",
    hargaBulananIdr: "250000",
    hargaCoretIdr: "",
    hargaTermasukPpn: false,
    idealPerangkat: "",
    maksPerangkat: "",
    labelUnggulan: "",
    addonGratisTeks: "",
    benefitTeks: "Internet UNLIMITED Tanpa FUP\nInclude ONT/Modem",
    catatanPublik: "",
    catatan: "",
    sumber: "Admin CMS",
    sudahTerbit: false,
    sumberSekunder: false,
  };
}

function buatFormDariBaris(item: BarisPaketAdmin): StateFormPaket {
  return {
    id: item.id,
    nama: item.nama,
    slug: item.slug,
    kategori: item.kategori,
    subTab: item.subTab ?? "",
    kecepatanMbps: String(item.kecepatanMbps),
    kecepatanBoosterMbps:
      item.kecepatanBoosterMbps !== null ? String(item.kecepatanBoosterMbps) : "",
    hargaBulananIdr:
      item.hargaBulananIdr !== null ? String(item.hargaBulananIdr) : "",
    hargaCoretIdr: item.hargaCoretIdr !== null ? String(item.hargaCoretIdr) : "",
    hargaTermasukPpn: item.hargaTermasukPpn,
    idealPerangkat: item.idealPerangkat ?? "",
    maksPerangkat: item.maksPerangkat !== null ? String(item.maksPerangkat) : "",
    labelUnggulan: item.labelUnggulan ?? "",
    addonGratisTeks: item.addonGratis.join("\n"),
    benefitTeks: item.benefit.join("\n"),
    catatanPublik: item.catatanPublik ?? "",
    catatan: item.catatan ?? "",
    sumber: item.sumber,
    sudahTerbit: item.sudahTerbit,
    sumberSekunder: item.sumberSekunder,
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

function parseAngkaPreviewPositif(nilai: string, fallback: number): number {
  const bersih = nilai.trim();
  if (!bersih) {
    return fallback;
  }
  const angka = Number(bersih);
  return Number.isFinite(angka) && angka > 0 ? Math.round(angka) : fallback;
}

function parseAngkaPreviewOpsional(nilai: string): number | null {
  const bersih = nilai.trim();
  if (!bersih) {
    return null;
  }
  const angka = Number(bersih);
  return Number.isFinite(angka) && angka > 0 ? Math.round(angka) : null;
}

export function ManajemenPaket({
  daftarPaketAwal,
  nomorWaSales,
  peran,
}: PropsManajemenPaket) {
  const router = useRouter();
  const bolehUbah = peran === "admin" || peran === "editor";

  const [daftarPaket, setDaftarPaket] =
    useState<BarisPaketAdmin[]>(daftarPaketAwal);
  const [kataKunci, setKataKunci] = useState("");
  const [filterKategori, setFilterKategori] = useState("");
  const [halaman, setHalaman] = useState(1);

  const [modeForm, setModeForm] = useState<"tambah" | "edit" | null>(null);
  const [form, setForm] = useState<StateFormPaket>(() => buatFormKosongPaket());
  const [slugManual, setSlugManual] = useState(false);
  const [errorField, setErrorField] = useState<
    Partial<Record<KunciFieldPaket, ResponsError>>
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

  const paketTersaring = useMemo(() => {
    const kueri = kataKunci.trim().toLowerCase();
    return daftarPaket.filter((item) => {
      if (filterKategori && item.kategori !== filterKategori) {
        return false;
      }
      if (!kueri) {
        return true;
      }
      const gabungan = [
        item.nama,
        item.slug,
        item.subTab ?? "",
        LABEL_KATEGORI_PAKET[item.kategori],
      ]
        .join(" ")
        .toLowerCase();
      return gabungan.includes(kueri);
    });
  }, [daftarPaket, kataKunci, filterKategori]);

  const paketHalaman = useMemo(
    () => potongDataHalaman(paketTersaring, halaman, BARIS_PER_HALAMAN),
    [paketTersaring, halaman]
  );

  const paketPratinjau: PaketPublik = {
    id: form.id ?? "pratinjau-paket",
    slug: form.slug.trim() || "pratinjau-paket",
    nama: form.nama.trim() || "Nama Paket",
    kategori: form.kategori,
    subTab: form.subTab.trim() || null,
    kecepatanMbps: parseAngkaPreviewPositif(form.kecepatanMbps, 150),
    kecepatanBoosterMbps: parseAngkaPreviewOpsional(form.kecepatanBoosterMbps),
    hargaBulananIdr: parseAngkaPreviewOpsional(form.hargaBulananIdr),
    hargaTermasukPpn: form.hargaTermasukPpn,
    hargaCoretIdr: parseAngkaPreviewOpsional(form.hargaCoretIdr),
    idealPerangkat: form.idealPerangkat.trim() || null,
    maksPerangkat: parseAngkaPreviewOpsional(form.maksPerangkat),
    addonGratis: Array.from(new Set(parseDaftarBaris(form.addonGratisTeks))),
    labelUnggulan: form.labelUnggulan.trim() || null,
    benefit: Array.from(new Set(parseDaftarBaris(form.benefitTeks))),
    catatanPublik: form.catatanPublik.trim() || null,
    sudahTerbit: form.sudahTerbit,
    sumberSekunder: form.sumberSekunder,
  };

  const bersihkanErrorField = buatPembersihErrorForm<KunciFieldPaket>(
    setErrorField,
    setErrorForm
  );

  function bukaFormTambah() {
    if (!bolehUbah) {
      return;
    }
    setForm(buatFormKosongPaket());
    setSlugManual(false);
    setErrorField({});
    setErrorForm(null);
    setModeForm("tambah");
  }

  function bukaFormEdit(item: BarisPaketAdmin) {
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

    const payload: MasukanPaketAdmin = {
      id: form.id,
      nama: form.nama,
      slug: form.slug,
      kategori: form.kategori,
      subTab: form.subTab || null,
      kecepatanMbps: parseAngkaWajib(form.kecepatanMbps),
      kecepatanBoosterMbps: parseAngkaOpsional(form.kecepatanBoosterMbps),
      hargaBulananIdr: parseAngkaOpsional(form.hargaBulananIdr),
      hargaTermasukPpn: form.hargaTermasukPpn,
      hargaCoretIdr: parseAngkaOpsional(form.hargaCoretIdr),
      idealPerangkat: form.idealPerangkat || null,
      maksPerangkat: parseAngkaOpsional(form.maksPerangkat),
      addonGratis: parseDaftarBaris(form.addonGratisTeks),
      labelUnggulan: form.labelUnggulan || null,
      benefit: parseDaftarBaris(form.benefitTeks),
      catatanPublik: form.catatanPublik || null,
      catatan: form.catatan || null,
      sumber: form.sumber,
      sudahTerbit: form.sudahTerbit,
      sumberSekunder: form.sumberSekunder,
    };

    const validasiKlien = skemaPaketAdmin.safeParse(payload);
    if (!validasiKlien.success) {
      setErrorField(
        petakanErrorSkemaAdmin<KunciFieldPaket>(validasiKlien.error.issues)
      );
      setErrorForm(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    setSedangMenyimpan(true);

    try {
      const hasil = await simpanPaketAdmin(validasiKlien.data);
      if (!hasil.sukses) {
        setErrorForm(hasil.error);
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarPaket((sebelum) => {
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
      tampilkanToast(`Paket "${hasil.data.nama}" berhasil disimpan.`);
      router.refresh();
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorForm(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangMenyimpan(false);
    }
  }

  async function tanganiToggleTerbit(item: BarisPaketAdmin) {
    if (!bolehUbah) {
      return;
    }

    setSedangToggleId(item.id);

    try {
      const hasil = await ubahTerbitPaketAdmin(item.id, !item.sudahTerbit);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarPaket((sebelum) =>
        sebelum.map((baris) =>
          baris.id === hasil.data.id ? hasil.data : baris
        )
      );
      tampilkanToast(
        hasil.data.sudahTerbit
          ? `Paket "${hasil.data.nama}" berhasil diterbitkan.`
          : `Paket "${hasil.data.nama}" diubah menjadi draf.`
      );
      router.refresh();
    } catch {
      tampilkanToast(buatResponsError(KODE_ERROR.KESALAHAN_SERVER).pesan, "error");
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
      const hasil = await hapusPaketAdmin(targetHapus.id);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      const sisa = daftarPaket.filter((baris) => baris.id !== hasil.data.id);
      setDaftarPaket(sisa);
      setTargetHapus(null);
      const totalHalamanBaru = Math.max(
        1,
        Math.ceil(sisa.length / BARIS_PER_HALAMAN)
      );
      if (halaman > totalHalamanBaru) {
        setHalaman(totalHalamanBaru);
      }
      tampilkanToast(`Paket "${hasil.data.nama}" berhasil dihapus.`);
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
            Anda masuk dengan peran Viewer (hanya baca). Tindakan tambah, ubah,
            penerbitan, dan hapus data dinonaktifkan.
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
                {modeForm === "edit" ? "Ubah Data Paket" : "Tambah Paket Baru"}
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
                <label htmlFor="paket-nama" className={styles["label-field"]}>
                  Nama Paket
                </label>
                <input
                  id="paket-nama"
                  type="text"
                  value={form.nama}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    const namaBaru = event.target.value;
                    setForm((sebelum) => ({
                      ...sebelum,
                      nama: namaBaru,
                      slug: slugManual
                        ? sebelum.slug
                        : namaBaru.trim()
                          ? normalisasiSlugLokasi(
                              `${namaBaru} ${sebelum.kategori.replace(/_/g, " ")}`
                            )
                          : "",
                    }));
                    bersihkanErrorField("nama");
                  }}
                  aria-invalid={Boolean(errorField.nama)}
                  aria-describedby={errorField.nama ? "paket-nama-error" : undefined}
                  placeholder="Contoh: Velo"
                  className={styles["input-teks"]}
                />
                <PesanErrorField id="paket-nama-error" error={errorField.nama} />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="paket-slug" className={styles["label-field"]}>
                  Slug URL Paket
                </label>
                <input
                  id="paket-slug"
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
                  aria-describedby={errorField.slug ? "paket-slug-error" : undefined}
                  placeholder="velo-internet-only"
                  className={styles["input-teks"]}
                />
                <PesanErrorField id="paket-slug-error" error={errorField.slug} />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="paket-kategori" className={styles["label-field"]}>
                  Kategori Paket
                </label>
                <select
                  id="paket-kategori"
                  value={form.kategori}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    const kategoriBaru = event.target.value as KategoriPaket;
                    setForm((sebelum) => ({
                      ...sebelum,
                      kategori: kategoriBaru,
                      slug: slugManual
                        ? sebelum.slug
                        : sebelum.nama.trim()
                          ? normalisasiSlugLokasi(
                              `${sebelum.nama} ${kategoriBaru.replace(/_/g, " ")}`
                            )
                          : "",
                    }));
                    bersihkanErrorField("kategori");
                  }}
                  aria-invalid={Boolean(errorField.kategori)}
                  aria-describedby={
                    errorField.kategori ? "paket-kategori-error" : undefined
                  }
                  className={styles["input-select"]}
                >
                  {DAFTAR_KATEGORI_PAKET_ADMIN.map((kategori) => (
                    <option key={kategori} value={kategori}>
                      {LABEL_KATEGORI_PAKET[kategori]}
                    </option>
                  ))}
                </select>
                <PesanErrorField
                  id="paket-kategori-error"
                  error={errorField.kategori}
                />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="paket-subtab" className={styles["label-field"]}>
                  Sub-Tab (Opsional)
                </label>
                <input
                  id="paket-subtab"
                  type="text"
                  value={form.subTab}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      subTab: event.target.value,
                    }));
                    bersihkanErrorField("subTab");
                  }}
                  aria-invalid={Boolean(errorField.subTab)}
                  aria-describedby={
                    errorField.subTab ? "paket-subtab-error" : undefined
                  }
                  placeholder="Contoh: Star Movie, Planet Movie"
                  className={styles["input-teks"]}
                />
                <PesanErrorField id="paket-subtab-error" error={errorField.subTab} />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="paket-kecepatan" className={styles["label-field"]}>
                  Kecepatan (Mbps)
                </label>
                <input
                  id="paket-kecepatan"
                  type="number"
                  min={1}
                  step={1}
                  value={form.kecepatanMbps}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      kecepatanMbps: event.target.value,
                    }));
                    bersihkanErrorField("kecepatanMbps");
                  }}
                  aria-invalid={Boolean(errorField.kecepatanMbps)}
                  aria-describedby={
                    errorField.kecepatanMbps ? "paket-kecepatan-error" : undefined
                  }
                  placeholder="150"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="paket-kecepatan-error"
                  error={errorField.kecepatanMbps}
                />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="paket-booster" className={styles["label-field"]}>
                  Kecepatan Booster Mbps (Opsional)
                </label>
                <input
                  id="paket-booster"
                  type="number"
                  min={1}
                  step={1}
                  value={form.kecepatanBoosterMbps}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      kecepatanBoosterMbps: event.target.value,
                    }));
                    bersihkanErrorField("kecepatanBoosterMbps");
                  }}
                  aria-invalid={Boolean(errorField.kecepatanBoosterMbps)}
                  aria-describedby={
                    errorField.kecepatanBoosterMbps
                      ? "paket-booster-error"
                      : undefined
                  }
                  placeholder="Kosongkan jika tidak ada"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="paket-booster-error"
                  error={errorField.kecepatanBoosterMbps}
                />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="paket-harga" className={styles["label-field"]}>
                  Harga Bulanan IDR (Opsional)
                </label>
                <input
                  id="paket-harga"
                  type="number"
                  min={1}
                  step={1}
                  value={form.hargaBulananIdr}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      hargaBulananIdr: event.target.value,
                    }));
                    bersihkanErrorField("hargaBulananIdr");
                  }}
                  aria-invalid={Boolean(errorField.hargaBulananIdr)}
                  aria-describedby={
                    errorField.hargaBulananIdr ? "paket-harga-error" : undefined
                  }
                  placeholder="Kosongkan jika Hubungi Sales"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="paket-harga-error"
                  error={errorField.hargaBulananIdr}
                />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="paket-harga-coret" className={styles["label-field"]}>
                  Harga Coret IDR (Opsional)
                </label>
                <input
                  id="paket-harga-coret"
                  type="number"
                  min={1}
                  step={1}
                  value={form.hargaCoretIdr}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      hargaCoretIdr: event.target.value,
                    }));
                    bersihkanErrorField("hargaCoretIdr");
                  }}
                  aria-invalid={Boolean(errorField.hargaCoretIdr)}
                  aria-describedby={
                    errorField.hargaCoretIdr
                      ? "paket-harga-coret-error"
                      : undefined
                  }
                  placeholder="Kosongkan jika tidak ada"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="paket-harga-coret-error"
                  error={errorField.hargaCoretIdr}
                />
              </div>

              <div className={styles["grup-field"]}>
                <label
                  htmlFor="paket-ideal-perangkat"
                  className={styles["label-field"]}
                >
                  Ideal Perangkat (Opsional)
                </label>
                <input
                  id="paket-ideal-perangkat"
                  type="text"
                  value={form.idealPerangkat}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      idealPerangkat: event.target.value,
                    }));
                    bersihkanErrorField("idealPerangkat");
                  }}
                  aria-invalid={Boolean(errorField.idealPerangkat)}
                  aria-describedby={
                    errorField.idealPerangkat
                      ? "paket-ideal-perangkat-error"
                      : undefined
                  }
                  placeholder="Contoh: 1-8 device"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="paket-ideal-perangkat-error"
                  error={errorField.idealPerangkat}
                />
              </div>

              <div className={styles["grup-field"]}>
                <label
                  htmlFor="paket-maks-perangkat"
                  className={styles["label-field"]}
                >
                  Maksimal Perangkat (Opsional)
                </label>
                <input
                  id="paket-maks-perangkat"
                  type="number"
                  min={1}
                  step={1}
                  value={form.maksPerangkat}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      maksPerangkat: event.target.value,
                    }));
                    bersihkanErrorField("maksPerangkat");
                  }}
                  aria-invalid={Boolean(errorField.maksPerangkat)}
                  aria-describedby={
                    errorField.maksPerangkat
                      ? "paket-maks-perangkat-error"
                      : undefined
                  }
                  placeholder="8"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="paket-maks-perangkat-error"
                  error={errorField.maksPerangkat}
                />
              </div>

              <div className={styles["grup-field"]}>
                <label
                  htmlFor="paket-label-unggulan"
                  className={styles["label-field"]}
                >
                  Label Unggulan (Opsional)
                </label>
                <input
                  id="paket-label-unggulan"
                  type="text"
                  value={form.labelUnggulan}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      labelUnggulan: event.target.value,
                    }));
                    bersihkanErrorField("labelUnggulan");
                  }}
                  aria-invalid={Boolean(errorField.labelUnggulan)}
                  aria-describedby={
                    errorField.labelUnggulan
                      ? "paket-label-unggulan-error"
                      : undefined
                  }
                  placeholder="Contoh: Paling Populer"
                  className={styles["input-teks"]}
                />
                <PesanErrorField
                  id="paket-label-unggulan-error"
                  error={errorField.labelUnggulan}
                />
              </div>

              <div className={styles["grup-field"]}>
                <label htmlFor="paket-sumber" className={styles["label-field"]}>
                  Sumber Data
                </label>
                <input
                  id="paket-sumber"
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
                    errorField.sumber ? "paket-sumber-error" : undefined
                  }
                  placeholder="Admin CMS"
                  className={styles["input-teks"]}
                />
                <PesanErrorField id="paket-sumber-error" error={errorField.sumber} />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <label htmlFor="paket-benefit" className={styles["label-field"]}>
                  Daftar Benefit (1 baris per poin)
                </label>
                <textarea
                  id="paket-benefit"
                  value={form.benefitTeks}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      benefitTeks: event.target.value,
                    }));
                    bersihkanErrorField("benefit");
                  }}
                  aria-invalid={Boolean(errorField.benefit)}
                  aria-describedby={
                    errorField.benefit ? "paket-benefit-error" : undefined
                  }
                  placeholder="Internet UNLIMITED Tanpa FUP&#10;Include ONT/Modem"
                  className={styles["input-textarea"]}
                />
                <PesanErrorField
                  id="paket-benefit-error"
                  error={errorField.benefit}
                />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <label
                  htmlFor="paket-addon-gratis"
                  className={styles["label-field"]}
                >
                  Slug Add-on Gratis (1 slug per baris, opsional)
                </label>
                <textarea
                  id="paket-addon-gratis"
                  value={form.addonGratisTeks}
                  disabled={sedangMenyimpan}
                  onChange={(event) => {
                    setForm((sebelum) => ({
                      ...sebelum,
                      addonGratisTeks: event.target.value,
                    }));
                    bersihkanErrorField("addonGratis");
                  }}
                  aria-invalid={Boolean(errorField.addonGratis)}
                  aria-describedby={
                    errorField.addonGratis
                      ? "paket-addon-gratis-error"
                      : undefined
                  }
                  placeholder="vidio-platinum&#10;genflix"
                  className={styles["input-textarea"]}
                />
                <PesanErrorField
                  id="paket-addon-gratis-error"
                  error={errorField.addonGratis}
                />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <label
                  htmlFor="paket-catatan-publik"
                  className={styles["label-field"]}
                >
                  Catatan Publik (Tampil di kartu publik, opsional)
                </label>
                <textarea
                  id="paket-catatan-publik"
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
                    errorField.catatanPublik
                      ? "paket-catatan-publik-error"
                      : undefined
                  }
                  placeholder="Contoh: Hanya tersedia di area tertentu."
                  className={styles["input-textarea"]}
                />
                <PesanErrorField
                  id="paket-catatan-publik-error"
                  error={errorField.catatanPublik}
                />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <label htmlFor="paket-catatan" className={styles["label-field"]}>
                  Catatan Internal CMS (Opsional)
                </label>
                <textarea
                  id="paket-catatan"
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
                  aria-describedby={
                    errorField.catatan ? "paket-catatan-error" : undefined
                  }
                  placeholder="Catatan verifikasi harga atau promo internal"
                  className={styles["input-textarea"]}
                />
                <PesanErrorField
                  id="paket-catatan-error"
                  error={errorField.catatan}
                />
              </div>

              <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
                <span className={styles["label-field"]}>Pengaturan Paket</span>
                <div className={styles["baris-checkbox"]}>
                  <label className={styles["label-checkbox"]}>
                    <input
                      type="checkbox"
                      checked={form.hargaTermasukPpn}
                      disabled={sedangMenyimpan}
                      onChange={(event) =>
                        setForm((sebelum) => ({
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
                      checked={form.sumberSekunder}
                      disabled={sedangMenyimpan}
                      onChange={(event) =>
                        setForm((sebelum) => ({
                          ...sebelum,
                          sumberSekunder: event.target.checked,
                        }))
                      }
                      className={styles["input-checkbox"]}
                    />
                    <span>Sumber sekunder (tombol Hubungi Sales)</span>
                  </label>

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
                    <span>Terbitkan di katalog publik</span>
                  </label>
                </div>
              </div>
            </div>

            {errorForm ? (
              <PesanErrorField id="paket-form-error" error={errorForm} />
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
                <span>{sedangMenyimpan ? "Menyimpan..." : "Simpan Paket"}</span>
              </button>
            </div>
          </form>

          <aside
            aria-label="Pratinjau langsung kartu paket"
            className={styles["kolom-preview"]}
          >
            <div className={styles["kartu-wadah-preview"]}>
              <div className={styles["kepala-preview"]}>
                <h2 className={styles["judul-preview"]}>Live Preview Kartu Paket</h2>
                <span className={styles["badge-preview"]}>Langsung</span>
              </div>

              <KartuPaket
                paket={paketPratinjau}
                nomorWaSales={nomorWaSales}
                modePpn="sebelum"
                tampilkanSublabelKategori
              />
            </div>
          </aside>
        </div>
      ) : (
        <>
          <div className={styles["baris-kepala-aksi"]}>
            <p className={styles["ringkasan-baris"]}>
              Total {daftarPaket.length} paket terdaftar (
              {daftarPaket.filter((item) => item.sudahTerbit).length} terbit)
            </p>

            {bolehUbah ? (
              <button
                type="button"
                onClick={bukaFormTambah}
                className={styles["tombol-tambah"]}
              >
                <Plus size={18} aria-hidden="true" />
                <span>Tambah Paket</span>
              </button>
            ) : null}
          </div>

          <KontrolTabelAdmin
            kataKunci={kataKunci}
            onUbahKataKunci={(nilai) => {
              setKataKunci(nilai);
              setHalaman(1);
            }}
            placeholderCari="Cari nama paket, slug, atau sub-tab..."
            labelCari="Cari paket internet"
            filterAktif={filterKategori}
            onUbahFilter={(nilai) => {
              setFilterKategori(nilai);
              setHalaman(1);
            }}
            opsiFilter={OPSI_FILTER_KATEGORI}
            labelFilter="Filter kategori paket"
            totalTampil={paketTersaring.length}
            totalSemua={daftarPaket.length}
            halamanSaatIni={halaman}
            totalBaris={paketTersaring.length}
            barisPerHalaman={BARIS_PER_HALAMAN}
            onUbahHalaman={setHalaman}
          >
            <div className={styles["kartu-tabel"]}>
              <div
                tabIndex={0}
                role="region"
                aria-label="Tabel daftar paket internet"
                className={styles["bungkus-tabel"]}
              >
                <table className={styles["tabel-admin"]}>
                  <thead>
                    <tr>
                      <th scope="col">Nama Paket</th>
                      <th scope="col">Kategori</th>
                      <th scope="col">Kecepatan</th>
                      <th scope="col">Harga Bulanan</th>
                      <th scope="col">Status</th>
                      {bolehUbah ? <th scope="col">Aksi</th> : null}
                    </tr>
                  </thead>
                  <tbody>
                    {paketHalaman.length === 0 ? (
                      <tr>
                        <td
                          colSpan={bolehUbah ? 6 : 5}
                          className={styles["keadaan-kosong-tabel"]}
                        >
                          Tidak ada paket yang cocok dengan filter pencarian.
                        </td>
                      </tr>
                    ) : (
                      paketHalaman.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <div className={styles["sel-utama"]}>
                              <span className={styles["teks-primer"]}>
                                {item.nama}
                              </span>
                              <span className={styles["teks-sekunder"]}>
                                {item.slug}
                              </span>
                              {item.sumberSekunder ? (
                                <span
                                  className={`${styles["lencana-status"]} ${styles["status-sekunder"]}`}
                                >
                                  Sumber Sekunder
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td>
                            <div className={styles["sel-utama"]}>
                              <span className={styles["teks-primer"]}>
                                {LABEL_KATEGORI_PAKET[item.kategori]}
                              </span>
                              {item.subTab ? (
                                <span className={styles["teks-sekunder"]}>
                                  {item.subTab}
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td className={styles["sel-angka"]}>
                            <div className={styles["sel-utama"]}>
                              <span className={styles["teks-primer"]}>
                                {formatKecepatan(item.kecepatanMbps)}
                              </span>
                              {item.kecepatanBoosterMbps ? (
                                <span className={styles["teks-sekunder"]}>
                                  Booster ke {item.kecepatanBoosterMbps} Mbps
                                </span>
                              ) : null}
                            </div>
                          </td>
                          <td className={styles["sel-angka"]}>
                            <div className={styles["sel-utama"]}>
                              <span className={styles["teks-primer"]}>
                                {item.hargaBulananIdr !== null
                                  ? formatRupiah(item.hargaBulananIdr)
                                  : "Hubungi Sales"}
                              </span>
                              {item.hargaBulananIdr !== null ? (
                                <span className={styles["teks-sekunder"]}>
                                  {item.hargaTermasukPpn
                                    ? "Termasuk PPN 11%"
                                    : "Belum termasuk PPN 11%"}
                                </span>
                              ) : null}
                            </div>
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
                                  aria-label={`Ubah paket ${item.nama}`}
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
                                  aria-label={`Hapus paket ${item.nama}`}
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
          judul="Hapus Paket Internet"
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
