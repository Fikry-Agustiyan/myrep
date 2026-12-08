import { redirect } from "next/navigation";
import { Suspense } from "react";
import { asc } from "drizzle-orm";
import {
  areaKecamatan,
  areaKota,
  provinsi,
  statistikArea,
} from "@/db/schema";
import { KerangkaAdmin } from "@/components/admin/kerangka-admin";
import {
  ManajemenArea,
  type DataStatistikAreaAwal,
} from "@/components/admin/manajemen-area";
import styles from "@/components/admin/manajemen-tabel.module.css";
import { ambilSesiAdminSaatIni } from "@/lib/admin/rbac";
import { getDb } from "@/lib/drizzle";

async function KontenManajemenArea() {
  const sesi = await ambilSesiAdminSaatIni();
  if (!sesi) {
    redirect("/admin/login");
  }

  const db = getDb();
  const [daftarProvinsi, daftarKota, daftarKecamatan, barisStatistik] =
    await Promise.all([
      db
        .select({
          id: provinsi.id,
          slug: provinsi.slug,
          nama: provinsi.nama,
          urutan: provinsi.urutan,
          wilayahAir: provinsi.wilayahAir,
          sumber: provinsi.sumber,
        })
        .from(provinsi)
        .orderBy(asc(provinsi.urutan)),
      db
        .select({
          id: areaKota.id,
          slug: areaKota.slug,
          nama: areaKota.nama,
          jenis: areaKota.jenis,
          provinsiId: areaKota.provinsiId,
          terjangkau: areaKota.terjangkau,
          sudahTerbit: areaKota.sudahTerbit,
          sumber: areaKota.sumber,
        })
        .from(areaKota)
        .orderBy(asc(areaKota.nama)),
      db
        .select({
          id: areaKecamatan.id,
          slug: areaKecamatan.slug,
          nama: areaKecamatan.nama,
          kotaId: areaKecamatan.kotaId,
          sudahTerbit: areaKecamatan.sudahTerbit,
          catatan: areaKecamatan.catatan,
        })
        .from(areaKecamatan)
        .orderBy(asc(areaKecamatan.nama)),
      db
        .select({
          id: statistikArea.id,
          kode: statistikArea.kode,
          kota: statistikArea.kota,
          kabupaten: statistikArea.kabupaten,
          totalKotaKabupaten: statistikArea.totalKotaKabupaten,
          sumber: statistikArea.sumber,
        })
        .from(statistikArea)
        .limit(1),
    ]);

  const statistikAwal: DataStatistikAreaAwal = barisStatistik[0] ?? {
    kode: "nasional",
    kota: 64,
    kabupaten: 98,
    totalKotaKabupaten: 162,
    sumber: "Admin CMS",
  };

  return (
    <KerangkaAdmin
      judulHalaman="Manajemen Area Jangkauan"
      deskripsiHalaman="Kelola data kota dan kabupaten, kecamatan, status wilayah MyRepublic Air per provinsi, serta statistik area nasional."
    >
      <ManajemenArea
        daftarProvinsiAwal={daftarProvinsi}
        daftarKotaAwal={daftarKota}
        daftarKecamatanAwal={daftarKecamatan}
        statistikAwal={statistikAwal}
        peran={sesi.peran}
      />
    </KerangkaAdmin>
  );
}

export default function HalamanAdminArea() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat manajemen area jangkauan"
          className={styles["skeleton-halaman"]}
        >
          <div className={styles["skeleton-kartu"]} />
          <div className={styles["skeleton-kartu"]} />
        </div>
      }
    >
      <KontenManajemenArea />
    </Suspense>
  );
}
