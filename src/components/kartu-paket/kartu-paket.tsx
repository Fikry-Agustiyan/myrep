"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import {
  LABEL_KATEGORI_PAKET,
  ambilRincianHargaTampil,
  buatTautanWaPaket,
  type ModePpn,
  type PaketPublik,
} from "@/lib/katalog/cakupan-lokasi";
import { formatKecepatan, formatRupiah } from "@/lib/validasi/harga-dan-ppn";
import styles from "./kartu-paket.module.css";

export interface PropsKartuPaket {
  paket: PaketPublik;
  nomorWaSales: string;
  modePpn?: ModePpn;
  tampilkanSublabelKategori?: boolean;
  terpilihBandingkan?: boolean;
  onToggleBandingkan?: (paket: PaketPublik) => void;
}

export function KartuPaket({
  paket,
  nomorWaSales,
  modePpn = "sebelum",
  tampilkanSublabelKategori = false,
  terpilihBandingkan = false,
  onToggleBandingkan,
}: PropsKartuPaket) {
  const labelKategori = LABEL_KATEGORI_PAKET[paket.kategori];
  const labelSubTab = paket.subTab ? `${labelKategori} · ${paket.subTab}` : labelKategori;
  const kecepatanTampil = formatKecepatan(paket.kecepatanMbps);
  const { hargaTampil, akhiranPeriode, labelPpn } = ambilRincianHargaTampil(
    paket,
    modePpn
  );
  const tautanWa = buatTautanWaPaket(paket, modePpn, nomorWaSales);

  return (
    <article
      className={`${styles["kartu-paket"]} ${
        paket.labelUnggulan !== null ? styles["kartu-unggulan"] : ""
      }`}
    >
      {paket.labelUnggulan ? (
        <span className={styles["lencana-unggulan"]}>{paket.labelUnggulan}</span>
      ) : null}

      <div className={styles["kepala-kartu"]}>
        {tampilkanSublabelKategori ? (
          <span className={styles["sublabel-kategori"]}>{labelSubTab}</span>
        ) : null}
        <h3 className={styles["nama-paket"]}>{paket.nama}</h3>
        <div className={styles["baris-kecepatan"]}>
          <span className={styles["nilai-kecepatan"]}>{kecepatanTampil}</span>
          {paket.kecepatanBoosterMbps ? (
            <span className={styles["pill-booster"]}>
              {paket.kecepatanMbps} {"->"} {paket.kecepatanBoosterMbps} Mbps
            </span>
          ) : null}
        </div>
      </div>

      <div className={styles["blok-harga"]}>
        {hargaTampil === null ? (
          <span className={styles["teks-hubungi-sales"]}>{labelPpn}</span>
        ) : (
          <>
            <div className={styles["baris-harga"]}>
              <span className={styles["nilai-harga"]}>
                {formatRupiah(hargaTampil)}
              </span>
              <span className={styles["periode-harga"]}>{akhiranPeriode}</span>
            </div>
            <span className={styles["keterangan-harga"]}>{labelPpn}</span>
          </>
        )}
      </div>

      <ul className={styles["daftar-benefit"]}>
        {paket.benefit.map((item) => (
          <li key={item} className={styles["item-benefit"]}>
            <Check size={16} aria-hidden="true" className={styles["ikon-centang"]} />
            <span>{item}</span>
          </li>
        ))}
      </ul>

      {paket.catatanPublik ? (
        <p className={styles["catatan-publik"]}>{paket.catatanPublik}</p>
      ) : null}

      <div className={styles["blok-aksi"]}>
        {paket.sumberSekunder ? (
          <a
            href={tautanWa}
            target="_blank"
            rel="noopener noreferrer"
            className={styles["tombol-primary"]}
          >
            Hubungi Sales
          </a>
        ) : paket.hargaBulananIdr === null ? (
          <a
            href={tautanWa}
            target="_blank"
            rel="noopener noreferrer"
            className={styles["tombol-outline"]}
          >
            Tanya via WhatsApp
          </a>
        ) : (
          <>
            <Link
              href={`/daftar?paket=${paket.slug}`}
              className={styles["tombol-primary"]}
            >
              Langganan Sekarang
            </Link>
            <a
              href={tautanWa}
              target="_blank"
              rel="noopener noreferrer"
              className={styles["tombol-outline"]}
            >
              Tanya via WhatsApp
            </a>
          </>
        )}

        {onToggleBandingkan ? (
          <button
            type="button"
            aria-pressed={terpilihBandingkan}
            onClick={() => onToggleBandingkan(paket)}
            className={`${styles["tombol-bandingkan"]} ${
              terpilihBandingkan ? styles["tombol-bandingkan-aktif"] : ""
            }`}
          >
            {terpilihBandingkan ? "Terpilih untuk Bandingkan" : "Bandingkan"}
          </button>
        ) : null}

        <Link href={`/paket/${paket.slug}`} className={styles["tautan-detail"]}>
          Lihat Detail Paket
        </Link>
      </div>
    </article>
  );
}
