"use client";

import styles from "./toggle-ppn.module.css";

export interface PropsTogglePpn {
  modePpn: boolean;
  onChange: (termasukPpn: boolean) => void;
  ariaLabel?: string;
}

export function TogglePpn({
  modePpn,
  onChange,
  ariaLabel = "Pilih tampilan harga PPN",
}: PropsTogglePpn) {
  return (
    <div role="group" aria-label={ariaLabel} className={styles["wadah-toggle"]}>
      <button
        type="button"
        aria-pressed={!modePpn}
        onClick={() => onChange(false)}
        className={`${styles["opsi-toggle"]} ${
          !modePpn ? styles["opsi-aktif"] : ""
        }`}
      >
        Sebelum PPN
      </button>
      <button
        type="button"
        aria-pressed={modePpn}
        onClick={() => onChange(true)}
        className={`${styles["opsi-toggle"]} ${
          modePpn ? styles["opsi-aktif"] : ""
        }`}
      >
        Total Termasuk PPN
      </button>
    </div>
  );
}
