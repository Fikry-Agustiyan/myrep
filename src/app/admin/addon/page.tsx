import { redirect } from "next/navigation";
import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { addonOtt, addonPerangkat } from "@/db/schema";
import { KerangkaAdmin } from "@/components/admin/kerangka-admin";
import { ManajemenAddon } from "@/components/admin/manajemen-addon";
import styles from "@/components/admin/manajemen-tabel.module.css";
import { ambilSesiAdminSaatIni } from "@/lib/admin/rbac";
import { getDb } from "@/lib/drizzle";

async function KontenManajemenAddon() {
  const sesi = await ambilSesiAdminSaatIni();
  if (!sesi) {
    redirect("/admin/login");
  }

  const db = getDb();
  const [daftarAddonPerangkat, daftarAddonOtt] = await Promise.all([
    db
      .select({
        id: addonPerangkat.id,
        slug: addonPerangkat.slug,
        nama: addonPerangkat.nama,
        hargaBulananIdr: addonPerangkat.hargaBulananIdr,
        hargaCoretIdr: addonPerangkat.hargaCoretIdr,
        benefit: addonPerangkat.benefit,
        hargaTermasukPpn: addonPerangkat.hargaTermasukPpn,
        catatan: addonPerangkat.catatan,
        sumber: addonPerangkat.sumber,
        sudahTerbit: addonPerangkat.sudahTerbit,
      })
      .from(addonPerangkat)
      .orderBy(asc(addonPerangkat.nama)),
    db
      .select({
        id: addonOtt.id,
        slug: addonOtt.slug,
        nama: addonOtt.nama,
        hargaBulananIdr: addonOtt.hargaBulananIdr,
        hargaCoretIdr: addonOtt.hargaCoretIdr,
        catatan: addonOtt.catatan,
        hargaTermasukPpn: addonOtt.hargaTermasukPpn,
        sumber: addonOtt.sumber,
        sudahTerbit: addonOtt.sudahTerbit,
      })
      .from(addonOtt)
      .orderBy(asc(addonOtt.nama)),
  ]);

  return (
    <KerangkaAdmin
      judulHalaman="Manajemen Add-on"
      deskripsiHalaman="Kelola daftar add-on perangkat keras dan layanan OTT tambahan beserta harga bulanan, harga coret, PPN, dan status terbit."
    >
      <ManajemenAddon
        daftarAddonPerangkatAwal={daftarAddonPerangkat}
        daftarAddonOttAwal={daftarAddonOtt}
        peran={sesi.peran}
      />
    </KerangkaAdmin>
  );
}

export default function HalamanAdminAddon() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat manajemen add-on"
          className={styles["skeleton-halaman"]}
        >
          <div className={styles["skeleton-kartu"]} />
          <div className={styles["skeleton-kartu"]} />
        </div>
      }
    >
      <KontenManajemenAddon />
    </Suspense>
  );
}
