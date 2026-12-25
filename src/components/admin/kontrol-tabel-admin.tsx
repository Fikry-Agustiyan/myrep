"use client";

import type { Dispatch, ReactNode, SetStateAction } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { ResponsError } from "@/lib/validasi/kode-error";
import {
  isUrlGambarLangsungValid,
  isUrlStorageMediaProyek,
  normalisasiSlug,
} from "@/lib/validasi/url-dan-formulir";
import styles from "./kontrol-tabel-admin.module.css";

export const BARIS_PER_HALAMAN = 20;

export interface OpsiFilterTabel {
  value: string;
  label: string;
}

export const OPSI_FILTER_STATUS: readonly OpsiFilterTabel[] = [
  { value: "", label: "Semua Status" },
  { value: "terbit", label: "Terbit" },
  { value: "draf", label: "Draf" },
];

export interface PropsToolbarTabelAdmin {
  kataKunci: string;
  onUbahKataKunci: (nilai: string) => void;
  placeholderCari?: string;
  labelCari?: string;
  filterAktif?: string;
  onUbahFilter?: (nilai: string) => void;
  opsiFilter?: readonly OpsiFilterTabel[];
  labelFilter?: string;
  totalTampil: number;
  totalSemua: number;
}

export interface PropsPaginasiTabelAdmin {
  halamanSaatIni: number;
  totalBaris: number;
  barisPerHalaman?: number;
  onUbahHalaman: (halaman: number) => void;
}

export interface PropsKontrolTabelAdmin extends PropsToolbarTabelAdmin, PropsPaginasiTabelAdmin {
  children?: ReactNode;
}

export function buatPembersihErrorForm<K extends string>(
  setErrorField: Dispatch<SetStateAction<Partial<Record<K, ResponsError>>>>,
  setErrorForm: Dispatch<SetStateAction<ResponsError | null>>
): (kunci: K) => void {
  return (kunci: K) => {
    setErrorField((sebelum) => {
      if (!sebelum[kunci]) {
        return sebelum;
      }
      const salinan = { ...sebelum };
      delete salinan[kunci];
      return salinan;
    });
    setErrorForm((sebelum) => (sebelum ? null : sebelum));
  };
}

export function buatSlugAman(teks: string): string {
  return normalisasiSlug(teks).slice(0, 160).replace(/-+$/, "");
}

export function parseAngkaWajib(nilai: string): number {
  const bersih = nilai.trim();
  if (!bersih) {
    return NaN;
  }
  const angka = Number(bersih);
  return Number.isFinite(angka) ? angka : NaN;
}

export function parseAngkaOpsional(nilai: string): number | null {
  const bersih = nilai.trim();
  if (!bersih) {
    return null;
  }
  const angka = Number(bersih);
  return Number.isFinite(angka) ? angka : NaN;
}

export function ambilUrlGambarAman(gambarUrl: string | null): string | null {
  const bersih = gambarUrl?.trim() ?? "";
  if (bersih.length > 0 && (isUrlGambarLangsungValid(bersih) || isUrlStorageMediaProyek(bersih))) {
    return bersih;
  }
  return null;
}

export function formatTanggalWib(iso: string, teksFallback: string = "-"): string {
  if (!iso) {
    return teksFallback;
  }
  const tanggal = new Date(iso);
  if (Number.isNaN(tanggal.getTime())) {
    return teksFallback;
  }
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(tanggal);
}

export function potongDataHalaman<T>(
  daftar: readonly T[],
  halaman: number,
  perHalaman: number = BARIS_PER_HALAMAN
): T[] {
  const totalHalaman = Math.max(1, Math.ceil(daftar.length / perHalaman));
  const halamanAman = Math.min(Math.max(1, halaman), totalHalaman);
  const awal = (halamanAman - 1) * perHalaman;
  return daftar.slice(awal, awal + perHalaman);
}

export function ambilDaftarHalaman(
  halamanSaatIni: number,
  totalHalaman: number
): Array<number | "titik"> {
  if (totalHalaman <= 7) {
    return Array.from({ length: totalHalaman }, (_, indeks) => indeks + 1);
  }

  const hasil: Array<number | "titik"> = [1];
  const awalTengah = Math.max(2, halamanSaatIni - 1);
  const akhirTengah = Math.min(totalHalaman - 1, halamanSaatIni + 1);

  if (awalTengah > 2) {
    hasil.push("titik");
  }

  for (let nomor = awalTengah; nomor <= akhirTengah; nomor += 1) {
    hasil.push(nomor);
  }

  if (akhirTengah < totalHalaman - 1) {
    hasil.push("titik");
  }

  hasil.push(totalHalaman);
  return hasil;
}

