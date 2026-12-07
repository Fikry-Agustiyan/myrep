"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import type { ChannelTvPublik } from "@/lib/katalog/cakupan-lokasi";
import styles from "./direktori-channel-tv.module.css";

export interface PropsDirektoriChannelTv {
  daftarChannel: ChannelTvPublik[];
}

interface KelompokNomor {
  id: string;
  label: string;
  min: number;
  max: number;
}

const KELOMPOK_NOMOR: ReadonlyArray<KelompokNomor> = [
  { id: "semua", label: "Semua", min: 0, max: Number.POSITIVE_INFINITY },
  { id: "1-99", label: "1-99", min: 1, max: 99 },
  { id: "100-199", label: "100-199", min: 100, max: 199 },
  { id: "200-299", label: "200-299", min: 200, max: 299 },
  { id: "300-399", label: "300-399", min: 300, max: 399 },
  { id: "400-499", label: "400-499", min: 400, max: 499 },
  { id: "500-599", label: "500-599", min: 500, max: 599 },
  { id: "600-699", label: "600-699", min: 600, max: 699 },
  { id: "700-799", label: "700-799", min: 700, max: 799 },
  { id: "800-899", label: "800-899", min: 800, max: 899 },
  { id: "900-999", label: "900-999", min: 900, max: 999 },
];

export function DirektoriChannelTv({ daftarChannel }: PropsDirektoriChannelTv) {
  const [kataKunci, setKataKunci] = useState("");
  const [kelompokId, setKelompokId] = useState("semua");

  const kelompokTerpilih = useMemo(
    () => KELOMPOK_NOMOR.find((item) => item.id === kelompokId) ?? KELOMPOK_NOMOR[0],
    [kelompokId]
  );

  const daftarTersaring = useMemo(() => {
    const kueri = kataKunci.trim().toLowerCase();
    return daftarChannel.filter((item) => {
      const cocokKelompok =
        item.nomor >= kelompokTerpilih.min && item.nomor <= kelompokTerpilih.max;
      if (!cocokKelompok) {
        return false;
      }
      if (!kueri) {
        return true;
      }
      return (
        item.nama.toLowerCase().includes(kueri) ||
        String(item.nomor).includes(kueri)
      );
    });
  }, [daftarChannel, kataKunci, kelompokTerpilih]);

  function resetFilter() {
    setKataKunci("");
    setKelompokId("semua");
  }

  return (
    <div className={styles["wadah-direktori"]}>
      <div className={styles["panel-kontrol"]}>
        <div className={styles["baris-pencarian"]}>
          <label htmlFor="cari-channel-tv" className={styles["label-pencarian"]}>
            Cari Nama atau Nomor Channel TV
          </label>
          <div className={styles["kotak-input"]}>
            <Search size={18} aria-hidden="true" className={styles["ikon-cari"]} />
            <input
              id="cari-channel-tv"
              type="search"
              value={kataKunci}
              onChange={(event) => setKataKunci(event.target.value)}
              placeholder="Contoh: Indosiar, 560, HBO..."
              className={styles["input-cari"]}
            />
            {kataKunci ? (
              <button
                type="button"
                aria-label="Hapus pencarian channel"
                onClick={() => setKataKunci("")}
                className={styles["tombol-hapus-cari"]}
              >
                <X size={18} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        <div className={styles["blok-kelompok"]}>
          <span id="label-filter-nomor" className={styles["label-kelompok"]}>
            Filter Kelompok Nomor
          </span>
          <div
            role="group"
            aria-labelledby="label-filter-nomor"
            className={styles["daftar-chip-nomor"]}
          >
            {KELOMPOK_NOMOR.map((item) => {
              const aktif = kelompokId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => setKelompokId(item.id)}
                  className={`${styles["chip-nomor"]} ${
                    aktif ? styles["chip-nomor-aktif"] : ""
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className={styles["baris-status"]} aria-live="polite">
        <p className={styles["teks-jumlah"]}>
          Menampilkan {daftarTersaring.length} dari {daftarChannel.length} channel TV
        </p>
      </div>

      {daftarTersaring.length > 0 ? (
        <div className={styles["grid-channel"]}>
          {daftarTersaring.map((item) => (
            <article key={item.id} className={styles["kartu-channel"]}>
              <GambarKonten
                gambarUrl={item.gambarUrl}
                alt={`Channel ${item.nomor} ${item.nama}`}
                judul={item.nama}
                kategori="channel"
                labelKategori="Channel TV"
                nomorChannel={item.nomor}
                rasio="kartu"
              />
              <div className={styles["info-channel"]}>
                <span className={styles["nomor-channel"]}>Ch. {item.nomor}</span>
                <h3 className={styles["nama-channel"]}>{item.nama}</h3>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className={styles["keadaan-kosong"]}>
          <h3 className={styles["judul-kosong"]}>Channel TV tidak ditemukan</h3>
          <p className={styles["deskripsi-kosong"]}>
            Tidak ada channel yang sesuai dengan kata kunci atau kelompok nomor terpilih.
          </p>
          <button
            type="button"
            onClick={resetFilter}
            className={styles["tombol-reset"]}
          >
            Reset Filter
          </button>
        </div>
      )}
    </div>
  );
}
