import type { Metadata } from "next";
import { metadataSeo } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight, BookOpen, Headphones, MessageSquareWarning } from "lucide-react";
import { FaqAccordion } from "@/components/faq/faq-accordion";
import { HeaderHalamanPublik } from "@/components/formulir/elemen-formulir";
import { ambilFaqTerbit } from "@/lib/katalog/ambil-konten-terbit";
import { DAFTAR_TOPIK_BANTUAN } from "@/lib/katalog/tipe-katalog";
import styles from "./faq-page.module.css";

export const metadata: Metadata = metadataSeo("/faq", {
  title: "Pertanyaan Umum (FAQ) | MyRepublic",
  description:
    "Jawaban pertanyaan umum seputar pilihan paket internet fiber, instalasi, dan rincian biaya berlangganan MyRepublic Indonesia.",
});

export default async function FaqPage() {
  const daftarFaq = await ambilFaqTerbit();

  const jsonLdFaq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: daftarFaq.map((item) => ({
      "@type": "Question",
      name: item.pertanyaan,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.jawaban,
      },
    })),
  };

  const jumlahPerTopik = new Map<string, number>();
  for (const item of daftarFaq) {
    jumlahPerTopik.set(item.topik, (jumlahPerTopik.get(item.topik) ?? 0) + 1);
  }

  return (
    <div className={styles["halaman-faq"]}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLdFaq).replace(/</g, "\\u003c"),
        }}
      />

      <HeaderHalamanPublik
        labelBreadcrumb="FAQ"
        judul="Pertanyaan yang Sering Diajukan (FAQ)"
        deskripsi="Pertanyaan yang sudah diterbitkan di halaman ini seputar pilihan paket, biaya berlangganan, dan instalasi. Topik lain diarahkan ke Pusat Bantuan."
        varian="gelap"
      />

      <div className={styles["wadah-atas"]}>
        <p className={styles["subjudul-section"]}>
          Perangkat mengikuti manfaat tiap paket: paket rumah mencantumkan ONT/modem termasuk paket,
          paket Business mencantumkan ONT dengan fungsi Wi-Fi, dan MyRepublic Air mencantumkan Wifi
          6. Router Plus/Pro adalah add-on opsional berbayar bila dipilih di Rincian Tagihan; STB
          mengikuti paket TV yang dipilih.
        </p>
        <section aria-labelledby="judul-topik-faq" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-topik-faq" className={styles["judul-section"]}>
              Topik Bantuan Resmi
            </h2>
            <p className={styles["subjudul-section"]}>
              Hanya topik dengan pertanyaan terbit yang dapat ditelusuri di daftar FAQ di bawah.
              Topik tanpa pertanyaan terbit diarahkan ke Pusat Bantuan.
            </p>
          </div>

          <ul className={styles["grid-topik"]}>
            {DAFTAR_TOPIK_BANTUAN.map((topik) => {
              const jumlah = jumlahPerTopik.get(topik) ?? 0;
              const faqPertamaTopik = daftarFaq.find((item) => item.topik === topik);
              return (
                <li key={topik}>
                  <Link
                    href={faqPertamaTopik ? `#faq-${faqPertamaTopik.id}` : "/bantuan"}
                    className={styles["kartu-topik"]}
                    aria-label={`Lihat topik ${topik}`}
                  >
                    <div className={styles["kepala-topik"]}>
                      <BookOpen size={18} aria-hidden="true" className={styles["ikon-topik"]} />
                      <h3 className={styles["nama-topik"]}>{topik}</h3>
                    </div>
                    <p className={styles["keterangan-topik"]}>
                      {jumlah > 0
                        ? `${jumlah} pertanyaan tersedia di daftar FAQ`
                        : "Belum ada pertanyaan terbit untuk topik ini, tanyakan lewat Pusat Bantuan"}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <FaqAccordion daftarFaq={daftarFaq} tampilkanTautanSemua={false} tampilkanPencarian />

      <div className={styles["wadah-bawah"]}>
        <section aria-labelledby="judul-bantuan-lanjutan" className={styles["kartu-cta"]}>
          <div className={styles["isi-cta"]}>
            <h2 id="judul-bantuan-lanjutan" className={styles["judul-cta"]}>
              Masih Membutuhkan Bantuan Lebih Lanjut?
            </h2>
            <p className={styles["teks-cta"]}>
              Kunjungi Pusat Bantuan untuk melihat saluran WhatsApp resmi, Call Center 1500-818,
              serta panduan layanan mandiri, atau sampaikan kendala teknis melalui layanan pengaduan
              24/7.
            </p>
          </div>

          <div className={styles["aksi-cta"]}>
            <Link href="/bantuan" className={styles["tombol-utama"]}>
              <Headphones size={16} aria-hidden="true" />
              <span>Buka Pusat Bantuan</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link href="/bantuan" className={styles["tombol-sekunder"]}>
              <MessageSquareWarning size={16} aria-hidden="true" />
              <span>Pengaduan via Bantuan</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
