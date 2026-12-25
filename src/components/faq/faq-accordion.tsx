"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, Plus, Search } from "lucide-react";
import * as Accordion from "@radix-ui/react-accordion";
import type { FaqPublik } from "@/lib/katalog/tipe-katalog";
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
  const [idTerbuka, setIdTerbuka] = useState("");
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
                  setIdTerbuka("");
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

        <Accordion.Root
          type="single"
          collapsible
          value={idTerbuka}
          onValueChange={setIdTerbuka}
          className={styles["daftar-faq"]}
        >
          {daftarTampil.map((item) => (
            <Accordion.Item
              key={item.id}
              id={`faq-${item.id}`}
              value={item.id}
              className={styles["item-faq"]}
            >
              <Accordion.Header className={styles["kepala-item"]}>
                <Accordion.Trigger className={styles["tombol-pertanyaan"]}>
                  <span>
                    <span className={styles["label-topik"]}>{item.topik}</span>
                    {item.pertanyaan}
                  </span>
                  <Plus size={20} aria-hidden="true" className={styles["ikon-plus"]} />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content className={styles["konten-jawaban"]}>
                <div className={styles["panel-jawaban"]}>{item.jawaban}</div>
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </div>
    </section>
  );
}
