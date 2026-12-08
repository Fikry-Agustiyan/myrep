"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Save, UserPlus } from "lucide-react";
import { buatPembersihErrorForm } from "@/components/admin/kontrol-tabel-admin";
import { PanelMfaTotp } from "@/components/admin/panel-mfa-totp";
import shellAdminStyles from "@/components/admin/shell-admin.module.css";
import { ToastAdmin, useToastAdmin } from "@/components/admin/toast-admin";
import { PesanErrorField } from "@/components/formulir/elemen-formulir";
import {
  kirimTautanResetSandiAdmin,
  tambahPenggunaAdmin,
  ubahPeranPenggunaAdmin,
  type BarisPenggunaAdmin,
} from "@/lib/admin/aksi-pengguna";
import type { PeranAdmin } from "@/lib/admin/rbac";
import {
  KODE_ERROR,
  buatResponsError,
  type ResponsError,
} from "@/lib/validasi/kode-error";
import {
  petakanErrorSkemaAdmin,
  skemaTambahPenggunaAdmin,
  type MasukanTambahPenggunaAdmin,
} from "@/lib/validasi/skema-admin";
import styles from "./manajemen-tabel.module.css";

export interface PropsManajemenPengguna {
  daftarPenggunaAwal: BarisPenggunaAdmin[];
  idPenggunaSaatIni?: string;
  mfaTerverifikasi: boolean;
}

type KunciFieldTambah = "email" | "kataSandi" | "peran";

const OPSI_PERAN: ReadonlyArray<{ value: PeranAdmin; label: string }> = [
  { value: "admin", label: "Admin" },
  { value: "editor", label: "Editor" },
  { value: "viewer", label: "Viewer" },
];

const LABEL_PERAN: Record<PeranAdmin, string> = {
  admin: "Admin",
  editor: "Editor",
  viewer: "Viewer",
};

const KELAS_PERAN: Record<PeranAdmin, string> = {
  admin: shellAdminStyles["peran-admin"],
  editor: shellAdminStyles["peran-editor"],
  viewer: shellAdminStyles["peran-viewer"],
};

function formatTanggalWib(iso: string): string {
  const tanggal = new Date(iso);
  if (Number.isNaN(tanggal.getTime())) {
    return "-";
  }
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(tanggal);
}

function gabungPesanError(error: ResponsError): string {
  return error.detail ? `${error.pesan}: ${error.detail}` : error.pesan;
}

