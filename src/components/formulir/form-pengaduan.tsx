"use client";

import { useState, type FormEvent } from "react";
import { MessageCircle, Phone } from "lucide-react";
import {
  KartuKonfirmasiWa,
  PesanErrorField,
} from "@/components/formulir/elemen-formulir";
import { PersetujuanPrivasiPdp } from "@/components/formulir/persetujuan-privasi-pdp";
import type { KontakSalesPublik } from "@/lib/katalog/cakupan-lokasi";
import {
  KODE_ERROR,
  buatResponsError,
  type ResponsError,
} from "@/lib/validasi/kode-error";
import { petakanErrorZod, skemaPengaduan } from "@/lib/validasi/url-dan-formulir";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import styles from "./form-pengaduan.module.css";

export interface PropsFormPengaduan {
  kontakSales: KontakSalesPublik;
}

const KATEGORI_KELUHAN = [
  "Gangguan Koneksi Internet",
  "Tagihan & Pembayaran",
  "Jadwal Instalasi",
  "Layanan TV / OTT",
  "Perubahan Paket",
  "Lainnya",
] as const;

interface ErrorFormulirPengaduan {
  nama?: ResponsError;
  telepon?: ResponsError;
  idPelanggan?: ResponsError;
  kategoriKeluhan?: ResponsError;
  detailKeluhan?: ResponsError;
  persetujuanPrivasi?: ResponsError;
}

