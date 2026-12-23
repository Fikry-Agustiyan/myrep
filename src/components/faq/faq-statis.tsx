import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import type { FaqPublik } from "@/lib/katalog/tipe-katalog";
import styles from "./faq-accordion.module.css";

export function FaqStatis({ daftarFaq }: { daftarFaq: FaqPublik[] }) {
  return (
    <section aria-labelledby="judul-faq" className={styles["section-faq"]}>
      <div className={styles["wadah-section"]}>
        <div className={styles["kepala-section"]}>
          <h2 id="judul-faq" className={styles["judul-section"]}>
            Pertanyaan yang Sering Diajukan
          </h2>
          <Link href="/faq" className={styles["tautan-semua"]}>
            <span>Lihat Semua FAQ</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <div className={styles["daftar-faq"]}>
          {daftarFaq.map((item) => (
            <details key={item.id} name="faq-beranda" className={styles["item-faq"]}>
              <summary className={styles["tombol-pertanyaan"]}>
                <span>
                  <span className={styles["label-topik"]}>{item.topik}</span>
                  {item.pertanyaan}
                </span>
                <Plus size={20} aria-hidden="true" className={styles["ikon-plus"]} />
              </summary>
              <div className={styles["panel-jawaban"]}>{item.jawaban}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
