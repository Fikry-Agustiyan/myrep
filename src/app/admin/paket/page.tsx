import { redirect } from "next/navigation";
import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { paket } from "@/db/schema";
import { KerangkaAdmin } from "@/components/admin/kerangka-admin";
import { ManajemenPaket } from "@/components/admin/manajemen-paket";
import styles from "@/components/admin/manajemen-tabel.module.css";
import { ambilSesiAdminSaatIni } from "@/lib/admin/rbac";
import { getDb } from "@/lib/drizzle";
import { ambilKontakSalesAktif } from "@/lib/katalog/ambil-konten-terbit";

async function KontenManajemenPaket() {
  const sesi = await ambilSesiAdminSaatIni();
  if (!sesi) {
    redirect("/admin/login");
  }

  const [daftarPaket, kontakSales] = await Promise.all([
    getDb()
      .select({
        id: paket.id,
        slug: paket.slug,
        nama: paket.nama,
        kategori: paket.kategori,
        subTab: paket.subTab,
        kecepatanMbps: paket.kecepatanMbps,
        kecepatanBoosterMbps: paket.kecepatanBoosterMbps,
        hargaBulananIdr: paket.hargaBulananIdr,
        hargaTermasukPpn: paket.hargaTermasukPpn,
        hargaCoretIdr: paket.hargaCoretIdr,
        idealPerangkat: paket.idealPerangkat,
        maksPerangkat: paket.maksPerangkat,
        addonGratis: paket.addonGratis,
        labelUnggulan: paket.labelUnggulan,
        benefit: paket.benefit,
        sumber: paket.sumber,
        catatan: paket.catatan,
        catatanPublik: paket.catatanPublik,
        sudahTerbit: paket.sudahTerbit,
        sumberSekunder: paket.sumberSekunder,
      })
      .from(paket)
      .orderBy(asc(paket.kategori), asc(paket.kecepatanMbps), asc(paket.nama)),
    ambilKontakSalesAktif(),
  ]);

  return (
    <KerangkaAdmin
      judulHalaman="Manajemen Paket Internet"
      deskripsiHalaman="Kelola paket Fiber, Streaming, TV, MyGamer, MyRepublic Air, dan Business beserta live preview kartu publik."
    >
      <ManajemenPaket
        daftarPaketAwal={daftarPaket}
        nomorWaSales={kontakSales.nomorWa}
        peran={sesi.peran}
      />
    </KerangkaAdmin>
  );
}

export default function HalamanAdminPaket() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat manajemen paket internet"
          className={styles["skeleton-halaman"]}
        >
          <div className={styles["skeleton-kartu"]} />
          <div className={styles["skeleton-kartu"]} />
        </div>
      }
    >
      <KontenManajemenPaket />
    </Suspense>
  );
}
