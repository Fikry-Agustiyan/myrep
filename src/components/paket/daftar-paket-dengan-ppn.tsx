"use client";

import { useState } from "react";
import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import { TogglePpn } from "@/components/paket/toggle-ppn";
import type { PaketPublik } from "@/lib/katalog/cakupan-lokasi";
import styles from "./daftar-paket-dengan-ppn.module.css";

export interface PropsDaftarPaketDenganPpn {
  daftarPaket: PaketPublik[];
  nomorWaSales: string;
  tampilkanSublabelKategori?: boolean;
}

export function DaftarPaketDenganPpn({
  daftarPaket,
  nomorWaSales,
  tampilkanSublabelKategori = false,
}: PropsDaftarPaketDenganPpn) {
  const [modePpn, setModePpn] = useState(false);

  return (
    <div className={styles["wadah-daftar"]}>
      <div className={styles["baris-kontrol"]}>
        <TogglePpn modePpn={modePpn} onChange={setModePpn} />
        <p className={styles["keterangan-ppn"]}>
          {modePpn
            ? "Menampilkan harga estimasi total termasuk PPN 11%."
            : "Menampilkan harga paket sebelum PPN 11%."}
        </p>
      </div>

      <div className={styles["grid-paket"]}>
        {daftarPaket.map((item) => (
          <KartuPaket
            key={item.id}
            paket={item}
            nomorWaSales={nomorWaSales}
            modePpn={modePpn}
            tampilkanSublabelKategori={tampilkanSublabelKategori}
          />
        ))}
      </div>
    </div>
  );
}
