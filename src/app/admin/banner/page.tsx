import { redirect } from "next/navigation";
import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { bannerBeranda } from "@/db/schema";
import { KerangkaAdmin } from "@/components/admin/kerangka-admin";
import { ManajemenBanner } from "@/components/admin/manajemen-banner";
import styles from "@/components/admin/manajemen-tabel.module.css";
import { ambilSesiAdminSaatIni } from "@/lib/admin/rbac";
import { getDb } from "@/lib/drizzle";

async function KontenManajemenBanner() {
  const sesi = await ambilSesiAdminSaatIni();
  if (!sesi) {
    redirect("/admin/login");
  }

  const daftarBanner = await getDb()
    .select({
      id: bannerBeranda.id,
      slug: bannerBeranda.slug,
      judul: bannerBeranda.judul,
      alt: bannerBeranda.alt,
      gambarUrl: bannerBeranda.gambarUrl,
      tautanTujuan: bannerBeranda.tautanTujuan,
      urutan: bannerBeranda.urutan,
      tampilMulai: bannerBeranda.tampilMulai,
      tampilSelesai: bannerBeranda.tampilSelesai,
      sudahTerbit: bannerBeranda.sudahTerbit,
    })
    .from(bannerBeranda)
    .orderBy(asc(bannerBeranda.urutan), asc(bannerBeranda.slug));

  return (
    <KerangkaAdmin
      judulHalaman="Manajemen Banner Beranda"
      deskripsiHalaman="Kelola urutan carousel beranda, gambar unggahan atau tautan langsung, tautan tujuan, periode tampil, dan status terbit."
    >
      <ManajemenBanner daftarBannerAwal={daftarBanner} peran={sesi.peran} />
    </KerangkaAdmin>
  );
}

export default function HalamanAdminBanner() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat manajemen banner beranda"
          className={styles["skeleton-halaman"]}
        >
          <div className={styles["skeleton-kartu"]} />
          <div className={styles["skeleton-kartu"]} />
        </div>
      }
    >
      <KontenManajemenBanner />
    </Suspense>
  );
}
