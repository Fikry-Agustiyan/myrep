"use client";

import { useEffect, useRef } from "react";
import { tanganiTabModalTerbuka } from "@/components/fokus-dialog";
import styles from "./modal-konfirmasi-hapus.module.css";

export interface PropsModalKonfirmasiHapus {
  terbuka: boolean;
  judul?: string;
  namaEntitas: string;
  deskripsi?: string;
  sedangMenghapus?: boolean;
  onBatal: () => void;
  onKonfirmasi: () => void;
}

export function ModalKonfirmasiHapus({
  terbuka,
  judul = "Konfirmasi Hapus Data",
  namaEntitas,
  deskripsi,
  sedangMenghapus = false,
  onBatal,
  onKonfirmasi,
}: PropsModalKonfirmasiHapus) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const tombolBatalRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!terbuka) {
      return;
    }

    const pemicu = document.activeElement as HTMLElement | null;
    tombolBatalRef.current?.focus();

    function tanganiTab(event: KeyboardEvent) {
      tanganiTabModalTerbuka(event, dialogRef.current);
    }

    document.addEventListener("keydown", tanganiTab);
    return () => {
      document.removeEventListener("keydown", tanganiTab);
      if (pemicu?.isConnected) {
        pemicu.focus();
      }
    };
  }, [terbuka]);

  useEffect(() => {
    if (!terbuka) {
      return;
    }

    function tanganiEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !sedangMenghapus) {
        onBatal();
      }
    }

    document.addEventListener("keydown", tanganiEscape);
    return () => {
      document.removeEventListener("keydown", tanganiEscape);
    };
  }, [terbuka, sedangMenghapus, onBatal]);

  if (!terbuka) {
    return null;
  }

  return (
    <div className={styles["wadah-modal"]}>
      <div
        role="presentation"
        className={styles["backdrop"]}
        onClick={() => {
          if (!sedangMenghapus) {
            onBatal();
          }
        }}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="judul-modal-konfirmasi-hapus"
        className={styles["dialog"]}
      >
        <h2 id="judul-modal-konfirmasi-hapus" className={styles["judul"]}>
          {judul}
        </h2>

        <p className={styles["deskripsi"]}>
          {deskripsi ? (
            <>
              {deskripsi} <strong>{namaEntitas}</strong>
            </>
          ) : (
            <>
              Apakah Anda yakin ingin menghapus <strong>{namaEntitas}</strong>? Tindakan ini tidak
              dapat dibatalkan.
            </>
          )}
        </p>

        <div className={styles["aksi"]}>
          <button
            ref={tombolBatalRef}
            type="button"
            disabled={sedangMenghapus}
            onClick={onBatal}
            className={styles["tombol-batal"]}
          >
            Batal
          </button>

          <button
            type="button"
            disabled={sedangMenghapus}
            onClick={onKonfirmasi}
            className={styles["tombol-hapus"]}
          >
            {sedangMenghapus ? "Menghapus..." : "Hapus Data"}
          </button>
        </div>
      </div>
    </div>
  );
}
