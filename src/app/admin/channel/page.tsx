import { redirect } from "next/navigation";
import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { channelOtt, channelTv } from "@/db/schema";
import { KerangkaAdmin } from "@/components/admin/kerangka-admin";
import { ManajemenChannel } from "@/components/admin/manajemen-channel";
import styles from "@/components/admin/manajemen-tabel.module.css";
import { ambilSesiAdminSaatIni } from "@/lib/admin/rbac";
import { getDb } from "@/lib/drizzle";

async function KontenManajemenChannel() {
  const sesi = await ambilSesiAdminSaatIni();
  if (!sesi) {
    redirect("/admin/login");
  }

  const db = getDb();
  const [daftarChannelTv, daftarChannelOtt] = await Promise.all([
    db
      .select({
        id: channelTv.id,
        nomor: channelTv.nomor,
        nama: channelTv.nama,
        gambarUrl: channelTv.gambarUrl,
        sudahTerbit: channelTv.sudahTerbit,
        sumber: channelTv.sumber,
      })
      .from(channelTv)
      .orderBy(asc(channelTv.nomor)),
    db
      .select({
        id: channelOtt.id,
        slug: channelOtt.slug,
        nama: channelOtt.nama,
        tipe: channelOtt.tipe,
        gambarUrl: channelOtt.gambarUrl,
        sudahTerbit: channelOtt.sudahTerbit,
        sumber: channelOtt.sumber,
      })
      .from(channelOtt)
      .orderBy(asc(channelOtt.nama)),
  ]);

  return (
    <KerangkaAdmin
      judulHalaman="Manajemen Channel TV & OTT"
      deskripsiHalaman="Kelola daftar channel TV kabel bernomor urut, platform OTT, media gambar, dan status terbit."
    >
      <ManajemenChannel
        daftarChannelTvAwal={daftarChannelTv}
        daftarChannelOttAwal={daftarChannelOtt}
        peran={sesi.peran}
      />
    </KerangkaAdmin>
  );
}

export default function HalamanAdminChannel() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat manajemen channel TV dan OTT"
          className={styles["skeleton-halaman"]}
        >
          <div className={styles["skeleton-kartu"]} />
          <div className={styles["skeleton-kartu"]} />
        </div>
      }
    >
      <KontenManajemenChannel />
    </Suspense>
  );
}
