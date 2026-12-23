import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import { LencanaStatusPromo } from "@/components/promo/lencana-status-promo";
import type { PromoPublik } from "@/lib/katalog/cakupan-lokasi";
import styles from "./kartu-promo.module.css";

export function ambilAngkaUtamaPromo(nama: string): string | null {
  const polaAngka = String.raw`Rp[\d.]+|\d+(?:[.,]\d+)?\s*(?:Mbps|Gbps|Bulan|Ribu|%)`;
  const prioritas = nama.match(new RegExp(String.raw`\b(?:dapat|bonus)\s+(${polaAngka})`, "i"));
  const cocok = prioritas ?? nama.match(new RegExp(polaAngka, "i"));
  return cocok ? (prioritas ? cocok[1] : cocok[0]).replace(/\s+/g, " ").trim() : null;
}

export function KartuPromo({
  promo,
  tingkatJudul = 3,
}: {
  promo: PromoPublik;
  tingkatJudul?: 2 | 3;
}) {
  const angkaUtama = ambilAngkaUtamaPromo(promo.nama);
  const Judul = tingkatJudul === 2 ? "h2" : "h3";

  return (
    <article className={styles["kartu-promo"]}>
      <GambarKonten
        gambarUrl={promo.gambarUrl}
        alt={promo.nama}
        judul={promo.nama}
        kategori="promo"
        labelKategori="Promo"
        rasio="kartu"
      />
      {angkaUtama ? (
        <p className={styles["angka-utama"]} aria-hidden="true">
          {angkaUtama}
        </p>
      ) : null}
      <div className={styles["kepala-kartu"]}>
        <Judul className={styles["judul-promo"]}>{promo.nama}</Judul>
        <LencanaStatusPromo
          periodeMulai={promo.periodeMulai}
          periodeSelesai={promo.periodeSelesai}
        />
      </div>
      <p className={styles["periode-promo"]}>{promo.periode}</p>
      <p className={styles["deskripsi-promo"]}>{promo.catatanPublik ?? promo.deskripsi}</p>
      <div className={styles["blok-aksi"]}>
        <Link
          href={`/promo/${promo.slug}`}
          className={styles["tombol-detail"]}
          aria-label={`Lihat Detail Promo ${promo.nama}`}
        >
          <span>Lihat Detail Promo</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
