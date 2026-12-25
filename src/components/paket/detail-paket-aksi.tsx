"use client";

import Link from "next/link";
import { Calculator, MessageCircle } from "lucide-react";
import {
  ambilRincianHargaTampil,
  buatTautanWaPaket,
  type PaketPublik,
} from "@/lib/katalog/tipe-katalog";
import { formatRupiah } from "@/lib/validasi/harga-dan-ppn";
import styles from "./detail-paket-aksi.module.css";
import { CtaWa } from "@/components/whatsapp/cta-wa";

export interface PropsDetailPaketAksi {
  paket: PaketPublik;
  nomorWaSales: string | null;
}

export function DetailPaketAksi({ paket, nomorWaSales }: PropsDetailPaketAksi) {
  const modePpn = "termasuk" as const;

  const {
    hargaTampil,
    hargaCoretTampil,
    diskonPersen,
    akhiranPeriode,
    labelPpn,
    hargaDasarIdr,
    nominalPpnIdr,
    totalTermasukPpnIdr,
  } = ambilRincianHargaTampil(paket, modePpn);
  const teksFormula =
    hargaDasarIdr !== null &&
    hargaDasarIdr > 0 &&
    nominalPpnIdr !== null &&
    totalTermasukPpnIdr !== null
      ? `Harga dasar ${formatRupiah(hargaDasarIdr)} + PPN 11% (${formatRupiah(nominalPpnIdr)}) = ${formatRupiah(totalTermasukPpnIdr)}${akhiranPeriode}`
      : null;
  const tautanWa = buatTautanWaPaket(paket, modePpn, nomorWaSales);

  return (
    <aside className={styles["panel-aksi"]}>
      <div className={styles["kepala-harga"]}>
        <span className={styles["label-harga"]}>Biaya Berlangganan</span>

        {hargaTampil === null ? (
          <>
            <span className={styles["teks-hubungi-sales"]}>{labelPpn}</span>
            <p className={styles["keterangan-harga"]}>
              Informasi harga resmi untuk paket ini tersedia melalui tim Sales MyRepublic.
            </p>
          </>
        ) : (
          <>
            {hargaCoretTampil !== null && diskonPersen !== null ? (
              <div className={styles["baris-harga-coret"]}>
                <span className={styles["harga-coret"]}>
                  {formatRupiah(hargaCoretTampil)}
                  {akhiranPeriode}
                </span>
                <span className={styles["badge-diskon"]}>Hemat {diskonPersen}%</span>
              </div>
            ) : null}

            <div className={styles["baris-harga"]}>
              <span className={styles["nilai-harga"]}>{formatRupiah(hargaTampil)}</span>
              <span className={styles["periode-harga"]}>{akhiranPeriode}</span>
            </div>

            <p className={styles["keterangan-harga"]}>
              {paket.sumberSekunder ? labelPpn : "Total termasuk PPN 11%"}
            </p>
            {teksFormula ? <p className={styles["formula-harga"]}>{teksFormula}</p> : null}
          </>
        )}
      </div>

      <div className={styles["daftar-tombol"]}>
        {paket.sumberSekunder ? (
          <>
            <CtaWa
              href={tautanWa}
              target="_blank"
              rel="noopener noreferrer"
              className={styles["tombol-primary"]}
            >
              <MessageCircle size={18} aria-hidden="true" />
              <span>Hubungi Sales Business</span>
            </CtaWa>
            <Link
              href={`/paket?paket=${paket.slug}#rincian-tagihan`}
              className={styles["tombol-sekunder"]}
            >
              <Calculator size={18} aria-hidden="true" />
              <span>Hitung Rincian Tagihan</span>
            </Link>
          </>
        ) : paket.hargaBulananIdr === null ? (
          <>
            <CtaWa
              href={tautanWa}
              target="_blank"
              rel="noopener noreferrer"
              className={styles["tombol-primary"]}
            >
              <MessageCircle size={18} aria-hidden="true" />
              <span>Tanya via WhatsApp</span>
            </CtaWa>
            <Link href="/paket" className={styles["tombol-sekunder"]}>
              Lihat Semua Paket Lainnya
            </Link>
          </>
        ) : (
          <>
            <CtaWa
              href={tautanWa}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Langganan via WhatsApp paket ${paket.nama}`}
              className={styles["tombol-primary"]}
            >
              <MessageCircle size={18} aria-hidden="true" />
              <span>Langganan via WhatsApp</span>
            </CtaWa>
            <Link
              href={`/paket?paket=${paket.slug}#rincian-tagihan`}
              className={styles["tombol-sekunder"]}
            >
              <Calculator size={18} aria-hidden="true" />
              <span>Hitung Rincian Tagihan</span>
            </Link>
          </>
        )}
      </div>
    </aside>
  );
}
