"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { GambarLogo } from "@/components/gambar-konten/gambar-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ChannelTvPublik } from "@/lib/katalog/tipe-katalog";
import { DAFTAR_KATEGORI_CHANNEL, kategoriChannelDariNomor } from "./kategori-channel";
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

const JUMLAH_PER_HALAMAN = 12;

export function DirektoriChannelTv({ daftarChannel }: PropsDirektoriChannelTv) {
  const [kataKunci, setKataKunci] = useState("");
  const [kategoriId, setKategoriId] = useState("semua");
  const [kelompokId, setKelompokId] = useState("semua");
  const [jumlahTampil, setJumlahTampil] = useState(JUMLAH_PER_HALAMAN);
  const refInputCari = useRef<HTMLInputElement>(null);
  const refStatusHasil = useRef<HTMLParagraphElement>(null);

  const kategoriTerpilih = useMemo(
    () =>
      DAFTAR_KATEGORI_CHANNEL.find((item) => item.id === kategoriId) ?? DAFTAR_KATEGORI_CHANNEL[0],
    [kategoriId]
  );

  const kelompokTerpilih = useMemo(
    () => KELOMPOK_NOMOR.find((item) => item.id === kelompokId) ?? KELOMPOK_NOMOR[0],
    [kelompokId]
  );

  const jumlahPerKategori = useMemo(() => {
    const jumlah = new Map<string, number>();
    for (const item of daftarChannel) {
      const id = kategoriChannelDariNomor(item.nomor).id;
      jumlah.set(id, (jumlah.get(id) ?? 0) + 1);
    }
    return jumlah;
  }, [daftarChannel]);

  const daftarTersaring = useMemo(() => {
    const kueri = kataKunci.trim().toLowerCase();
    return daftarChannel.filter((item) => {
      if (item.nomor < kategoriTerpilih.min || item.nomor > kategoriTerpilih.max) {
        return false;
      }
      if (item.nomor < kelompokTerpilih.min || item.nomor > kelompokTerpilih.max) {
        return false;
      }
      if (!kueri) {
        return true;
      }
      return item.nama.toLowerCase().includes(kueri) || String(item.nomor).includes(kueri);
    });
  }, [daftarChannel, kataKunci, kategoriTerpilih, kelompokTerpilih]);

  const daftarDitampilkan = daftarTersaring.slice(0, jumlahTampil);
  const sisaBelumTampil = daftarTersaring.length - daftarDitampilkan.length;

  function resetFilter() {
    refInputCari.current?.focus({ preventScroll: true });
    setKataKunci("");
    setKategoriId("semua");
    setKelompokId("semua");
    setJumlahTampil(JUMLAH_PER_HALAMAN);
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
              ref={refInputCari}
              id="cari-channel-tv"
              type="text"
              inputMode="search"
              value={kataKunci}
              onChange={(event) => {
                setKataKunci(event.target.value);
                setJumlahTampil(JUMLAH_PER_HALAMAN);
              }}
              placeholder="Contoh: Indosiar, 560, HBO..."
              className={styles["input-cari"]}
            />
            {kataKunci ? (
              <button
                type="button"
                aria-label="Hapus pencarian channel"
                onClick={() => {
                  refInputCari.current?.focus({ preventScroll: true });
                  setKataKunci("");
                  setJumlahTampil(JUMLAH_PER_HALAMAN);
                }}
                className={styles["tombol-hapus-cari"]}
              >
                <X size={18} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        <div className={styles["blok-kelompok"]}>
          <span id="label-filter-kategori" className={styles["label-kelompok"]}>
            Filter Kategori Channel
          </span>
          <div
            role="group"
            aria-labelledby="label-filter-kategori"
            className={styles["daftar-chip"]}
          >
            {DAFTAR_KATEGORI_CHANNEL.map((item) => {
              const aktif = kategoriId === item.id;
              const jumlah =
                item.id === "semua" ? daftarChannel.length : (jumlahPerKategori.get(item.id) ?? 0);
              return (
                <Button
                  key={item.id}
                  type="button"
                  size="sm"
                  variant={aktif ? "default" : "outline"}
                  aria-pressed={aktif}
                  onClick={() => {
                    setKategoriId(item.id);
                    setJumlahTampil(JUMLAH_PER_HALAMAN);
                  }}
                  className="min-h-11 rounded-full"
                >
                  <span>{item.label}</span>
                  <span className="tabular-nums opacity-80">{jumlah}</span>
                </Button>
              );
            })}
          </div>
        </div>

        <div className={styles["blok-kelompok"]}>
          <span id="label-filter-nomor" className={styles["label-kelompok"]}>
            Filter Kelompok Nomor
          </span>
          <div role="group" aria-labelledby="label-filter-nomor" className={styles["daftar-chip"]}>
            {KELOMPOK_NOMOR.map((item) => {
              const aktif = kelompokId === item.id;
              return (
                <Button
                  key={item.id}
                  type="button"
                  size="sm"
                  variant={aktif ? "secondary" : "outline"}
                  aria-pressed={aktif}
                  onClick={() => {
                    setKelompokId(item.id);
                    setJumlahTampil(JUMLAH_PER_HALAMAN);
                  }}
                  className={
                    aktif
                      ? "min-h-11 rounded-full border border-primary tabular-nums hover:bg-[var(--primary-tint-kuat)]"
                      : "min-h-11 rounded-full tabular-nums"
                  }
                >
                  {item.label}
                </Button>
              );
            })}
          </div>
        </div>
      </div>

      <div className={styles["baris-status"]} aria-live="polite" aria-atomic="true">
        <p ref={refStatusHasil} tabIndex={-1} className={styles["teks-jumlah"]}>
          Menampilkan {daftarDitampilkan.length} dari {daftarTersaring.length} channel TV
        </p>
      </div>

      {daftarTersaring.length > 0 ? (
        <>
          <div className={styles["grid-channel"]}>
            {daftarDitampilkan.map((item) => {
              const kategori = kategoriChannelDariNomor(item.nomor);
              return (
                <article key={item.id} className={styles["kartu-channel"]}>
                  <GambarLogo
                    gambarUrl={item.gambarUrl}
                    alt={`Channel ${item.nomor} ${item.nama}`}
                    judul={item.nama}
                    labelKategori={kategori.label}
                    nomorChannel={item.nomor}
                    rasio="kartu"
                  />
                  <div className={styles["info-channel"]}>
                    <Badge variant="secondary" className="tabular-nums">
                      Ch. {item.nomor}
                    </Badge>
                    <h3 className={styles["nama-channel"]}>{item.nama}</h3>
                  </div>
                  <p className={styles["kategori-channel"]}>{kategori.label}</p>
                </article>
              );
            })}
          </div>
          {sisaBelumTampil > 0 ? (
            <div className={styles["baris-lebih-banyak"]}>
              <Button
                type="button"
                size="lg"
                variant="outline"
                className="h-auto min-h-11 max-w-full whitespace-normal"
                onClick={() => {
                  if (sisaBelumTampil <= JUMLAH_PER_HALAMAN) {
                    refStatusHasil.current?.focus({ preventScroll: true });
                  }
                  setJumlahTampil((sebelum) => sebelum + JUMLAH_PER_HALAMAN);
                }}
              >
                <span>Tampilkan Lebih Banyak ({sisaBelumTampil} lagi)</span>
                <ChevronDown aria-hidden="true" />
              </Button>
            </div>
          ) : null}
        </>
      ) : (
        <div className={styles["keadaan-kosong"]}>
          <h3 className={styles["judul-kosong"]}>Channel TV tidak ditemukan</h3>
          <p className={styles["deskripsi-kosong"]}>
            Tidak ada channel yang sesuai dengan kata kunci, kategori, atau kelompok nomor terpilih.
          </p>
          <Button type="button" onClick={resetFilter}>
            Reset Filter
          </Button>
        </div>
      )}
    </div>
  );
}
