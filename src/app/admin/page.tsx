import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { and, count, eq } from "drizzle-orm";
import { MessageCircle } from "lucide-react";
import {
  areaKota,
  channelOtt,
  channelTv,
  kontakSales,
  paket,
  promo,
} from "@/db/schema";
import { KerangkaAdmin } from "@/components/admin/kerangka-admin";
import { ambilSesiAdminSaatIni } from "@/lib/admin/rbac";
import { getDb } from "@/lib/drizzle";
import { ambilTanggalHariIniJakarta, isPromoAktif } from "@/lib/validasi/promo";
import styles from "./dashboard-admin.module.css";

async function KontenDashboardAdmin() {
  const sesi = await ambilSesiAdminSaatIni();
  if (!sesi) {
    redirect("/admin/login");
  }

  const db = getDb();
  const [
    barisPaketTerbit,
    daftarPromoTerbit,
    barisChannelTv,
    barisChannelOtt,
    barisKotaTerjangkau,
    barisKontakSales,
  ] = await Promise.all([
    db
      .select({ total: count() })
      .from(paket)
      .where(eq(paket.sudahTerbit, true)),
    db
      .select({ periodeSelesai: promo.periodeSelesai })
      .from(promo)
      .where(eq(promo.sudahTerbit, true)),
    db
      .select({ total: count() })
      .from(channelTv)
      .where(eq(channelTv.sudahTerbit, true)),
    db
      .select({ total: count() })
      .from(channelOtt)
      .where(eq(channelOtt.sudahTerbit, true)),
    db
      .select({ total: count() })
      .from(areaKota)
      .where(and(eq(areaKota.sudahTerbit, true), eq(areaKota.terjangkau, true))),
    db
      .select({
        namaKontak: kontakSales.namaKontak,
        nomorWa: kontakSales.nomorWa,
        pesanPembukaUmum: kontakSales.pesanPembukaUmum,
        diubahOleh: kontakSales.diubahOleh,
      })
      .from(kontakSales)
      .where(eq(kontakSales.kode, "utama"))
      .limit(1),
  ]);

  const hariIniJakarta = ambilTanggalHariIniJakarta();
  const jumlahPaketTerbit = Number(barisPaketTerbit[0]?.total ?? 0);
  const jumlahPromoAktif = daftarPromoTerbit.filter((item) =>
    isPromoAktif(item.periodeSelesai, hariIniJakarta)
  ).length;
  const jumlahChannelTv = Number(barisChannelTv[0]?.total ?? 0);
  const jumlahChannelOtt = Number(barisChannelOtt[0]?.total ?? 0);
  const jumlahChannelGabungan = jumlahChannelTv + jumlahChannelOtt;
  const jumlahKotaTerjangkau = Number(barisKotaTerjangkau[0]?.total ?? 0);

  const kontakAktif = barisKontakSales[0] ?? {
    namaKontak: "Sales & Layanan MyRepublic",
    nomorWa: "6288981500818",
    pesanPembukaUmum:
      "Halo Sales MyRepublic, saya ingin bertanya mengenai layanan dan promo internet MyRepublic.",
    diubahOleh: null,
  };

  return (
    <KerangkaAdmin
      judulHalaman="Dashboard Admin"
      deskripsiHalaman="Ringkasan statistik katalog terbit, promo aktif, cakupan area, dan kontak WhatsApp Sales resmi."
    >
      <section aria-label="Ringkasan KPI Katalog" className={styles["grid-kpi"]}>
        <article className={styles["kartu-kpi"]}>
          <h2 className={styles["label-kpi"]}>Paket Terbit</h2>
          <p className={styles["angka-kpi"]}>{jumlahPaketTerbit}</p>
          <p className={styles["keterangan-kpi"]}>
            Paket aktif tampil di katalog publik
          </p>
        </article>

        <article className={styles["kartu-kpi"]}>
          <h2 className={styles["label-kpi"]}>Promo Aktif</h2>
          <p className={styles["angka-kpi"]}>{jumlahPromoAktif}</p>
          <p className={styles["keterangan-kpi"]}>
            Promo terbit yang masih berlaku hari ini
          </p>
        </article>

        <article className={styles["kartu-kpi"]}>
          <h2 className={styles["label-kpi"]}>Channel TV &amp; OTT</h2>
          <p className={styles["angka-kpi"]}>{jumlahChannelGabungan}</p>
          <p className={styles["keterangan-kpi"]}>
            {jumlahChannelTv} Channel TV + {jumlahChannelOtt} Platform OTT
          </p>
        </article>

        <article className={styles["kartu-kpi"]}>
          <h2 className={styles["label-kpi"]}>Kota Terjangkau</h2>
          <p className={styles["angka-kpi"]}>{jumlahKotaTerjangkau}</p>
          <p className={styles["keterangan-kpi"]}>
            Area kota dan kabupaten terjangkau Fiber
          </p>
        </article>
      </section>

      <section
        aria-label="Kontak WhatsApp Sales Aktif"
        className={styles["kartu-kontak-sales"]}
      >
        <div className={styles["kepala-kontak"]}>
          <div className={styles["blok-judul-kontak"]}>
            <span className={styles["ikon-kontak"]}>
              <MessageCircle size={20} aria-hidden="true" />
            </span>
            <h2 className={styles["judul-kontak"]}>
              Kontak WhatsApp Sales Aktif
            </h2>
          </div>

          {sesi.peran === "admin" ? (
            <Link href="/admin/kontak-sales" className={styles["tombol-ubah-nomor"]}>
              Ubah Nomor
            </Link>
          ) : null}
        </div>

        <dl className={styles["grid-detail-kontak"]}>
          <div className={styles["item-detail"]}>
            <dt className={styles["label-detail"]}>Nama Kontak</dt>
            <dd className={styles["nilai-detail"]}>{kontakAktif.namaKontak}</dd>
          </div>

          <div className={styles["item-detail"]}>
            <dt className={styles["label-detail"]}>Nomor WhatsApp Aktif</dt>
            <dd className={`${styles["nilai-detail"]} ${styles["nomor-wa-utama"]}`}>
              {kontakAktif.nomorWa}
            </dd>
          </div>

          <div className={styles["item-detail"]}>
            <dt className={styles["label-detail"]}>Pesan Pembuka Umum</dt>
            <dd className={styles["nilai-detail"]}>
              {kontakAktif.pesanPembukaUmum}
            </dd>
          </div>

          <div className={styles["item-detail"]}>
            <dt className={styles["label-detail"]}>Terakhir Diubah Oleh</dt>
            <dd className={styles["nilai-detail"]}>
              {kontakAktif.diubahOleh ?? "Konfigurasi awal sistem"}
            </dd>
          </div>
        </dl>
      </section>
    </KerangkaAdmin>
  );
}

export default function DashboardAdminPage() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat dashboard admin"
          className={styles["skeleton-dashboard"]}
        >
          <div className={styles["skeleton-grid-kpi"]}>
            {[0, 1, 2, 3].map((indeks) => (
              <div key={indeks} className={styles["skeleton-kartu"]} />
            ))}
          </div>
          <div className={styles["skeleton-kartu"]} />
        </div>
      }
    >
      <KontenDashboardAdmin />
    </Suspense>
  );
}
