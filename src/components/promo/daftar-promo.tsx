"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { KartuPromo } from "@/components/kartu-promo/kartu-promo";
import type { PromoPublik } from "@/lib/katalog/tipe-katalog";
import { ambilStatusPromo, urutkanPromoCalonDulu } from "@/lib/validasi/promo";
import styles from "./daftar-promo.module.css";

export interface PropsDaftarPromo {
  daftarPromo: PromoPublik[];
  nomorWaSales: string | null;
  tanggalHariIni: string;
  tingkatJudul?: 2 | 3;
}

export function DaftarPromo({
  daftarPromo,
  nomorWaSales,
  tanggalHariIni,
  tingkatJudul = 3,
}: PropsDaftarPromo) {
  const [arsipTerbuka, setArsipTerbuka] = useState(false);
  const promoBerjalan = urutkanPromoCalonDulu(daftarPromo).filter(
    (promo) =>
      ambilStatusPromo(promo.periodeMulai, promo.periodeSelesai, tanggalHariIni) !== "berakhir"
  );
  const promoBerakhir = daftarPromo.filter(
    (promo) =>
      ambilStatusPromo(promo.periodeMulai, promo.periodeSelesai, tanggalHariIni) === "berakhir"
  );

  return (
    <div className={styles["wadah-daftar-promo"]}>
      {promoBerjalan.length > 0 ? (
        <div className={styles["grid-promo"]}>
          {promoBerjalan.map((promo) => (
            <KartuPromo
              key={promo.id}
              promo={promo}
              tingkatJudul={tingkatJudul}
              nomorWaSales={nomorWaSales}
              statusPromo={ambilStatusPromo(
                promo.periodeMulai,
                promo.periodeSelesai,
                tanggalHariIni
              )}
            />
          ))}
        </div>
      ) : null}

      {promoBerakhir.length > 0 ? (
        <details
          className={styles["promo-berakhir"]}
          onToggle={(event) => setArsipTerbuka(event.currentTarget.open)}
        >
          <summary className={styles["ringkasan-promo-berakhir"]}>
            <span>Promo berakhir ({promoBerakhir.length})</span>
            <ChevronDown size={18} aria-hidden="true" className={styles["ikon-chevron"]} />
          </summary>
          {arsipTerbuka ? (
            <div className={styles["grid-promo"]}>
              {promoBerakhir.map((promo) => (
                <KartuPromo
                  key={promo.id}
                  promo={promo}
                  tingkatJudul={tingkatJudul}
                  nomorWaSales={nomorWaSales}
                  berakhir
                  statusPromo="berakhir"
                />
              ))}
            </div>
          ) : null}
        </details>
      ) : null}
    </div>
  );
}
