import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { rapikanJawabanFaqPublik, type FaqPublik } from "@/lib/katalog/tipe-katalog";
import styles from "./faq-bersama.module.css";

export function FaqStatis({ daftarFaq }: { daftarFaq: FaqPublik[] }) {
  return (
    <section aria-labelledby="judul-faq" className={`${styles["section-faq"]} tunda-render`}>
      <div className={styles["wadah-section"]}>
        <div className={styles["kepala-section"]}>
          <h2 id="judul-faq" className={styles["judul-section"]}>
            Pertanyaan yang Sering Diajukan
          </h2>
          <Link href="/faq" className={styles["tautan-semua"]}>
            <span>Lihat Semua Pertanyaan</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        {daftarFaq.length === 0 ? (
          <div className={styles["keadaan-kosong"]}>
            <p>Belum ada pertanyaan yang diterbitkan saat ini.</p>
            <Link href="/bantuan" className={styles["tombol-reset"]}>
              Buka Pusat Bantuan
            </Link>
          </div>
        ) : null}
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
              <div className={styles["panel-jawaban"]}>{rapikanJawabanFaqPublik(item.jawaban)}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
