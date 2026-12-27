"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, MessageCircle, Save, ShieldAlert } from "lucide-react";
import { pindahFokusKeTombolSubmit } from "@/components/admin/fokus-form-admin";
import { buatPembersihErrorForm, formatTanggalWib } from "@/components/admin/kontrol-tabel-admin";
import { ModalKonfirmasiHapus } from "@/components/admin/modal-konfirmasi-hapus";
import { ToastAdmin, useToastAdmin } from "@/components/admin/toast-admin";
import { PesanErrorField } from "@/components/formulir/elemen-formulir";
import elemenFormulirStyles from "@/components/formulir/elemen-formulir.module.css";
import { simpanKontakSalesAdmin, type BarisKontakSalesAdmin } from "@/lib/admin/aksi-kontak-sales";
import { KODE_ERROR, buatResponsError, type ResponsError } from "@/lib/validasi/kode-error";
import { petakanErrorZod, skemaKontakSales } from "@/lib/validasi/url-dan-formulir";
import {
  buatTautanWa,
  formatNomorWaLokal,
  normalisasiNomorWa,
} from "@/lib/whatsapp/buat-tautan-wa";
import styles from "./manajemen-tabel.module.css";
import { CtaWa } from "@/components/whatsapp/cta-wa";

export interface PropsFormKontakSales {
  kontakAwal: BarisKontakSalesAdmin;
  bisaUbah: boolean;
}

type KunciFieldKontak = "nama_kontak" | "nomor_wa" | "pesan_pembuka_umum";

