import { redirect } from "next/navigation";
import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { promo } from "@/db/schema";
import { KerangkaAdmin } from "@/components/admin/kerangka-admin";
import { ManajemenPromo } from "@/components/admin/manajemen-promo";
import styles from "@/components/admin/manajemen-tabel.module.css";
import { ambilSesiAdminSaatIni } from "@/lib/admin/rbac";
import { getDb } from "@/lib/drizzle";
import { ambilTanggalHariIniJakarta } from "@/lib/validasi/promo";

async function KontenManajemenPromo() {
  const sesi = await ambilSesiAdminSaatIni();
  if (!sesi) {
    redirect("/admin/login");
  }

  const daftarPromo = await getDb()
    .select({
      id: promo.id,
      slug: promo.slug,
      nama: promo.nama,
      periode: promo.periode,
      periodeMulai: promo.periodeMulai,
      periodeSelesai: promo.periodeSelesai,
      catatan: promo.catatan,
      catatanPublik: promo.catatanPublik,
      deskripsi: promo.deskripsi,
      gambarUrl: promo.gambarUrl,
      sumber: promo.sumber,
      sudahTerbit: promo.sudahTerbit,
    })
    .from(promo)
    .orderBy(asc(promo.nama));

  return (
    <KerangkaAdmin
      judulHalaman="Manajemen Promo"
      deskripsiHalaman="Kelola daftar promo resmi, masa berlaku, media gambar, catatan publik, dan status terbit."
    >
      <ManajemenPromo
        daftarPromoAwal={daftarPromo}
        peran={sesi.peran}
        hariIniJakarta={ambilTanggalHariIniJakarta()}
      />
    </KerangkaAdmin>
  );
}

export default function HalamanAdminPromo() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat manajemen promo"
          className={styles["skeleton-halaman"]}
        >
          <div className={styles["skeleton-kartu"]} />
          <div className={styles["skeleton-kartu"]} />
        </div>
      }
    >
      <KontenManajemenPromo />
    </Suspense>
  );
}
