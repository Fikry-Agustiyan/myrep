"use client";

import { useEffect, useRef } from "react";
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
  const refPemicu = useRef<HTMLElement | null>(null);
  const terbukaSebelumnyaRef = useRef(false);

  useEffect(() => {
    const terbukaSebelumnya = terbukaSebelumnyaRef.current;
    terbukaSebelumnyaRef.current = terbuka;

    if (terbuka && !terbukaSebelumnya) {
      const aktif = document.activeElement;
      if (aktif instanceof HTMLElement && aktif !== document.body) {
        refPemicu.current = aktif;
      }
      return;
    }

    if (!terbuka && terbukaSebelumnya) {
      const pemicu = refPemicu.current;
      refPemicu.current = null;
      const kandidatCadangan = Array.from(
        document.querySelectorAll<HTMLElement>("[data-fokus-setelah-hapus]")
      );
      const cadanganTerlihat =
        kandidatCadangan.find(
          (elemen) => !elemen.closest("[hidden]") && elemen.getClientRects().length > 0
        ) ?? kandidatCadangan[0];
      const tujuan =
        pemicu?.isConnected === true
          ? pemicu
          : (cadanganTerlihat ??
            document.getElementById("konten-admin") ??
            document.querySelector<HTMLElement>("main h1, main h2, h1, h2"));
      if (tujuan) {
        if (
          !tujuan.hasAttribute("tabindex") &&
          !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(tujuan.tagName)
        ) {
          tujuan.setAttribute("tabindex", "-1");
        }
        tujuan.focus({ preventScroll: false });
      }
    }
  }, [terbuka]);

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
          onCloseAutoFocus={(event) => {
            event.preventDefault();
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
                Apakah Anda yakin ingin menghapus <strong>{namaEntitas}</strong>? Tindakan ini tidak
                dapat dibatalkan.
              </>
            )}
          </AlertDialog.Description>
          <div className={styles["aksi"]}>
            <AlertDialog.Cancel asChild>
              <button
                type="button"
                aria-disabled={sedangMenghapus || undefined}
                onClick={(event) => {
                  if (sedangMenghapus) event.preventDefault();
                }}
                className={styles["tombol-batal"]}
              >
                Batal
              </button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <button
                type="button"
                aria-disabled={sedangMenghapus || undefined}
                onClick={(event) => {
                  event.preventDefault();
                  if (!sedangMenghapus) onKonfirmasi();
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
