"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Link2, Trash2, Upload } from "lucide-react";
import { PesanErrorField } from "@/components/formulir/elemen-formulir";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import { buatSignedUploadMedia, verifikasiUploadMedia } from "@/lib/admin/aksi-media";
import { buatKlienSupabaseBrowser } from "@/lib/supabase/klien-browser";
import { KODE_ERROR, buatResponsError, type ResponsError } from "@/lib/validasi/kode-error";
import {
  UKURAN_FILE_MAKS_BYTE,
  petakanEkstensiKeMime,
  type FolderMediaResmi,
} from "@/lib/validasi/magic-bytes";
import { isUrlGambarLangsungValid, isUrlStorageMediaProyek } from "@/lib/validasi/url-dan-formulir";
import styles from "./input-gambar-media.module.css";

export interface PropsInputGambarMedia {
  id: string;
  folder: FolderMediaResmi;
  nilai: string | null;
  onUbahNilai: (urlBaru: string | null) => void;
  judulPreview: string;
  kategoriPreview: "ott" | "channel" | "promo" | "testimoni" | "banner";
  labelKategoriPreview: string;
  disabled?: boolean;
  sedangUnggah?: boolean;
  onStatusUnggahBerubah?: (sedangUnggah: boolean) => void;
  errorEksternal?: ResponsError | null;
}

type ModeInputGambar = "upload" | "link";

function ambilEkstensiNamaFile(namaFile: string): string {
  const bagian = namaFile.split(".");
  if (bagian.length < 2) {
    return "";
  }
  return bagian[bagian.length - 1]?.toLowerCase() ?? "";
}

