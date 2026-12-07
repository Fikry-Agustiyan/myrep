"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Plus } from "lucide-react";
import type { FaqPublik } from "@/lib/katalog/cakupan-lokasi";
import styles from "./faq-accordion.module.css";

export interface PropsFaqAccordion {
  daftarFaq: FaqPublik[];
  tampilkanTautanSemua?: boolean;
}

export function FaqAccordion({
  daftarFaq,
  tampilkanTautanSemua = true,
}: PropsFaqAccordion) {
  const [indeksTerbuka, setIndeksTerbuka] = useState<number | null>(null);

  return (
    <section aria-labelledby="judul-faq" className={styles["section-faq"]}>
      <div className={styles["wadah-section"]}>
        <div className={styles["kepala-section"]}>
          <h2 id="judul-faq" className={styles["judul-section"]}>
            Pertanyaan yang Sering Diajukan
          </h2>
          {tampilkanTautanSemua ? (
            <Link href="/faq" className={styles["tautan-semua"]}>
              <span>Lihat Semua FAQ</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        <div className={styles["daftar-faq"]}>
          {daftarFaq.map((item, indeks) => {
            const terbuka = indeksTerbuka === indeks;
            const idJawaban = `jawaban-faq-${item.id}`;
            return (
              <div key={item.id} className={styles["item-faq"]}>
                <button
                  type="button"
                  aria-expanded={terbuka}
                  aria-controls={idJawaban}
                  onClick={() =>
                    setIndeksTerbuka((sebelum) =>
                      sebelum === indeks ? null : indeks
                    )
                  }
                  className={styles["tombol-pertanyaan"]}
                >
                  <span>{item.pertanyaan}</span>
                  <Plus
                    size={20}
                    aria-hidden="true"
                    className={`${styles["ikon-plus"]} ${
                      terbuka ? styles["ikon-plus-terbuka"] : ""
                    }`}
                  />
                </button>
                <div
                  id={idJawaban}
                  hidden={!terbuka}
                  className={styles["panel-jawaban"]}
                >
                  {item.jawaban}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
