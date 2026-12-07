"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import {
  LABEL_KATEGORI_PAKET,
  type PaketPublik,
} from "@/lib/katalog/cakupan-lokasi";
import {
  formatKecepatan,
  formatRupiah,
  hitungHargaDenganPpn,
} from "@/lib/validasi/harga-dan-ppn";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import styles from "./kartu-paket.module.css";

export interface PropsKartuPaket {
  paket: PaketPublik;
  nomorWaSales: string;
  modePpn?: "sebelum" | "termasuk";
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
  const akhiranPeriode = paket.kategori === "myrepublic_air" ? "/30 hari" : "/bulan";

  const hargaTampil =
    paket.hargaBulananIdr === null
      ? null
      : paket.sumberSekunder
        ? paket.hargaBulananIdr
        : modePpn === "termasuk"
          ? hitungHargaDenganPpn(paket.hargaBulananIdr, paket.hargaTermasukPpn)
          : paket.hargaBulananIdr;

  const teksHargaWa =
    hargaTampil === null
      ? "Hubungi Sales untuk harga"
      : `${formatRupiah(hargaTampil)}${akhiranPeriode}`;

  const pesanWa =
    paket.hargaBulananIdr === null
      ? `Halo Sales MyRepublic, saya ingin bertanya tentang paket ${paket.nama} (${labelSubTab}, ${kecepatanTampil}).`
      : paket.sumberSekunder
        ? `Halo Sales Business MyRepublic, saya ingin konfirmasi penawaran paket ${paket.nama} (${kecepatanTampil}, estimasi ${teksHargaWa}).`
        : `Halo Sales MyRepublic, saya ingin bertanya tentang paket ${paket.nama} (${labelSubTab}, ${kecepatanTampil}, ${teksHargaWa}).`;

  const tautanWa = buatTautanWa(nomorWaSales, pesanWa);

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
          <span className={styles["teks-hubungi-sales"]}>
            Hubungi Sales untuk harga
          </span>
        ) : paket.sumberSekunder ? (
          <>
            <div className={styles["baris-harga"]}>
              <span className={styles["nilai-harga"]}>
                {formatRupiah(hargaTampil)}
              </span>
              <span className={styles["periode-harga"]}>/bulan</span>
            </div>
            <span className={styles["keterangan-harga"]}>
              Estimasi harga termasuk PPN · Konfirmasi penawaran resmi melalui Sales
              Business
            </span>
          </>
        ) : (
          <>
            <div className={styles["baris-harga"]}>
              <span className={styles["nilai-harga"]}>
                {formatRupiah(hargaTampil)}
              </span>
              <span className={styles["periode-harga"]}>{akhiranPeriode}</span>
            </div>
            <span className={styles["keterangan-harga"]}>
              {modePpn === "termasuk" || paket.hargaTermasukPpn
                ? "Termasuk PPN 11%"
                : "Belum termasuk PPN 11%"}
            </span>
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
