import { redirect } from "next/navigation";
import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { faq } from "@/db/schema";
import { KerangkaAdmin } from "@/components/admin/kerangka-admin";
import { ManajemenFaq } from "@/components/admin/manajemen-faq";
import styles from "@/components/admin/manajemen-tabel.module.css";
import { ambilSesiAdminSaatIni } from "@/lib/admin/rbac";
import { getDb } from "@/lib/drizzle";

async function KontenManajemenFaq() {
  const sesi = await ambilSesiAdminSaatIni();
  if (!sesi) {
    redirect("/admin/login");
  }

  const daftarFaq = await getDb()
    .select({
      id: faq.id,
      slug: faq.slug,
      topik: faq.topik,
      pertanyaan: faq.pertanyaan,
      jawaban: faq.jawaban,
      urutan: faq.urutan,
      sudahTerbit: faq.sudahTerbit,
      sumber: faq.sumber,
    })
    .from(faq)
    .orderBy(asc(faq.urutan), asc(faq.pertanyaan));

  return (
    <KerangkaAdmin
      judulHalaman="Manajemen FAQ"
      deskripsiHalaman="Kelola daftar pertanyaan yang sering diajukan, topik bantuan, urutan tampil, dan status terbit."
    >
      <ManajemenFaq daftarFaqAwal={daftarFaq} peran={sesi.peran} />
    </KerangkaAdmin>
  );
}

export default function HalamanAdminFaq() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat manajemen FAQ"
          className={styles["skeleton-halaman"]}
        >
          <div className={styles["skeleton-kartu"]} />
          <div className={styles["skeleton-kartu"]} />
        </div>
      }
    >
      <KontenManajemenFaq />
    </Suspense>
  );
}
