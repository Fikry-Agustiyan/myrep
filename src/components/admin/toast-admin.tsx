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

  const tampilkanToast = useCallback((pesan: string, varian: "sukses" | "error" = "sukses") => {
    urutanRef.current += 1;
    setToast({ id: String(urutanRef.current), pesan, varian });
  }, []);

  const tutupToast = useCallback(() => {
    setToast(null);
  }, []);

  return { toast, tampilkanToast, tutupToast };
}

export function ToastAdmin({ toast, onTutup, durasiMs }: PropsToastAdmin) {
  if (!toast) {
    return null;
  }
  return <IsiToastAdmin key={toast.id} toast={toast} onTutup={onTutup} durasiMs={durasiMs} />;
}

function IsiToastAdmin({
  toast,
  onTutup,
  durasiMs = 4000,
}: {
  toast: DataToastAdmin;
  onTutup: () => void;
  durasiMs?: number;
}) {
  const [diHover, setDiHover] = useState(false);
  const [diFokus, setDiFokus] = useState(false);
  const ditahan = diHover || diFokus;
  const isError = toast.varian === "error";

  useEffect(() => {
    if (isError || ditahan) {
      return;
    }

    const timer = window.setTimeout(() => {
      onTutup();
    }, durasiMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [toast, isError, ditahan, durasiMs, onTutup]);

  return (
    <div className={styles["wadah-toast"]}>
      <div
        role={isError ? "alert" : "status"}
        aria-live={isError ? "assertive" : "polite"}
        className={styles["kartu-toast"]}
        onMouseEnter={() => setDiHover(true)}
        onMouseLeave={() => setDiHover(false)}
        onFocus={() => setDiFokus(true)}
        onBlur={() => setDiFokus(false)}
      >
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