export function FormPengaduan({ kontakSales }: PropsFormPengaduan) {
  const [nama, setNama] = useState("");
  const [telepon, setTelepon] = useState("");
  const [idPelanggan, setIdPelanggan] = useState("");
  const [kategoriKeluhan, setKategoriKeluhan] = useState("");
  const [detailKeluhan, setDetailKeluhan] = useState("");
  const [persetujuanPrivasi, setPersetujuanPrivasi] = useState(false);
  const [errors, setErrors] = useState<ErrorFormulirPengaduan>({});
  const [tautanWaTerkirim, setTautanWaTerkirim] = useState<string | null>(null);

  function bersihkanError(kunci: keyof ErrorFormulirPengaduan) {
    setErrors((sebelum) => {
      if (!sebelum[kunci]) {
        return sebelum;
      }
      const salinan = { ...sebelum };
      delete salinan[kunci];
      return salinan;
    });
  }

  function tanganiSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsed = skemaPengaduan.safeParse({
      nama,
      telepon,
      idPelanggan,
      kategoriKeluhan,
      detailKeluhan,
      persetujuanPrivasi,
    });

    if (!parsed.success) {
      const err = petakanErrorZod<keyof ErrorFormulirPengaduan>(parsed.error.issues);
      if (!persetujuanPrivasi && !err.persetujuanPrivasi) {
        err.persetujuanPrivasi = buatResponsError(
          KODE_ERROR.PERSETUJUAN_PRIVASI_WAJIB
        );
      }
      setErrors(err);
      return;
    }

    setErrors({});
    const baris = [
      "Halo Layanan Pelanggan MyRepublic Indonesia, saya ingin menyampaikan pengaduan:",
      `Nama: ${parsed.data.nama}`,
      `No. HP: ${parsed.data.telepon}`,
      `ID Pelanggan: ${parsed.data.idPelanggan || "Tidak dicantumkan"}`,
      `Kategori Keluhan: ${parsed.data.kategoriKeluhan}`,
      `Detail Keluhan: ${parsed.data.detailKeluhan}`,
    ];

    const tautan = buatTautanWa(kontakSales.nomorWa, baris.join("\n"));
    window.open(tautan, "_blank", "noopener,noreferrer");
    setTautanWaTerkirim(tautan);
  }

  return (
    <div className={styles["wadah-utama"]}>
      <section aria-label="Saluran layanan pelanggan 24 jam" className={styles["banner-call-center"]}>
        <div className={styles["info-call-center"]}>
          <span className={styles["badge-24-7"]}>Layanan 24/7</span>
          <h2 className={styles["judul-call-center"]}>Call Center 1500-818</h2>
          <p className={styles["teks-call-center"]}>
            Untuk gangguan mendesak, Anda dapat menghubungi Call Center resmi{" "}
            <strong>1500-818</strong> atau kirimkan detail pengaduan melalui
            formulir di bawah agar diteruskan ke WhatsApp resmi MyRepublic.
          </p>
        </div>
        <a href="tel:1500818" className={styles["tombol-call-center"]}>
          <Phone size={18} aria-hidden="true" />
          <span>Hubungi 1500-818</span>
        </a>
      </section>

      {tautanWaTerkirim ? (
        <KartuKonfirmasiWa
          judul="Pengaduan Siap Dikirim via WhatsApp"
          pesan="Pengaduan Anda telah diteruskan ke WhatsApp resmi MyRepublic. Tim layanan pelanggan akan segera menindaklanjuti atau hubungi Call Center 1500-818."
          tautanWa={tautanWaTerkirim}
          labelTombolWa="Buka WhatsApp Layanan Pelanggan"
          labelTombolUlang="Ubah Data Pengaduan"
          onUlang={() => setTautanWaTerkirim(null)}
        />
      ) : null}

      <form noValidate onSubmit={tanganiSubmit} className={styles["kartu-form"]}>
        <h2 className={styles["judul-form"]}>Formulir Pengaduan Pelanggan</h2>

        <div className={styles["grup-field"]}>
          <label htmlFor="pengaduan-nama" className={styles["label-field"]}>
            Nama Lengkap
          </label>
          <input
            id="pengaduan-nama"
            type="text"
            autoComplete="name"
            maxLength={100}
            value={nama}
            onChange={(event) => {
              setNama(event.target.value);
              bersihkanError("nama");
            }}
            aria-invalid={Boolean(errors.nama)}
            aria-describedby={errors.nama ? "error-pengaduan-nama" : undefined}
            placeholder="Masukkan nama lengkap Anda"
            className={styles["input-teks"]}
          />
          {errors.nama ? (
            <PesanErrorField id="error-pengaduan-nama" error={errors.nama} />
          ) : null}
        </div>

        <div className={styles["grup-field"]}>
          <label htmlFor="pengaduan-telepon" className={styles["label-field"]}>
            No. HP / WhatsApp Aktif
          </label>
          <input
            id="pengaduan-telepon"
            type="tel"
            autoComplete="tel"
            maxLength={25}
            value={telepon}
            onChange={(event) => {
              setTelepon(event.target.value);
              bersihkanError("telepon");
            }}
            aria-invalid={Boolean(errors.telepon)}
            aria-describedby={
              errors.telepon ? "error-pengaduan-telepon" : undefined
            }
            placeholder="Contoh: 081234567890 atau +6281234567890"
            className={styles["input-teks"]}
          />
          {errors.telepon ? (
            <PesanErrorField id="error-pengaduan-telepon" error={errors.telepon} />
          ) : null}
        </div>

        <div className={styles["grup-field"]}>
          <label htmlFor="pengaduan-id-pelanggan" className={styles["label-field"]}>
            ID Pelanggan (Opsional)
          </label>
          <input
            id="pengaduan-id-pelanggan"
            type="text"
            maxLength={50}
            value={idPelanggan}
            onChange={(event) => {
              setIdPelanggan(event.target.value);
              bersihkanError("idPelanggan");
            }}
            aria-invalid={Boolean(errors.idPelanggan)}
            aria-describedby={
              errors.idPelanggan ? "error-pengaduan-id-pelanggan" : undefined
            }
            placeholder="Masukkan ID pelanggan MyRepublic bila ada"
            className={styles["input-teks"]}
          />
          {errors.idPelanggan ? (
            <PesanErrorField
              id="error-pengaduan-id-pelanggan"
              error={errors.idPelanggan}
            />
          ) : null}
        </div>

        <div className={styles["grup-field"]}>
          <label htmlFor="pengaduan-kategori" className={styles["label-field"]}>
            Kategori Keluhan
          </label>
          <select
            id="pengaduan-kategori"
            value={kategoriKeluhan}
            onChange={(event) => {
              setKategoriKeluhan(event.target.value);
              bersihkanError("kategoriKeluhan");
            }}
            aria-invalid={Boolean(errors.kategoriKeluhan)}
            aria-describedby={
              errors.kategoriKeluhan ? "error-pengaduan-kategori" : undefined
            }
            className={styles["select-pilihan"]}
          >
            <option value="">-- Pilih Kategori Keluhan --</option>
            {KATEGORI_KELUHAN.map((kategori) => (
              <option key={kategori} value={kategori}>
                {kategori}
              </option>
            ))}
          </select>
          {errors.kategoriKeluhan ? (
            <PesanErrorField
              id="error-pengaduan-kategori"
              error={errors.kategoriKeluhan}
            />
          ) : null}
        </div>

        <div className={styles["grup-field"]}>
          <label htmlFor="pengaduan-detail" className={styles["label-field"]}>
            Detail Keluhan
          </label>
          <textarea
            id="pengaduan-detail"
            rows={4}
            maxLength={1000}
            value={detailKeluhan}
            onChange={(event) => {
              setDetailKeluhan(event.target.value);
              bersihkanError("detailKeluhan");
            }}
            aria-invalid={Boolean(errors.detailKeluhan)}
            aria-describedby={
              errors.detailKeluhan ? "error-pengaduan-detail" : undefined
            }
            placeholder="Jelaskan kendala yang Anda alami, waktu kejadian, atau lampu indikator modem/ONT"
            className={styles["textarea-teks"]}
          />
          {errors.detailKeluhan ? (
            <PesanErrorField id="error-pengaduan-detail" error={errors.detailKeluhan} />
          ) : null}
        </div>

        <PersetujuanPrivasiPdp
          id="pengaduan-persetujuan-privasi"
          checked={persetujuanPrivasi}
          onChange={(disetujui) => {
            setPersetujuanPrivasi(disetujui);
            if (disetujui) {
              bersihkanError("persetujuanPrivasi");
            }
          }}
          error={errors.persetujuanPrivasi}
        />

        <button type="submit" className={styles["tombol-utama"]}>
          <MessageCircle size={18} aria-hidden="true" />
          <span>Kirim Pengaduan via WhatsApp</span>
        </button>
      </form>
    </div>
  );
}
