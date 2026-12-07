"use client";

import Link from "next/link";
import { useState } from "react";
import { Calculator, MessageCircle } from "lucide-react";
import { TogglePpn } from "@/components/paket/toggle-ppn";
import {
  ambilRincianHargaTampil,
  buatTautanWaPaket,
  type PaketPublik,
} from "@/lib/katalog/cakupan-lokasi";
import { formatRupiah } from "@/lib/validasi/harga-dan-ppn";
import styles from "./detail-paket-aksi.module.css";

export interface PropsDetailPaketAksi {
  paket: PaketPublik;
  nomorWaSales: string;
}

export function DetailPaketAksi({ paket, nomorWaSales }: PropsDetailPaketAksi) {
  const [modePpn, setModePpn] = useState(false);

  const {
    hargaTampil,
    hargaCoretTampil,
    diskonPersen,
    akhiranPeriode,
    labelPpn,
  } = ambilRincianHargaTampil(paket, modePpn);
  const tautanWa = buatTautanWaPaket(paket, modePpn, nomorWaSales);

  return (
    <aside className={styles["panel-aksi"]}>
      <div className={styles["kepala-harga"]}>
        <span className={styles["label-harga"]}>Biaya Berlangganan</span>

        {hargaTampil === null ? (
          <>
            <span className={styles["teks-hubungi-sales"]}>{labelPpn}</span>
            <p className={styles["keterangan-harga"]}>
              Informasi harga resmi untuk paket ini tersedia melalui tim Sales
              MyRepublic.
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
              <span className={styles["nilai-harga"]}>
                {formatRupiah(hargaTampil)}
              </span>
              <span className={styles["periode-harga"]}>{akhiranPeriode}</span>
            </div>

            <p className={styles["keterangan-harga"]}>{labelPpn}</p>
          </>
        )}
      </div>

      {paket.hargaBulananIdr !== null && !paket.sumberSekunder ? (
        <TogglePpn
          modePpn={modePpn}
          onChange={setModePpn}
          ariaLabel="Pilih tampilan harga PPN"
        />
      ) : null}

      <div className={styles["daftar-tombol"]}>
        {paket.sumberSekunder ? (
          <>
            <a
              href={tautanWa}
              target="_blank"
              rel="noopener noreferrer"
              className={styles["tombol-primary"]}
            >
              <MessageCircle size={18} aria-hidden="true" />
              <span>Hubungi Sales Business</span>
            </a>
            <Link
              href={`/paket?paket=${paket.slug}#estimator`}
              className={styles["tombol-sekunder"]}
            >
              <Calculator size={18} aria-hidden="true" />
              <span>Simulasi di Estimator</span>
            </Link>
          </>
        ) : paket.hargaBulananIdr === null ? (
          <>
            <a
              href={tautanWa}
              target="_blank"
              rel="noopener noreferrer"
              className={styles["tombol-primary"]}
            >
              <MessageCircle size={18} aria-hidden="true" />
              <span>Tanya via WhatsApp</span>
            </a>
            <Link href="/paket" className={styles["tombol-sekunder"]}>
              Lihat Semua Paket Lainnya
            </Link>
          </>
        ) : (
          <>
            <Link
              href={`/daftar?paket=${paket.slug}`}
              className={styles["tombol-primary"]}
            >
              Langganan Sekarang
            </Link>
            <Link
              href={`/paket?paket=${paket.slug}#estimator`}
              className={styles["tombol-sekunder"]}
            >
              <Calculator size={18} aria-hidden="true" />
              <span>Simulasi di Estimator</span>
            </Link>
            <a
              href={tautanWa}
              target="_blank"
              rel="noopener noreferrer"
              className={styles["tombol-wa"]}
            >
              <MessageCircle size={18} aria-hidden="true" />
              <span>Tanya via WhatsApp</span>
            </a>
          </>
        )}
      </div>
    </aside>
  );
}
