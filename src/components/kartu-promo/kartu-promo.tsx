import Link from "next/link";
import { ArrowRight, MessageCircle } from "lucide-react";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import { LencanaStatusPromo } from "@/components/promo/lencana-status-promo";
import { CtaWa } from "@/components/whatsapp/cta-wa";
import { buatTautanWaPromo, type PromoPublik } from "@/lib/katalog/tipe-katalog";
import {
  bersihkanPpnRingkasanPromo,
  buatBarisKelayakanPromo,
  type StatusPromo,
} from "@/lib/validasi/promo";
import styles from "./kartu-promo.module.css";

export function ambilAngkaUtamaPromo(nama: string): string | null {
  const polaAngka = String.raw`Rp[\d.]+|\d+(?:[.,]\d+)?\s*(?:Mbps|Gbps|Bulan|Ribu|%)`;
  const prioritas = nama.match(new RegExp(String.raw`\b(?:dapat|bonus)\s+(${polaAngka})`, "i"));
  const cocok = prioritas ?? nama.match(new RegExp(polaAngka, "i"));
  return cocok ? (prioritas ? cocok[1] : cocok[0]).replace(/\s+/g, " ").trim() : null;
}

export interface PropsKartuPromo {
  promo: PromoPublik;
  tingkatJudul?: 2 | 3;
  nomorWaSales?: string | null;
  berakhir?: boolean;
  statusPromo?: StatusPromo;
}

export function KartuPromo({
  promo,
  tingkatJudul = 3,
  nomorWaSales = null,
  berakhir = false,
  statusPromo,
}: PropsKartuPromo) {
  const angkaUtama = ambilAngkaUtamaPromo(promo.nama);
  const Judul = tingkatJudul === 2 ? "h2" : "h3";
  const tautanWaPromo = buatTautanWaPromo(promo, nomorWaSales);
  const periodeKosong = !promo.periodeMulai && !promo.periodeSelesai;
  const belumDimulai = statusPromo === "belum_dimulai";

  return (
    <article className={styles["kartu-promo"]}>
      {promo.gambarUrl ? (
        <GambarKonten
          gambarUrl={promo.gambarUrl}
          alt={`Gambar promo ${promo.nama}`}
          judul={promo.nama}
          kategori="promo"
          labelKategori="Promo"
          rasio="kartu"
          sizes="(max-width: 640px) 85vw, (max-width: 1024px) 45vw, 400px"
          kualitas={60}
        />
      ) : (
        <div className={styles["visual-angka"]} aria-hidden="true">
          <p className={angkaUtama ? styles["angka-utama"] : styles["nama-visual"]}>
            {angkaUtama ?? promo.nama}
          </p>
        </div>
      )}
      <div className={styles["kepala-kartu"]}>
        <Judul className={styles["judul-promo"]}>{promo.nama}</Judul>
        <LencanaStatusPromo
          periodeMulai={promo.periodeMulai}
          periodeSelesai={promo.periodeSelesai}
        />
      </div>
      <p className={styles["periode-promo"]}>{promo.periode}</p>
      <p className={styles["deskripsi-promo"]}>
        {bersihkanPpnRingkasanPromo(promo.catatanPublik ?? promo.deskripsi)}
      </p>
      <p className={styles["kelayakan-promo"]}>{buatBarisKelayakanPromo(promo)}</p>
      {belumDimulai ? (
        <p className={styles["deskripsi-promo"]}>
          Promo ini belum dimulai. Promo baru dapat diambil mulai {promo.periode}.
        </p>
      ) : null}
      {periodeKosong ? (
        <p className={styles["deskripsi-promo"]}>
          Periode promo belum tercantum; konfirmasi ketersediaan ke Sales sebelum berlangganan.
        </p>
      ) : null}
      <div className={styles["blok-aksi"]}>
        {belumDimulai ? (
          <span className={styles["tombol-ambil-promo"]} aria-disabled="true">
            <span>Belum Dimulai</span>
          </span>
        ) : berakhir ? null : (
          <CtaWa
            href={tautanWaPromo}
            target="_blank"
            rel="noopener noreferrer"
            className={styles["tombol-ambil-promo"]}
            aria-label={
              periodeKosong
                ? `Konfirmasi promo ${promo.nama} ke Sales via WhatsApp`
                : `Ambil promo ${promo.nama} via WhatsApp`
            }
          >
            <MessageCircle size={16} aria-hidden="true" />
            <span>{periodeKosong ? "Konfirmasi ke Sales" : "Ambil promo"}</span>
          </CtaWa>
        )}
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
