"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Plus, Search } from "lucide-react";
import * as Accordion from "@radix-ui/react-accordion";
import { rapikanJawabanFaqPublik, type FaqPublik } from "@/lib/katalog/tipe-katalog";
import stylesAccordion from "./faq-accordion.module.css";
import stylesBersama from "./faq-bersama.module.css";

const styles = { ...stylesBersama, ...stylesAccordion };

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
  const kataSinonim: Record<string, string[]> = {
    tagihan: ["tagihan", "biaya", "bayar", "pembayaran"],
    bayar: ["bayar", "biaya", "tagihan", "pembayaran"],
    pasang: ["pasang", "instalasi", "install", "pemasangan"],
    gangguan: ["gangguan", "kendala", "masalah", "bantuan"],
  };
  const grupIstilahCari = kunci.split(/\s+/).map((kata) => kataSinonim[kata] ?? [kata]);
  const daftarTampil = kunci
    ? daftarFaq.filter((item) => {
        const teks =
          `${item.topik} ${item.pertanyaan} ${rapikanJawabanFaqPublik(item.jawaban)}`.toLowerCase();
        return grupIstilahCari.every((grup) => grup.some((istilah) => teks.includes(istilah)));
      })
    : daftarFaq;

  useEffect(() => {
    function bukaDariHash(hash: string) {
      if (!hash.startsWith("#faq-")) {
        return;
      }
      let id: string;
      try {
        id = decodeURIComponent(hash.slice("#faq-".length));
      } catch {
        return;
      }
      if (!daftarFaq.some((item) => item.id === id)) {
        return;
      }
      setKataKunci("");
      setIdTerbuka(id);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.getElementById(`faq-${id}`)?.scrollIntoView({ block: "start" });
        });
      });
    }
    function tanganiHashchange() {
      bukaDariHash(window.location.hash);
    }
    function tanganiKlik(event: MouseEvent) {
      const tautan = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#faq-"]');
      if (tautan) {
        bukaDariHash(tautan.hash);
      }
    }
    bukaDariHash(window.location.hash);
    window.addEventListener("hashchange", tanganiHashchange);
    document.addEventListener("click", tanganiKlik);
    return () => {
      window.removeEventListener("hashchange", tanganiHashchange);
      document.removeEventListener("click", tanganiKlik);
    };
  }, [daftarFaq]);

  return (
    <section aria-labelledby="judul-faq" className={styles["section-faq"]}>
      <div className={styles["wadah-section"]}>
        <div className={styles["kepala-section"]}>
          <h2 id="judul-faq" className={styles["judul-section"]}>
            Pertanyaan yang Sering Diajukan
          </h2>
          {tampilkanTautanSemua ? (
            <Link href="/faq" className={styles["tautan-semua"]}>
              <span>Lihat Semua Pertanyaan</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        {tampilkanPencarian && daftarFaq.length > 0 ? (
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

        {daftarFaq.length === 0 ? (
          <div className={styles["keadaan-kosong"]}>
            <p>Belum ada pertanyaan yang diterbitkan saat ini.</p>
            <Link href="/bantuan" className={styles["tombol-reset"]}>
              Buka Pusat Bantuan
            </Link>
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
                <div className={styles["panel-jawaban"]}>
                  {rapikanJawabanFaqPublik(item.jawaban)}
                </div>
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </div>
    </section>
  );
}
