"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Pencil, Plus, Save, ShieldAlert, Trash2 } from "lucide-react";
import {
  BARIS_PER_HALAMAN,
  KontrolTabelAdmin,
  buatPembersihErrorForm,
  buatSlugAman,
  parseAngkaWajib,
  potongDataHalaman,
  type OpsiFilterTabel,
} from "@/components/admin/kontrol-tabel-admin";
import { ModalKonfirmasiHapus } from "@/components/admin/modal-konfirmasi-hapus";
import { pindahFokusKeTombolSubmit, useFokusJudulForm } from "@/components/admin/fokus-form-admin";
import { ToastAdmin, useToastAdmin } from "@/components/admin/toast-admin";
import { PesanErrorField } from "@/components/formulir/elemen-formulir";
import {
  hapusFaqAdmin,
  simpanFaqAdmin,
  ubahTerbitFaqAdmin,
  type BarisFaqAdmin,
  type MasukanFaqAdmin,
} from "@/lib/admin/aksi-konten-lain";
import type { PeranAdmin } from "@/lib/admin/rbac";
import { DAFTAR_TOPIK_BANTUAN } from "@/lib/katalog/tipe-katalog";
import { KODE_ERROR, buatResponsError, type ResponsError } from "@/lib/validasi/kode-error";
import { petakanErrorSkemaAdmin, skemaFaqAdmin } from "@/lib/validasi/skema-admin";
import styles from "./manajemen-tabel.module.css";

export interface PropsManajemenFaq {
  daftarFaqAwal: BarisFaqAdmin[];
  peran: PeranAdmin;
}

type FilterStatusFaq = "" | "terbit" | "draf";

interface StateFormFaq {
  id?: string;
  topik: string;
  urutan: string;
  pertanyaan: string;
  slug: string;
  jawaban: string;
  sumber: string;
  sudahTerbit: boolean;
}

type KunciFieldFaq = "topik" | "urutan" | "pertanyaan" | "slug" | "jawaban" | "sumber";

function buatFormKosongFaq(urutanBerikutnya: number): StateFormFaq {
  return {
    topik: DAFTAR_TOPIK_BANTUAN[0],
    urutan: String(urutanBerikutnya),
    pertanyaan: "",
    slug: "",
    jawaban: "",
    sumber: "Admin CMS",
    sudahTerbit: false,
  };
}

function buatFormDariBaris(item: BarisFaqAdmin): StateFormFaq {
  return {
    id: item.id,
    topik: item.topik,
    urutan: String(item.urutan),
    pertanyaan: item.pertanyaan,
    slug: item.slug,
    jawaban: item.jawaban,
    sumber: item.sumber,
    sudahTerbit: item.sudahTerbit,
  };
}