export function ToolbarTabelAdmin({
  kataKunci,
  onUbahKataKunci,
  placeholderCari = "Cari data...",
  labelCari = "Cari data",
  filterAktif = "",
  onUbahFilter,
  opsiFilter,
  labelFilter = "Filter data",
  totalTampil,
  totalSemua,
}: PropsToolbarTabelAdmin) {
  return (
    <div className={styles["toolbar"]}>
      <div className={styles["baris-input"]}>
        <div className={styles["grup-cari"]}>
          <Search size={18} aria-hidden="true" className={styles["ikon-cari"]} />
          <input
            type="search"
            aria-label={labelCari}
            placeholder={placeholderCari}
            value={kataKunci}
            onChange={(event) => onUbahKataKunci(event.target.value)}
            className={styles["input-cari"]}
          />
        </div>

        {opsiFilter && opsiFilter.length > 0 && onUbahFilter ? (
          <select
            aria-label={labelFilter}
            value={filterAktif}
            onChange={(event) => onUbahFilter(event.target.value)}
            className={styles["select-filter"]}
          >
            {opsiFilter.map((opsi) => (
              <option key={opsi.value} value={opsi.value}>
                {opsi.label}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      <p role="status" aria-live="polite" aria-atomic="true" className={styles["ringkasan-jumlah"]}>
        Menampilkan {totalTampil} dari {totalSemua} data
      </p>
    </div>
  );
}

export function PaginasiTabelAdmin({
  halamanSaatIni,
  totalBaris,
  barisPerHalaman = BARIS_PER_HALAMAN,
  onUbahHalaman,
}: PropsPaginasiTabelAdmin) {
  const totalHalaman = Math.max(1, Math.ceil(totalBaris / barisPerHalaman));
  if (totalHalaman <= 1) {
    return null;
  }

  const halamanAman = Math.min(Math.max(1, halamanSaatIni), totalHalaman);
  const daftarHalaman = ambilDaftarHalaman(halamanAman, totalHalaman);

  return (
    <nav aria-label="Paginasi tabel" className={styles["baris-paginasi"]}>
      <p className={styles["info-halaman"]}>
        Halaman {halamanAman} dari {totalHalaman}
      </p>

      <div className={styles["daftar-tombol-halaman"]}>
        <button
          type="button"
          aria-disabled={halamanAman <= 1 || undefined}
          onClick={() => {
            if (halamanAman > 1) onUbahHalaman(halamanAman - 1);
          }}
          aria-label="Halaman sebelumnya"
          className={styles["tombol-nav-halaman"]}
        >
          <ChevronLeft size={16} aria-hidden="true" />
          <span>Sebelumnya</span>
        </button>

        {daftarHalaman.map((item, indeks) =>
          item === "titik" ? (
            <span key={`titik-${indeks}`} className={styles["titik-halaman"]}>
              ...
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onUbahHalaman(item)}
              aria-current={item === halamanAman ? "page" : undefined}
              aria-label={`Halaman ${item}`}
              className={`${styles["tombol-halaman"]} ${
                item === halamanAman ? styles["tombol-halaman-aktif"] : ""
              }`}
            >
              {item}
            </button>
          )
        )}

        <button
          type="button"
          aria-disabled={halamanAman >= totalHalaman || undefined}
          onClick={() => {
            if (halamanAman < totalHalaman) onUbahHalaman(halamanAman + 1);
          }}
          aria-label="Halaman berikutnya"
          className={styles["tombol-nav-halaman"]}
        >
          <span>Berikutnya</span>
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

export function KontrolTabelAdmin({
  kataKunci,
  onUbahKataKunci,
  placeholderCari,
  labelCari,
  filterAktif,
  onUbahFilter,
  opsiFilter,
  labelFilter,
  totalTampil,
  totalSemua,
  halamanSaatIni,
  totalBaris,
  barisPerHalaman = BARIS_PER_HALAMAN,
  onUbahHalaman,
  children,
}: PropsKontrolTabelAdmin) {
  return (
    <div className={styles["wadah-kontrol"]}>
      <ToolbarTabelAdmin
        kataKunci={kataKunci}
        onUbahKataKunci={onUbahKataKunci}
        placeholderCari={placeholderCari}
        labelCari={labelCari}
        filterAktif={filterAktif}
        onUbahFilter={onUbahFilter}
        opsiFilter={opsiFilter}
        labelFilter={labelFilter}
        totalTampil={totalTampil}
        totalSemua={totalSemua}
      />

      {children}

      <PaginasiTabelAdmin
        halamanSaatIni={halamanSaatIni}
        totalBaris={totalBaris}
        barisPerHalaman={barisPerHalaman}
        onUbahHalaman={onUbahHalaman}
      />
    </div>
  );
}