export function FormKontakSales({ kontakAwal, bisaUbah }: PropsFormKontakSales) {
  const router = useRouter();
  const [kontakTersimpan, setKontakTersimpan] = useState<BarisKontakSalesAdmin>(kontakAwal);
  const [form, setForm] = useState({
    nama_kontak: kontakAwal.namaKontak,
    nomor_wa: kontakAwal.nomorWa,
    pesan_pembuka_umum: kontakAwal.pesanPembukaUmum,
  });
  const [errorField, setErrorField] = useState<Partial<Record<KunciFieldKontak, ResponsError>>>({});
  const [errorForm, setErrorForm] = useState<ResponsError | null>(null);
  const [sedangMenyimpan, setSedangMenyimpan] = useState(false);
  const [nomorBaruMenunggu, setNomorBaruMenunggu] = useState<string | null>(null);
  const { toast, tampilkanToast, tutupToast } = useToastAdmin();

  const bersihkanErrorField = buatPembersihErrorForm<KunciFieldKontak>(setErrorField, setErrorForm);

  const tautanLangsungWa = kontakTersimpan.nomorWa
    ? `https://wa.me/${kontakTersimpan.nomorWa}`
    : null;
  const tautanWaDenganPesan = buatTautanWa(
    kontakTersimpan.nomorWa,
    kontakTersimpan.pesanPembukaUmum
  );

  async function tanganiSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!bisaUbah || sedangMenyimpan) {
      return;
    }
    pindahFokusKeTombolSubmit(event);

    setErrorField({});
    setErrorForm(null);

    const validasiKlien = skemaKontakSales.safeParse(form);
    if (!validasiKlien.success) {
      setErrorField(petakanErrorZod<KunciFieldKontak>(validasiKlien.error.issues));
      setErrorForm(buatResponsError(KODE_ERROR.DATA_TIDAK_VALID));
      return;
    }

    const nomorLama = normalisasiNomorWa(kontakTersimpan.nomorWa) ?? kontakTersimpan.nomorWa;
    if (validasiKlien.data.nomor_wa !== nomorLama) {
      setNomorBaruMenunggu(validasiKlien.data.nomor_wa);
      return;
    }

    await simpan();
  }

  async function simpan(): Promise<boolean> {
    setSedangMenyimpan(true);

    try {
      const hasil = await simpanKontakSalesAdmin(form);
      if (!hasil.sukses) {
        setErrorForm(hasil.error);
        tampilkanToast(
          hasil.error.detail ? `${hasil.error.pesan}: ${hasil.error.detail}` : hasil.error.pesan,
          "error"
        );
        return false;
      }

      setKontakTersimpan(hasil.data);
      setForm({
        nama_kontak: hasil.data.namaKontak,
        nomor_wa: hasil.data.nomorWa,
        pesan_pembuka_umum: hasil.data.pesanPembukaUmum,
      });
      tampilkanToast("Kontak WhatsApp sales berhasil diperbarui.");
      router.refresh();
      return true;
    } catch {
      const errorServer = buatResponsError(KODE_ERROR.KESALAHAN_SERVER);
      setErrorForm(errorServer);
      tampilkanToast(errorServer.pesan, "error");
      return false;
    } finally {
      setSedangMenyimpan(false);
    }
  }

  return (
    <div className={styles["wadah-manajemen"]}>
      {!bisaUbah ? (
        <div role="note" className={styles["info-mode-baca"]}>
          <ShieldAlert size={18} aria-hidden="true" />
          <span>
            Mode hanya baca: hanya pengguna dengan peran Admin yang dapat mengubah pengaturan kontak
            WhatsApp sales.
          </span>
        </div>
      ) : null}

      <div className={styles["layout-form-preview"]}>
        <form noValidate onSubmit={tanganiSubmit} className={styles["kartu-form"]}>
          <div className={styles["kepala-form"]}>
            <h2 className={styles["judul-form"]}>Pengaturan Kontak Sales Utama</h2>
            <span className={`${styles["lencana-status"]} ${styles["status-kategori"]}`}>
              Kode: {kontakTersimpan.kode}
            </span>
          </div>

          <div className={styles["grid-form-2-kolom"]}>
            <div className={styles["grup-field"]}>
              <label htmlFor="kontak-nama" className={styles["label-field"]}>
                Nama Kontak Sales
              </label>
              <input
                id="kontak-nama"
                name="nama_kontak"
                type="text"
                value={form.nama_kontak}
                readOnly={!bisaUbah}
                disabled={!bisaUbah || sedangMenyimpan}
                onChange={(event) => {
                  setForm((sebelum) => ({
                    ...sebelum,
                    nama_kontak: event.target.value,
                  }));
                  bersihkanErrorField("nama_kontak");
                }}
                aria-invalid={Boolean(errorField.nama_kontak)}
                aria-describedby={errorField.nama_kontak ? "kontak-nama-error" : undefined}
                placeholder="Sales & Layanan MyRepublic"
                className={styles["input-teks"]}
              />
              <PesanErrorField id="kontak-nama-error" error={errorField.nama_kontak} />
            </div>

            <div className={styles["grup-field"]}>
              <label htmlFor="kontak-nomor-wa" className={styles["label-field"]}>
                Nomor WhatsApp Aktif
              </label>
              <input
                id="kontak-nomor-wa"
                name="nomor_wa"
                type="tel"
                inputMode="tel"
                value={form.nomor_wa}
                readOnly={!bisaUbah}
                disabled={!bisaUbah || sedangMenyimpan}
                onChange={(event) => {
                  setForm((sebelum) => ({
                    ...sebelum,
                    nomor_wa: event.target.value,
                  }));
                  bersihkanErrorField("nomor_wa");
                }}
                aria-invalid={Boolean(errorField.nomor_wa)}
                aria-describedby={
                  errorField.nomor_wa
                    ? "kontak-nomor-wa-petunjuk kontak-nomor-wa-error"
                    : "kontak-nomor-wa-petunjuk"
                }
                placeholder="Masukkan nomor WhatsApp"
                className={styles["input-teks"]}
              />
              <p id="kontak-nomor-wa-petunjuk" className={styles["petunjuk-field"]}>
                Format 08... atau +628... akan dinormalisasi otomatis menjadi 628... saat disimpan.
              </p>
              <PesanErrorField id="kontak-nomor-wa-error" error={errorField.nomor_wa} />
            </div>

            <div className={`${styles["grup-field"]} ${styles["kolom-penuh"]}`}>
              <label htmlFor="kontak-pesan-pembuka" className={styles["label-field"]}>
                Pesan Pembuka Umum
              </label>
              <textarea
                id="kontak-pesan-pembuka"
                name="pesan_pembuka_umum"
                value={form.pesan_pembuka_umum}
                readOnly={!bisaUbah}
                disabled={!bisaUbah || sedangMenyimpan}
                onChange={(event) => {
                  setForm((sebelum) => ({
                    ...sebelum,
                    pesan_pembuka_umum: event.target.value,
                  }));
                  bersihkanErrorField("pesan_pembuka_umum");
                }}
                aria-invalid={Boolean(errorField.pesan_pembuka_umum)}
                aria-describedby={
                  errorField.pesan_pembuka_umum ? "kontak-pesan-pembuka-error" : undefined
                }
                placeholder="Halo Sales MyRepublic, saya ingin bertanya mengenai layanan dan promo internet MyRepublic."
                className={styles["input-textarea"]}
              />
              <PesanErrorField
                id="kontak-pesan-pembuka-error"
                error={errorField.pesan_pembuka_umum}
              />
            </div>
          </div>

          {errorForm ? <PesanErrorField id="kontak-form-error" error={errorForm} /> : null}

          {bisaUbah ? (
            <div className={styles["aksi-form"]}>
              <button
                type="submit"
                aria-disabled={sedangMenyimpan || undefined}
                className={styles["tombol-simpan"]}
              >
                <Save size={16} aria-hidden="true" />
                <span>{sedangMenyimpan ? "Menyimpan..." : "Simpan Pengaturan"}</span>
              </button>
            </div>
          ) : null}
        </form>

        <aside className={styles["kolom-preview"]} aria-label="Pratinjau kontak WhatsApp">
          <div className={styles["kartu-wadah-preview"]}>
            <div className={styles["kepala-preview"]}>
              <h2 className={styles["judul-preview"]}>Pratinjau Tautan WA</h2>
              <span className={styles["badge-preview"]}>Aktif Publik</span>
            </div>

            <div className={styles["kartu-promo-preview"]}>
              <div className={styles["sel-utama"]}>
                <span className={styles["teks-sekunder"]}>Nama Kontak</span>
                <span className={styles["teks-primer"]}>{kontakTersimpan.namaKontak}</span>
              </div>

              <div className={styles["sel-utama"]}>
                <span className={styles["teks-sekunder"]}>Tautan Langsung WhatsApp</span>
                <span className={styles["teks-primer"]}>{tautanLangsungWa}</span>
              </div>

              <p className={styles["catatan-promo-preview"]}>{kontakTersimpan.pesanPembukaUmum}</p>

              <CtaWa
                href={tautanLangsungWa}
                target="_blank"
                rel="noopener noreferrer"
                className={elemenFormulirStyles["tombol-wa"]}
              >
                <MessageCircle size={18} aria-hidden="true" />
                <span>Buka Tautan wa.me/{kontakTersimpan.nomorWa}</span>
                <ExternalLink size={16} aria-hidden="true" />
              </CtaWa>

              <CtaWa
                href={tautanWaDenganPesan}
                target="_blank"
                rel="noopener noreferrer"
                className={elemenFormulirStyles["tombol-ulang"]}
              >
                <span>Uji Tautan dengan Pesan Pembuka</span>
                <ExternalLink size={16} aria-hidden="true" />
              </CtaWa>
            </div>

            <div className={styles["kartu-statistik-preview"]}>
              <div className={styles["kotak-angka-statistik"]}>
                <span className={styles["label-angka-statistik"]}>Diubah Oleh</span>
                <span className={styles["teks-primer"]}>
                  {kontakTersimpan.diubahOleh ?? "Belum diubah"}
                </span>
              </div>

              <div className={styles["kotak-angka-statistik"]}>
                <span className={styles["label-angka-statistik"]}>Pembaruan Terakhir (WIB)</span>
                <span className={styles["teks-primer"]}>
                  {formatTanggalWib(kontakTersimpan.updatedAtIso, "Belum pernah diperbarui")}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <ModalKonfirmasiHapus
        terbuka={nomorBaruMenunggu !== null}
        judul="Konfirmasi Perubahan Nomor Sales"
        deskripsi={
          <span>
            Nomor WhatsApp sales berubah dari{" "}
            <strong>{formatNomorWaLokal(kontakTersimpan.nomorWa)}</strong> menjadi{" "}
            <strong>{nomorBaruMenunggu ? formatNomorWaLokal(nomorBaruMenunggu) : ""}</strong>.
            Seluruh tombol WhatsApp di situs publik akan memakai nomor baru setelah disimpan.
          </span>
        }
        sedangMenghapus={sedangMenyimpan}
        labelTombolKonfirmasi="Simpan Nomor Baru"
        labelTombolSedangKonfirmasi="Menyimpan..."
        konfirmasiUtama
        onBatal={() => setNomorBaruMenunggu(null)}
        onKonfirmasi={() => {
          void (async () => {
            if (await simpan()) {
              setNomorBaruMenunggu(null);
            }
          })();
        }}
      />

      <ToastAdmin toast={toast} onTutup={tutupToast} />
    </div>
  );
}
