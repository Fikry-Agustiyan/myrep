"use client";

import Link from "next/link";
import { PesanErrorField } from "@/components/formulir/elemen-formulir";
import type { ResponsError } from "@/lib/validasi/kode-error";
import styles from "./persetujuan-privasi-pdp.module.css";

export interface PropsPersetujuanPrivasiPdp {
  id: string;
  checked: boolean;
  onChange: (disetujui: boolean) => void;
  error?: ResponsError;
}

export function PersetujuanPrivasiPdp({
  id,
  checked,
  onChange,
  error,
}: PropsPersetujuanPrivasiPdp) {
  const idError = `${id}-error`;

  return (
    <div className={styles["blok-persetujuan"]}>
      <div
        className={`${styles["wadah-persetujuan"]} ${
          error ? styles["wadah-persetujuan-error"] : ""
        }`}
      >
        <label htmlFor={id} className={styles["label-checkbox"]}>
          <input
            id={id}
            type="checkbox"
            checked={checked}
            onChange={(event) => onChange(event.target.checked)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? idError : undefined}
            className={styles["input-checkbox"]}
          />
          <span className={styles["teks-persetujuan"]}>
            Saya menyetujui data yang saya isi diteruskan ke layanan{" "}
            <strong>WhatsApp (Meta)</strong> resmi MyRepublic Indonesia untuk penanganan permohonan
            ini sesuai ketentuan perlindungan data pribadi.
          </span>
        </label>

        <Link href="/kebijakan-privasi" className={styles["tautan-privasi"]}>
          Kebijakan Privasi
        </Link>
      </div>

      {error ? <PesanErrorField id={idError} error={error} /> : null}
    </div>
  );
}
