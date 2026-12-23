"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, Plus, Search } from "lucide-react";
import type { FaqPublik } from "@/lib/katalog/cakupan-lokasi";
import styles from "./faq-accordion.module.css";

export interface PropsFaqAccordion {
  daftarFaq: FaqPublik[];
  tampilkanTautanSemua?: boolean;
  tampilkanPencarian?: boolean;
}

export function FaqAccordion({
  daftarFaq,
  tampilkanTautanSemua = true,
  tampilkanPencarian = false,
}: PropsFaqAccordion) {
  const [idTerbuka, setIdTerbuka] = useState<string | null>(null);
  const [kataKunci, setKataKunci] = useState("");
  const inputPencarian = useRef<HTMLInputElement>(null);
  const kunci = kataKunci.trim().toLowerCase();
  const daftarTampil = kunci
    ? daftarFaq.filter((item) =>
        `${item.topik} ${item.pertanyaan} ${item.jawaban}`.toLowerCase().includes(kunci)
      )
    : daftarFaq;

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

        {tampilkanPencarian ? (
          <div className={styles["blok-pencarian"]}>
            <label htmlFor="pencarian-faq" className={styles["label-pencarian"]}>
              Cari pertanyaan
            </label>
            <div className={styles["wadah-pencarian"]}>
              <Search size={18} aria-hidden="true" />
              <input
                ref={inputPencarian}
                id="pencarian-faq"
                type="search"
                value={kataKunci}
                onChange={(event) => {
                  setKataKunci(event.target.value);
                  setIdTerbuka(null);
                }}
                placeholder="Contoh: tagihan, instalasi, TV"
                className={styles["input-pencarian"]}
              />
            </div>
            <p role="status" aria-live="polite" className={styles["status-pencarian"]}>
              Menampilkan {daftarTampil.length} dari {daftarFaq.length} pertanyaan
            </p>
          </div>
        ) : null}

        {daftarTampil.length === 0 && kunci ? (
          <div className={styles["keadaan-kosong"]}>
            <p>Tidak ada pertanyaan yang cocok dengan pencarian Anda.</p>
            <button
              type="button"
              onClick={() => {
                setKataKunci("");
                inputPencarian.current?.focus();
              }}
              className={styles["tombol-reset"]}
            >
              Reset Pencarian
            </button>
          </div>
        ) : null}

        <div className={styles["daftar-faq"]}>
          {daftarTampil.map((item) => {
            const terbuka = idTerbuka === item.id;
            const idJawaban = `jawaban-faq-${item.id}`;
            return (
              <div key={item.id} className={styles["item-faq"]}>
                <button
                  type="button"
                  aria-expanded={terbuka}
                  aria-controls={idJawaban}
                  onClick={() => setIdTerbuka((sebelum) => (sebelum === item.id ? null : item.id))}
                  className={styles["tombol-pertanyaan"]}
                >
                  <span>
                    <span className={styles["label-topik"]}>{item.topik}</span>
                    {item.pertanyaan}
                  </span>
                  <Plus
                    size={20}
                    aria-hidden="true"
                    className={`${styles["ikon-plus"]} ${
                      terbuka ? styles["ikon-plus-terbuka"] : ""
                    }`}
                  />
                </button>
                <div id={idJawaban} hidden={!terbuka} className={styles["panel-jawaban"]}>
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