export function ManajemenPengguna({
  daftarPenggunaAwal,
  idPenggunaSaatIni,
  mfaTerverifikasi,
}: PropsManajemenPengguna) {
  const router = useRouter();
  const [daftarPengguna, setDaftarPengguna] =
    useState<BarisPenggunaAdmin[]>(daftarPenggunaAwal);
  const [formTambah, setFormTambah] = useState<MasukanTambahPenggunaAdmin>({
    email: "",
    kataSandi: "",
    peran: "viewer",
  });
  const [errorFieldTambah, setErrorFieldTambah] = useState<
    Partial<Record<KunciFieldTambah, ResponsError>>
  >({});
  const [errorFormTambah, setErrorFormTambah] = useState<ResponsError | null>(
    null
  );
  const [sedangMenambah, setSedangMenambah] = useState(false);

  const [peranDipilih, setPeranDipilih] = useState<Record<string, PeranAdmin>>(
    {}
  );
  const [sedangUbahPeranId, setSedangUbahPeranId] = useState<string | null>(
    null
  );
  const [sedangResetId, setSedangResetId] = useState<string | null>(null);
  const [errorTabel, setErrorTabel] = useState<ResponsError | null>(null);
  const { toast, tampilkanToast, tutupToast } = useToastAdmin();

  const bersihkanErrorTambah = buatPembersihErrorForm<KunciFieldTambah>(
    setErrorFieldTambah,
    setErrorFormTambah
  );

  async function tanganiTambahPengguna(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorFieldTambah({});
    setErrorFormTambah(null);

    const validasiKlien = skemaTambahPenggunaAdmin.safeParse(formTambah);
    if (!validasiKlien.success) {
      setErrorFieldTambah(
        petakanErrorSkemaAdmin<KunciFieldTambah>(validasiKlien.error.issues)
      );
      setErrorFormTambah(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    setSedangMenambah(true);

    try {
      const hasil = await tambahPenggunaAdmin(validasiKlien.data);
      if (!hasil.sukses) {
        setErrorFormTambah(hasil.error);
        tampilkanToast(gabungPesanError(hasil.error), "error");
        return;
      }

      setDaftarPengguna((sebelum) => [...sebelum, hasil.data]);
      setFormTambah({
        email: "",
        kataSandi: "",
        peran: "viewer",
      });
      tampilkanToast(
        `Pengguna "${hasil.data.email}" berhasil ditambahkan sebagai ${LABEL_PERAN[hasil.data.peran]}.`
      );
      router.refresh();
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorFormTambah(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangMenambah(false);
    }
  }

  async function tanganiUbahPeran(item: BarisPenggunaAdmin) {
    const peranBaru = peranDipilih[item.id] ?? item.peran;
    setErrorTabel(null);
    setSedangUbahPeranId(item.id);

    try {
      const hasil = await ubahPeranPenggunaAdmin({
        id: item.id,
        peran: peranBaru,
      });

      if (!hasil.sukses) {
        setErrorTabel(hasil.error);
        setPeranDipilih((sebelum) => ({
          ...sebelum,
          [item.id]: item.peran,
        }));
        tampilkanToast(gabungPesanError(hasil.error), "error");
        return;
      }

      setDaftarPengguna((sebelum) =>
        sebelum.map((baris) =>
          baris.id === hasil.data.id ? hasil.data : baris
        )
      );
      setPeranDipilih((sebelum) => ({
        ...sebelum,
        [hasil.data.id]: hasil.data.peran,
      }));
      tampilkanToast(
        `Peran "${hasil.data.email}" diperbarui menjadi ${LABEL_PERAN[hasil.data.peran]}.`
      );
      router.refresh();
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorTabel(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangUbahPeranId(null);
    }
  }

  async function tanganiResetSandi(item: BarisPenggunaAdmin) {
    setErrorTabel(null);
    setSedangResetId(item.id);

    try {
      const hasil = await kirimTautanResetSandiAdmin({ id: item.id });
      if (!hasil.sukses) {
        setErrorTabel(hasil.error);
        tampilkanToast(gabungPesanError(hasil.error), "error");
        return;
      }

      tampilkanToast(
        `Tautan reset kata sandi telah dikirim ke "${hasil.data.email}".`
      );
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorTabel(errorServer);
      tampilkanToast(errorServer.pesan, "error");
    } finally {
      setSedangResetId(null);
    }
  }

  return (
    <div className={styles["wadah-manajemen"]}>
      {!mfaTerverifikasi ? <PanelMfaTotp /> : null}

      <form
        noValidate
        onSubmit={tanganiTambahPengguna}
        className={styles["kartu-form"]}
      >
        <div className={styles["kepala-form"]}>
          <h2 className={styles["judul-form"]}>Tambah Pengguna Admin Baru</h2>
          <p className={styles["ringkasan-baris"]}>
            Total {daftarPengguna.length} pengguna terdaftar
          </p>
        </div>

        <div className={styles["grid-form-2-kolom"]}>
          <div className={styles["grup-field"]}>
            <label htmlFor="pengguna-email" className={styles["label-field"]}>
              Email Pengguna
            </label>
            <input
              id="pengguna-email"
              name="email"
              type="email"
              autoComplete="off"
              value={formTambah.email}
              disabled={sedangMenambah}
              onChange={(event) => {
                setFormTambah((sebelum) => ({
                  ...sebelum,
                  email: event.target.value,
                }));
                bersihkanErrorTambah("email");
              }}
              aria-invalid={Boolean(errorFieldTambah.email)}
              aria-describedby={
                errorFieldTambah.email ? "pengguna-email-error" : undefined
              }
              placeholder="editor@myrepublic.co.id"
              className={styles["input-teks"]}
            />
            <PesanErrorField
              id="pengguna-email-error"
              error={errorFieldTambah.email}
            />
          </div>

          <div className={styles["grup-field"]}>
            <label htmlFor="pengguna-sandi" className={styles["label-field"]}>
              Kata Sandi Awal
            </label>
            <input
              id="pengguna-sandi"
              name="kataSandi"
              type="password"
              autoComplete="new-password"
              value={formTambah.kataSandi}
              disabled={sedangMenambah}
              onChange={(event) => {
                setFormTambah((sebelum) => ({
                  ...sebelum,
                  kataSandi: event.target.value,
                }));
                bersihkanErrorTambah("kataSandi");
              }}
              aria-invalid={Boolean(errorFieldTambah.kataSandi)}
              aria-describedby="pengguna-sandi-petunjuk pengguna-sandi-error"
              placeholder="Minimal 8 karakter"
              className={styles["input-teks"]}
            />
            <p id="pengguna-sandi-petunjuk" className={styles["petunjuk-field"]}>
              Minimal 8 karakter; pengguna dapat memperbaruinya melalui tautan
              reset kata sandi.
            </p>
            <PesanErrorField
              id="pengguna-sandi-error"
              error={errorFieldTambah.kataSandi}
            />
          </div>

          <div className={styles["grup-field"]}>
            <label htmlFor="pengguna-peran" className={styles["label-field"]}>
              Peran Awal
            </label>
            <select
              id="pengguna-peran"
              name="peran"
              value={formTambah.peran}
              disabled={sedangMenambah}
              onChange={(event) => {
                setFormTambah((sebelum) => ({
                  ...sebelum,
                  peran: event.target.value as PeranAdmin,
                }));
                bersihkanErrorTambah("peran");
              }}
              aria-invalid={Boolean(errorFieldTambah.peran)}
              aria-describedby={
                errorFieldTambah.peran ? "pengguna-peran-error" : undefined
              }
              className={styles["input-select"]}
            >
              {OPSI_PERAN.map((opsi) => (
                <option key={opsi.value} value={opsi.value}>
                  {opsi.label}
                </option>
              ))}
            </select>
            <PesanErrorField
              id="pengguna-peran-error"
              error={errorFieldTambah.peran}
            />
          </div>
        </div>

        {errorFormTambah ? (
          <PesanErrorField id="pengguna-tambah-error" error={errorFormTambah} />
        ) : null}

        <div className={styles["aksi-form"]}>
          <button
            type="submit"
            disabled={sedangMenambah}
            className={styles["tombol-simpan"]}
          >
            <UserPlus size={16} aria-hidden="true" />
            <span>
              {sedangMenambah ? "Menambahkan..." : "Tambah Pengguna"}
            </span>
          </button>
        </div>
      </form>

      {errorTabel ? (
        <PesanErrorField id="pengguna-tabel-error" error={errorTabel} />
      ) : null}

      <div className={styles["kartu-tabel"]}>
        <div
          tabIndex={0}
          role="region"
          aria-label="Tabel daftar pengguna admin"
          className={styles["bungkus-tabel"]}
        >
          <table className={styles["tabel-admin"]}>
            <thead>
              <tr>
                <th scope="col">Email</th>
                <th scope="col">Peran Saat Ini</th>
                <th scope="col">Ubah Peran</th>
                <th scope="col">Tanggal Dibuat</th>
                <th scope="col">Reset Sandi</th>
              </tr>
            </thead>
            <tbody>
              {daftarPengguna.length === 0 ? (
                <tr>
                  <td colSpan={5} className={styles["keadaan-kosong-tabel"]}>
                    Belum ada pengguna admin yang terdaftar.
                  </td>
                </tr>
              ) : (
                daftarPengguna.map((item) => {
                  const nilaiPeranBaris = peranDipilih[item.id] ?? item.peran;
                  const sedangProsesBaris =
                    sedangUbahPeranId === item.id || sedangResetId === item.id;

                  return (
                    <tr key={item.id}>
                      <td>
                        <div className={styles["sel-utama"]}>
                          <span className={styles["teks-primer"]}>
                            {item.email}
                          </span>
                          {item.id === idPenggunaSaatIni ? (
                            <span className={styles["teks-sekunder"]}>
                              Akun sesi Anda saat ini
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`${shellAdminStyles["badge-peran"]} ${KELAS_PERAN[item.peran]}`}
                        >
                          {LABEL_PERAN[item.peran]}
                        </span>
                      </td>
                      <td>
                        <div className={styles["daftar-aksi-baris"]}>
                          <select
                            aria-label={`Ubah peran untuk ${item.email}`}
                            value={nilaiPeranBaris}
                            disabled={sedangProsesBaris}
                            onChange={(event) => {
                              const nilaiBaru = event.target.value as PeranAdmin;
                              setPeranDipilih((sebelum) => ({
                                ...sebelum,
                                [item.id]: nilaiBaru,
                              }));
                              if (errorTabel) {
                                setErrorTabel(null);
                              }
                            }}
                            className={styles["input-select"]}
                          >
                            {OPSI_PERAN.map((opsi) => (
                              <option key={opsi.value} value={opsi.value}>
                                {opsi.label}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            disabled={sedangProsesBaris}
                            onClick={() => tanganiUbahPeran(item)}
                            aria-label={`Simpan peran untuk ${item.email}`}
                            className={styles["tombol-aksi-terbit"]}
                          >
                            <Save size={15} aria-hidden="true" />
                            <span>
                              {sedangUbahPeranId === item.id
                                ? "Menyimpan..."
                                : "Simpan Peran"}
                            </span>
                          </button>
                        </div>
                      </td>
                      <td className={styles["sel-angka"]}>
                        <span className={styles["teks-sekunder"]}>
                          {formatTanggalWib(item.createdAtIso)}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          disabled={sedangProsesBaris}
                          onClick={() => tanganiResetSandi(item)}
                          aria-label={`Kirim tautan reset sandi untuk ${item.email}`}
                          className={styles["tombol-aksi"]}
                        >
                          <KeyRound size={15} aria-hidden="true" />
                          <span>
                            {sedangResetId === item.id
                              ? "Mengirim..."
                              : "Kirim Reset Sandi"}
                          </span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ToastAdmin toast={toast} onTutup={tutupToast} />
    </div>
  );
}