export function ManajemenFaq({ daftarFaqAwal, peran }: PropsManajemenFaq) {
  const router = useRouter();
  const bolehUbah = peran === "admin" || peran === "editor";

  const [daftarFaq, setDaftarFaq] = useState<BarisFaqAdmin[]>(daftarFaqAwal);
  const [kataKunci, setKataKunci] = useState("");
  const [filterTopik, setFilterTopik] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterStatusFaq>("");
  const [halaman, setHalaman] = useState(1);

  const [modeForm, setModeForm] = useState<"tambah" | "edit" | null>(null);
  const [form, setForm] = useState<StateFormFaq>(() => buatFormKosongFaq(1));
  const [slugManual, setSlugManual] = useState(false);
  const [errorField, setErrorField] = useState<Partial<Record<KunciFieldFaq, ResponsError>>>({});
  const [errorForm, setErrorForm] = useState<ResponsError | null>(null);
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const { refJudulForm, catatPemicuForm } = useFokusJudulForm(
    modeForm ? `${modeForm}:${form.id ?? "baru"}` : null
  );
  const [sedangToggleId, setSedangToggleId] = useState<string | null>(null);
  const [targetHapus, setTargetHapus] = useState<{
    id: string;
    pertanyaan: string;
  } | null>(null);
  const [sedangMenghapus, setSedangMenghapus] = useState(false);
  const sedangSibuk = sedangMenyimpan || sedangToggleId !== null || sedangMenghapus;
  const { toast, tampilkanToast, tutupToast } = useToastAdmin();

  const daftarTopikUnik = useMemo(() => {
    const himpunan = new Set<string>(DAFTAR_TOPIK_BANTUAN);
    for (const item of daftarFaq) {
      if (item.topik.trim()) {
        himpunan.add(item.topik.trim());
      }
    }
    return Array.from(himpunan);
  }, [daftarFaq]);

  const opsiFilterTopik: readonly OpsiFilterTabel[] = useMemo(
    () => [
      { value: "", label: "Semua Topik" },
      ...daftarTopikUnik.map((topik) => ({
        value: topik,
        label: topik,
      })),
    ],
    [daftarTopikUnik]
  );

  const faqTersaring = useMemo(() => {
    const kueri = kataKunci.trim().toLowerCase();
    return daftarFaq.filter((item) => {
      if (filterTopik && item.topik !== filterTopik) {
        return false;
      }
      if (filterStatus === "terbit" && !item.sudahTerbit) {
        return false;
      }
      if (filterStatus === "draf" && item.sudahTerbit) {
        return false;
      }
      if (!kueri) {
        return true;
      }
      return [item.pertanyaan, item.topik, item.slug, item.jawaban]
        .join(" ")
        .toLowerCase()
        .includes(kueri);
    });
  }, [daftarFaq, kataKunci, filterTopik, filterStatus]);

  const faqHalaman = useMemo(
    () => potongDataHalaman(faqTersaring, halaman, BARIS_PER_HALAMAN),
    [faqTersaring, halaman]
  );

  const bersihkanErrorField = buatPembersihErrorForm<KunciFieldFaq>(setErrorField, setErrorForm);

  function bukaFormTambah() {
    if (!bolehUbah || sedangSibuk) {
      return;
    }
    const urutanMaks = daftarFaq.reduce(
      (maks, item) => (item.urutan > maks ? item.urutan : maks),
      0
    );
    setForm(buatFormKosongFaq(urutanMaks + 1));
    setSlugManual(false);
    setErrorField({});
    setErrorForm(null);
    setModeForm("tambah");
  }

  function bukaFormEdit(item: BarisFaqAdmin) {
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

    const payload: MasukanFaqAdmin = {
      id: form.id,
      topik: form.topik,
      urutan: parseAngkaWajib(form.urutan),
      pertanyaan: form.pertanyaan,
      slug: form.slug,
      jawaban: form.jawaban,
      sumber: form.sumber,
      sudahTerbit: form.sudahTerbit,
    };

    const validasiKlien = skemaFaqAdmin.safeParse(payload);
    if (!validasiKlien.success) {
      setErrorField(petakanErrorSkemaAdmin<KunciFieldFaq>(validasiKlien.error.issues));
      setErrorForm(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    setSedangMenyimpan(true);

    try {
      const hasil = await simpanFaqAdmin(validasiKlien.data);
      if (!hasil.sukses) {
        setErrorForm(hasil.error);
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarFaq((sebelum) => {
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
      tampilkanToast("FAQ berhasil disimpan.");
      router.refresh();
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorForm(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangMenyimpan(false);
    }
  }

  async function tanganiToggleTerbit(item: BarisFaqAdmin) {
    if (!bolehUbah || sedangSibuk) {
      return;
    }

    setSedangToggleId(item.id);

    try {
      const hasil = await ubahTerbitFaqAdmin(item.id, !item.sudahTerbit);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      setDaftarFaq((sebelum) =>
        sebelum.map((baris) => (baris.id === hasil.data.id ? hasil.data : baris))
      );
      tampilkanToast(
        hasil.data.sudahTerbit ? "FAQ berhasil diterbitkan." : "FAQ diubah menjadi draf."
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
      const hasil = await hapusFaqAdmin(targetHapus.id);
      if (!hasil.sukses) {
        tampilkanToast(hasil.error.pesan, "error");
        return;
      }

      const sisa = daftarFaq.filter((baris) => baris.id !== hasil.data.id);
      setDaftarFaq(sisa);
      setTargetHapus(null);
      const totalHalamanBaru = Math.max(1, Math.ceil(sisa.length / BARIS_PER_HALAMAN));
      if (halaman > totalHalamanBaru) {
        setHalaman(totalHalamanBaru);
      }
      tampilkanToast("FAQ berhasil dihapus.");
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
            hapus FAQ dinonaktifkan.
          </span>
        </div>
      ) : null}

      {modeForm ? (
        <form noValidate onSubmit={tanganiSimpanForm} className={styles["kartu-form"]}>
          <div className={styles["kepala-form"]}>
            <h2 ref={refJudulForm} tabIndex={-1} className={styles["judul-form"]}>
              {modeForm === "edit" ? "Ubah Data FAQ" : "Tambah FAQ Baru"}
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
              <label htmlFor="faq-topik" className={styles["label-field"]}>
                Topik FAQ
              </label>
              <input
                id="faq-topik"
                type="text"
                list="daftar-topik-faq-saran"
                value={form.topik}
                disabled={sedangMenyimpan}
                onChange={(event) => {
                  setForm((sebelum) => ({
                    ...sebelum,
                    topik: event.target.value,
                  }));
                  bersihkanErrorField("topik");
                }}
                aria-invalid={Boolean(errorField.topik)}
                aria-describedby={errorField.topik ? "faq-topik-error" : undefined}
                placeholder="Contoh: Berlangganan"
                className={styles["input-teks"]}
              />
              <datalist id="daftar-topik-faq-saran">
                {daftarTopikUnik.map((topik) => (
                  <option key={topik} value={topik} />
                ))}
              </datalist>
              <PesanErrorField id="faq-topik-error" error={errorField.topik} />
            </div>

            <div className={styles["grup-field"]}>
              <label htmlFor="faq-urutan" className={styles["label-field"]}>
                Nomor Urut
              </label>
              <input
                id="faq-urutan"
                type="number"
                min={1}
                max={9999}
                step={1}
                value={form.urutan}
                disabled={sedangMenyimpan}
                onChange={(event) => {
                  setForm((sebelum) => ({
                    ...sebelum,
                    urutan: event.target.value,
                  }));
                  bersihkanErrorField("urutan");
                }}
                aria-invalid={Boolean(errorField.urutan)}
                aria-describedby={errorField.urutan ? "faq-urutan-error" : undefined}
                placeholder="Contoh: 1"
                className={styles["input-teks"]}
              />
              <PesanErrorField id="faq-urutan-error" error={errorField.urutan} />
            </div>

            <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
              <label htmlFor="faq-pertanyaan" className={styles["label-field"]}>
                Pertanyaan
              </label>
              <input
                id="faq-pertanyaan"
                type="text"
                value={form.pertanyaan}
                disabled={sedangMenyimpan}
                onChange={(event) => {
                  const pertanyaanBaru = event.target.value;
                  setForm((sebelum) => ({
                    ...sebelum,
                    pertanyaan: pertanyaanBaru,
                    slug: slugManual ? sebelum.slug : buatSlugAman(pertanyaanBaru),
                  }));
                  bersihkanErrorField("pertanyaan");
                }}
                aria-invalid={Boolean(errorField.pertanyaan)}
                aria-describedby={errorField.pertanyaan ? "faq-pertanyaan-error" : undefined}
                placeholder="Contoh: Bagaimana cara berlangganan MyRepublic?"
                className={styles["input-teks"]}
              />
              <PesanErrorField id="faq-pertanyaan-error" error={errorField.pertanyaan} />
            </div>

            <div className={styles["grup-field"]}>
              <label htmlFor="faq-slug" className={styles["label-field"]}>
                Slug FAQ
              </label>
              <input
                id="faq-slug"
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
                aria-describedby={errorField.slug ? "faq-slug-error" : undefined}
                placeholder="cara-berlangganan-myrepublic"
                className={styles["input-teks"]}
              />
              <PesanErrorField id="faq-slug-error" error={errorField.slug} />
            </div>

            <div className={styles["grup-field"]}>
              <label htmlFor="faq-sumber" className={styles["label-field"]}>
                Sumber Data
              </label>
              <input
                id="faq-sumber"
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
                aria-describedby={errorField.sumber ? "faq-sumber-error" : undefined}
                placeholder="Admin CMS"
                className={styles["input-teks"]}
              />
              <PesanErrorField id="faq-sumber-error" error={errorField.sumber} />
            </div>

            <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
              <label htmlFor="faq-jawaban" className={styles["label-field"]}>
                Jawaban FAQ
              </label>
              <textarea
                id="faq-jawaban"
                value={form.jawaban}
                disabled={sedangMenyimpan}
                onChange={(event) => {
                  setForm((sebelum) => ({
                    ...sebelum,
                    jawaban: event.target.value,
                  }));
                  bersihkanErrorField("jawaban");
                }}
                aria-invalid={Boolean(errorField.jawaban)}
                aria-describedby={errorField.jawaban ? "faq-jawaban-error" : undefined}
                placeholder="Tuliskan jawaban lengkap untuk pertanyaan pelanggan"
                className={styles["input-textarea"]}
              />
              <PesanErrorField id="faq-jawaban-error" error={errorField.jawaban} />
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
                  <span>Terbitkan FAQ di halaman bantuan publik</span>
                </label>
              </div>
            </div>
          </div>

          {errorForm ? <PesanErrorField id="faq-form-error" error={errorForm} /> : null}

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
              <span>{sedangMenyimpan ? "Menyimpan..." : "Simpan FAQ"}</span>
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className={styles["baris-kepala-aksi"]}>
            <p className={styles["ringkasan-baris"]}>
              Total {daftarFaq.length} FAQ terdaftar (
              {daftarFaq.filter((item) => item.sudahTerbit).length} terbit)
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
                <span>Tambah FAQ</span>
              </button>
            ) : null}
          </div>

          <div role="group" aria-label="Filter status terbit FAQ" className={styles["baris-tab"]}>
            {(
              [
                { value: "", label: "Semua Status" },
                { value: "terbit", label: "Terbit" },
                { value: "draf", label: "Draf" },
              ] as const
            ).map((opsi) => (
              <button
                key={opsi.value || "semua"}
                type="button"
                aria-pressed={filterStatus === opsi.value}
                onClick={() => {
                  setFilterStatus(opsi.value);
                  setHalaman(1);
                }}
                className={`${styles["tombol-tab"]} ${
                  filterStatus === opsi.value ? styles["tombol-tab-aktif"] : ""
                }`}
              >
                {opsi.label}
              </button>
            ))}
          </div>

          <KontrolTabelAdmin
            kataKunci={kataKunci}
            onUbahKataKunci={(nilai) => {
              setKataKunci(nilai);
              setHalaman(1);
            }}
            placeholderCari="Cari pertanyaan, topik, atau jawaban FAQ..."
            labelCari="Cari FAQ"
            filterAktif={filterTopik}
            onUbahFilter={(nilai) => {
              setFilterTopik(nilai);
              setHalaman(1);
            }}
            opsiFilter={opsiFilterTopik}
            labelFilter="Filter topik FAQ"
            totalTampil={faqTersaring.length}
            totalSemua={daftarFaq.length}
            halamanSaatIni={halaman}
            totalBaris={faqTersaring.length}
            barisPerHalaman={BARIS_PER_HALAMAN}
            onUbahHalaman={setHalaman}
          >
            <div className={styles["kartu-tabel"]}>
              <div
                tabIndex={0}
                role="region"
                aria-label="Tabel daftar FAQ"
                className={styles["bungkus-tabel"]}
              >
                <table className={styles["tabel-admin"]}>
                  <thead>
                    <tr>
                      <th scope="col">Urutan</th>
                      <th scope="col">Pertanyaan</th>
                      <th scope="col">Topik</th>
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
                    {faqHalaman.length === 0 ? (
                      <tr>
                        <td colSpan={bolehUbah ? 6 : 5} className={styles["keadaan-kosong-tabel"]}>
                          Tidak ada FAQ yang cocok dengan filter pencarian.
                        </td>
                      </tr>
                    ) : (
                      faqHalaman.map((item) => (
                        <tr key={item.id}>
                          <td className={styles["sel-angka"]}>
                            <span className={styles["teks-primer"]}>{item.urutan}</span>
                          </td>
                          <td>
                            <div className={styles["sel-utama"]}>
                              <span className={styles["teks-primer"]}>{item.pertanyaan}</span>
                              <span className={styles["teks-sekunder"]}>{item.slug}</span>
                            </div>
                          </td>
                          <td>
                            <span
                              className={`${styles["lencana-status"]} ${styles["status-kategori"]}`}
                            >
                              {item.topik}
                            </span>
                          </td>
                          <td>
                            <span className={styles["teks-sekunder"]}>{item.sumber}</span>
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
                                      ? `Jadikan draf ${item.pertanyaan}`
                                      : `Terbitkan ${item.pertanyaan}`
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
                                  aria-label={`Ubah FAQ ${item.pertanyaan}`}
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
                                        pertanyaan: item.pertanyaan,
                                      });
                                  }}
                                  aria-label={`Hapus FAQ ${item.pertanyaan}`}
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
          judul="Hapus FAQ"
          namaEntitas={targetHapus?.pertanyaan ?? ""}
          sedangMenghapus={sedangMenghapus}
          onBatal={() => setTargetHapus(null)}
          onKonfirmasi={tanganiKonfirmasiHapus}
        />
      ) : null}

      <ToastAdmin toast={toast} onTutup={tutupToast} />
    </div>
  );
}
