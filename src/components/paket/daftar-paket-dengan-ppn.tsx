"use client";

import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import type { PaketPublik } from "@/lib/katalog/tipe-katalog";
import styles from "./daftar-paket-dengan-ppn.module.css";

export interface PropsDaftarPaketDenganPpn {
  daftarPaket: PaketPublik[];
  nomorWaSales: string | null;
  tampilkanSublabelKategori?: boolean;
  petaNamaAddon?: Record<string, string>;
}

export function DaftarPaketDenganPpn({
  daftarPaket,
  nomorWaSales,
  tampilkanSublabelKategori = false,
  petaNamaAddon,
}: PropsDaftarPaketDenganPpn) {
  return (
    <div className={styles["wadah-daftar"]}>
      <p className={styles["keterangan-ppn"]}>
        Harga besar di tiap kartu adalah total termasuk PPN 11%, dengan rincian harga dasar + PPN di
        bawahnya.
      </p>

      <div className={styles["grid-paket"]}>
        {daftarPaket.map((item) => (
          <KartuPaket
            key={item.id}
            paket={item}
            nomorWaSales={nomorWaSales}
            tampilkanSublabelKategori={tampilkanSublabelKategori}
            petaNamaAddon={petaNamaAddon}
          />
        ))}
      </div>
    </div>
  );
}
