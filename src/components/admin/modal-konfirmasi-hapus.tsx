"use client";

import * as AlertDialog from "@radix-ui/react-alert-dialog";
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
  return (
    <AlertDialog.Root
      open={terbuka}
      onOpenChange={(buka) => {
        if (!buka && !sedangMenghapus) onBatal();
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={styles["backdrop"]} />
        <AlertDialog.Content
          className={styles["dialog"]}
          onEscapeKeyDown={(event) => {
            if (sedangMenghapus) event.preventDefault();
          }}
        >
          <AlertDialog.Title className={styles["judul"]}>{judul}</AlertDialog.Title>
          <AlertDialog.Description className={styles["deskripsi"]}>
            {deskripsi ? (
              <>
                {deskripsi} <strong>{namaEntitas}</strong>
              </>
            ) : (
              <>
                Apakah Anda yakin ingin menghapus <strong>{namaEntitas}</strong>? Tindakan ini
                tidak dapat dibatalkan.
              </>
            )}
          </AlertDialog.Description>
          <div className={styles["aksi"]}>
            <AlertDialog.Cancel asChild>
              <button type="button" disabled={sedangMenghapus} className={styles["tombol-batal"]}>
                Batal
              </button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <button
                type="button"
                disabled={sedangMenghapus}
                onClick={(event) => {
                  event.preventDefault();
                  onKonfirmasi();
                }}
                className={styles["tombol-hapus"]}
              >
                {sedangMenghapus ? "Menghapus..." : "Hapus Data"}
              </button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
