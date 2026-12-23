"use client";

import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import type { PaketPublik } from "@/lib/katalog/tipe-katalog";
import styles from "./daftar-paket-dengan-ppn.module.css";

export interface PropsDaftarPaketDenganPpn {
  daftarPaket: PaketPublik[];
  nomorWaSales: string | null;
  tampilkanSublabelKategori?: boolean;
}

export function DaftarPaketDenganPpn({
  daftarPaket,
  nomorWaSales,
  tampilkanSublabelKategori = false,
}: PropsDaftarPaketDenganPpn) {
  return (
    <div className={styles["wadah-daftar"]}>
      <p className={styles["keterangan-ppn"]}>Harga paket belum termasuk PPN 11%.</p>

      <div className={styles["grid-paket"]}>
        {daftarPaket.map((item) => (
          <KartuPaket
            key={item.id}
            paket={item}
            nomorWaSales={nomorWaSales}
            tampilkanSublabelKategori={tampilkanSublabelKategori}
          />
        ))}
      </div>
    </div>
  );
}
