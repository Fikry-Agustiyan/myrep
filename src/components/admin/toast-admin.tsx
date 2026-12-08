"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import styles from "./toast-admin.module.css";

export interface DataToastAdmin {
  id: string;
  pesan: string;
  varian?: "sukses" | "error";
}

export interface PropsToastAdmin {
  toast: DataToastAdmin | null;
  onTutup: () => void;
  durasiMs?: number;
}

export function useToastAdmin() {
  const [toast, setToast] = useState<DataToastAdmin | null>(null);
  const urutanRef = useRef(0);

  const tampilkanToast = useCallback(
    (pesan: string, varian: "sukses" | "error" = "sukses") => {
      urutanRef.current += 1;
      setToast({ id: String(urutanRef.current), pesan, varian });
    },
    []
  );

  const tutupToast = useCallback(() => {
    setToast(null);
  }, []);

  return { toast, tampilkanToast, tutupToast };
}

export function ToastAdmin({
  toast,
  onTutup,
  durasiMs = 4000,
}: PropsToastAdmin) {
  useEffect(() => {
    if (!toast) {
      return;
    }

    const timer = window.setTimeout(() => {
      onTutup();
    }, durasiMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [toast, durasiMs, onTutup]);

  if (!toast) {
    return null;
  }

  const isError = toast.varian === "error";

  return (
    <div className={styles["wadah-toast"]}>
      <div role="status" aria-live="polite" className={styles["kartu-toast"]}>
        {isError ? (
          <AlertCircle size={20} aria-hidden="true" className={styles["ikon-error"]} />
        ) : (
          <CheckCircle2 size={20} aria-hidden="true" className={styles["ikon-sukses"]} />
        )}

        <p className={styles["pesan-toast"]}>{toast.pesan}</p>

        <button
          type="button"
          onClick={onTutup}
          aria-label="Tutup notifikasi"
          className={styles["tombol-tutup"]}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
