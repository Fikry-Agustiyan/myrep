import { redirect } from "next/navigation";
import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { kontakSales } from "@/db/schema";
import { FormKontakSales } from "@/components/admin/form-kontak-sales";
import { KerangkaAdmin } from "@/components/admin/kerangka-admin";
import styles from "@/components/admin/manajemen-tabel.module.css";
import type { BarisKontakSalesAdmin } from "@/lib/admin/aksi-kontak-sales";
import { ambilSesiAdminSaatIni, cekStatusMfaAal2 } from "@/lib/admin/rbac";
import { getDb } from "@/lib/drizzle";

async function KontenKontakSales() {
  const sesi = await ambilSesiAdminSaatIni();
  if (!sesi) {
    redirect("/admin/login");
  }

  const [mfaTerverifikasi, [baris]] = await Promise.all([
    sesi.peran === "admin" ? cekStatusMfaAal2() : Promise.resolve(false),
    getDb()
      .select({
        id: kontakSales.id,
        kode: kontakSales.kode,
        namaKontak: kontakSales.namaKontak,
        nomorWa: kontakSales.nomorWa,
        pesanPembukaUmum: kontakSales.pesanPembukaUmum,
        diubahOleh: kontakSales.diubahOleh,
        updatedAt: kontakSales.updatedAt,
      })
      .from(kontakSales)
      .where(eq(kontakSales.kode, "utama"))
      .limit(1),
  ]);

  const kontakAwal: BarisKontakSalesAdmin = baris
    ? {
        id: baris.id,
        kode: baris.kode,
        namaKontak: baris.namaKontak,
        nomorWa: baris.nomorWa,
        pesanPembukaUmum: baris.pesanPembukaUmum,
        diubahOleh: baris.diubahOleh,
        updatedAtIso: baris.updatedAt.toISOString(),
      }
    : {
        id: "",
        kode: "utama",
        namaKontak: "Sales & Layanan MyRepublic",
        nomorWa: "6288981500818",
        pesanPembukaUmum:
          "Halo Sales MyRepublic, saya ingin bertanya mengenai layanan dan promo internet MyRepublic.",
        diubahOleh: null,
        updatedAtIso: "",
      };

  return (
    <KerangkaAdmin
      judulHalaman="Kontak WhatsApp Sales"
      deskripsiHalaman="Kelola nomor WhatsApp aktif dan pesan pembuka umum untuk seluruh formulir dan tautan sales di situs publik."
    >
      <FormKontakSales
        kontakAwal={kontakAwal}
        bisaUbah={sesi.peran === "admin"}
        mfaTerverifikasi={mfaTerverifikasi}
      />
    </KerangkaAdmin>
  );
}

export default function HalamanAdminKontakSales() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          aria-label="Memuat pengaturan kontak WhatsApp sales"
          className={styles["skeleton-halaman"]}
        >
          <div className={styles["skeleton-kartu"]} />
          <div className={styles["skeleton-kartu"]} />
        </div>
      }
    >
      <KontenKontakSales />
    </Suspense>
  );
}