export function InputGambarMedia({
  id,
  folder,
  nilai,
  onUbahNilai,
  judulPreview,
  kategoriPreview,
  labelKategoriPreview,
  disabled = false,
  sedangUnggah: sedangUnggahDariParent,
  onStatusUnggahBerubah,
  errorEksternal = null,
}: PropsInputGambarMedia) {
  const [mode, setMode] = useState<ModeInputGambar>(() => {
    const nilaiAwal = nilai?.trim() ?? "";
    return nilaiAwal.length > 0 && !isUrlStorageMediaProyek(nilaiAwal) ? "link" : "upload";
  });
  const [sedangUnggahInternal, setSedangUnggahInternal] = useState(false);
  const sedangUnggah = sedangUnggahDariParent ?? sedangUnggahInternal;
  function setSedangUnggah(nilai: boolean) {
    setSedangUnggahInternal(nilai);
    onStatusUnggahBerubah?.(nilai);
  }
  const refTombolModeUpload = useRef<HTMLButtonElement>(null);
  const refInputLink = useRef<HTMLInputElement>(null);
  const [errorUpload, setErrorUpload] = useState<ResponsError | null>(null);

  const nilaiBersih = nilai?.trim() ?? "";
  const nilaiUrlValid =
    nilaiBersih.length > 0 &&
    (isUrlGambarLangsungValid(nilaiBersih) || isUrlStorageMediaProyek(nilaiBersih));
  const linkValid = nilaiBersih.length === 0 || nilaiUrlValid;
  const errorLink =
    mode === "link" && !linkValid ? buatResponsError(KODE_ERROR.URL_GAMBAR_TIDAK_VALID) : null;

  const errorAktif = errorUpload ?? errorLink ?? errorEksternal;
  const urlPreviewAman = nilaiUrlValid ? nilaiBersih : null;

  async function tanganiPilihFile(event: ChangeEvent<HTMLInputElement>) {
    if (disabled || sedangUnggah) {
      event.target.value = "";
      return;
    }
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setErrorUpload(null);

    if (file.size > UKURAN_FILE_MAKS_BYTE) {
      setErrorUpload(buatResponsError(KODE_ERROR.UKURAN_FILE_TERLALU_BESAR));
      return;
    }

    const ekstensi = ambilEkstensiNamaFile(file.name);
    const mime = petakanEkstensiKeMime(ekstensi);
    if (!mime) {
      setErrorUpload(buatResponsError(KODE_ERROR.TIPE_FILE_TIDAK_DIDUKUNG));
      return;
    }

    refTombolModeUpload.current?.focus({ preventScroll: true });
    setSedangUnggah(true);

    try {
      const hasilSigned = await buatSignedUploadMedia({
        folder,
        ekstensi,
        ukuranByte: file.size,
      });

      if (!hasilSigned.sukses) {
        setErrorUpload(hasilSigned.error);
        return;
      }

      const supabase = buatKlienSupabaseBrowser();
      const { error: errorUnggah } = await supabase.storage
        .from("media")
        .uploadToSignedUrl(hasilSigned.data.pathFile, hasilSigned.data.token, file, {
          contentType: file.type || mime,
        });

      if (errorUnggah) {
        setErrorUpload(buatResponsError(KODE_ERROR.KESALAHAN_SERVER));
        return;
      }

      const hasilVerifikasi = await verifikasiUploadMedia(hasilSigned.data.pathFile);

      if (!hasilVerifikasi.sukses) {
        setErrorUpload(hasilVerifikasi.error);
        return;
      }

      onUbahNilai(hasilVerifikasi.data.urlPublik);
    } catch {
      setErrorUpload(buatResponsError(KODE_ERROR.KESALAHAN_SERVER));
    } finally {
      setSedangUnggah(false);
    }
  }

  return (
    <div className={styles["wadah-media"]}>
      <div role="group" aria-label="Pilih mode input gambar" className={styles["tab-mode"]}>
        <button
          ref={refTombolModeUpload}
          type="button"
          disabled={disabled}
          aria-disabled={sedangUnggah || undefined}
          aria-pressed={mode === "upload"}
          onClick={() => {
            if (sedangUnggah) return;
            if (mode === "link" && nilaiBersih.length > 0 && !nilaiUrlValid) {
              onUbahNilai(null);
            }
            setMode("upload");
            setErrorUpload(null);
          }}
          className={`${styles["tombol-mode"]} ${
            mode === "upload" ? styles["tombol-mode-aktif"] : ""
          }`}
        >
          <Upload size={16} aria-hidden="true" />
          <span>Upload File</span>
        </button>

        <button
          type="button"
          disabled={disabled}
          aria-disabled={sedangUnggah || undefined}
          aria-pressed={mode === "link"}
          onClick={() => {
            if (sedangUnggah) return;
            setMode("link");
            setErrorUpload(null);
          }}
          className={`${styles["tombol-mode"]} ${
            mode === "link" ? styles["tombol-mode-aktif"] : ""
          }`}
        >
          <Link2 size={16} aria-hidden="true" />
          <span>Link Gambar Langsung</span>
        </button>
      </div>

      {mode === "upload" ? (
        <div className={styles["panel-upload"]}>
          <div className={styles["baris-upload"]}>
            <input
              id={`${id}-file`}
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              disabled={disabled || sedangUnggah}
              onChange={tanganiPilihFile}
              className={styles["input-file-tersembunyi"]}
            />
            <label
              htmlFor={`${id}-file`}
              className={`${styles["label-upload"]} ${
                disabled || sedangUnggah ? styles["label-upload-nonaktif"] : ""
              }`}
            >
              <Upload size={16} aria-hidden="true" />
              <span>{sedangUnggah ? "Mengunggah gambar..." : "Pilih File Gambar"}</span>
            </label>

            {nilaiBersih.length > 0 && !disabled && !sedangUnggah ? (
              <button
                type="button"
                onClick={() => {
                  setErrorUpload(null);
                  onUbahNilai(null);
                  refTombolModeUpload.current?.focus({ preventScroll: true });
                }}
                className={styles["tombol-hapus-gambar"]}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>Hapus Gambar</span>
              </button>
            ) : null}
          </div>

          <p className={styles["keterangan-media"]}>
            Unggah langsung ke bucket resmi media (format JPG, PNG, atau WebP, maksimal 5 MB).
          </p>
        </div>
      ) : (
        <div className={styles["panel-upload"]}>
          <input
            ref={refInputLink}
            id={id}
            type="url"
            disabled={disabled}
            value={nilai ?? ""}
            onChange={(event) => {
              const isi = event.target.value;
              onUbahNilai(isi.trim().length === 0 ? null : isi);
            }}
            aria-label={`Tautan gambar langsung ${labelKategoriPreview}`}
            aria-invalid={Boolean(errorAktif)}
            aria-describedby={errorAktif ? `${id}-error` : undefined}
            placeholder="https://contoh.domain/aset/gambar.webp"
            className={styles["input-link"]}
          />

          {nilaiBersih.length > 0 && !disabled ? (
            <div>
              <button
                type="button"
                onClick={() => {
                  setErrorUpload(null);
                  onUbahNilai(null);
                  refInputLink.current?.focus({ preventScroll: true });
                }}
                className={styles["tombol-hapus-gambar"]}
              >
                <Trash2 size={15} aria-hidden="true" />
                <span>Hapus Gambar</span>
              </button>
            </div>
          ) : null}

          <p className={styles["keterangan-media"]}>
            Wajib memakai tautan HTTPS publik yang valid (bukan HTTP, localhost, atau IP privat).
          </p>
        </div>
      )}

      {errorAktif ? <PesanErrorField id={`${id}-error`} error={errorAktif} /> : null}

      <div
        className={`${styles["blok-preview"]} ${kategoriPreview === "banner" ? styles["blok-preview-banner"] : ""}`}
      >
        <span className={styles["judul-preview"]}>Pratinjau Gambar</span>
        <GambarKonten
          gambarUrl={urlPreviewAman}
          alt={judulPreview || "Pratinjau konten"}
          judul={judulPreview || "Pratinjau Konten"}
          kategori={kategoriPreview}
          labelKategori={labelKategoriPreview}
          rasio={kategoriPreview === "banner" ? "banner" : "kartu"}
        />
        {urlPreviewAman ? <p className={styles["url-tersimpan"]}>{urlPreviewAman}</p> : null}
      </div>
    </div>
  );
}
