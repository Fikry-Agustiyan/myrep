"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import {
  LABEL_KATEGORI_PAKET,
  ambilRincianHargaTampil,
  buatTautanWaPaket,
  formatNamaAddonDariSlug,
  formatNamaPaketLengkap,
  type ModePpn,
  type PaketPublik,
} from "@/lib/katalog/cakupan-lokasi";
import { formatKecepatan, formatRupiah } from "@/lib/validasi/harga-dan-ppn";
import styles from "./tabel-perbandingan.module.css";

export interface PropsTabelPerbandingan {
  daftarPaket: PaketPublik[];
  modePpn: ModePpn;
  nomorWaSales: string;
  petaNamaAddon?: Record<string, string>;
  modeTabel?: "kolom" | "baris";
}

function formatIdealPerangkat(paket: PaketPublik): string {
  return (
    paket.idealPerangkat ??
    (paket.maksPerangkat !== null ? `Hingga ${paket.maksPerangkat} perangkat` : "—")
  );
}

function SelKecepatanPaket({ paket }: { paket: PaketPublik }) {
  return (
    <div className={styles["blok-kecepatan"]}>
      <span className={styles["nilai-kecepatan"]}>{formatKecepatan(paket.kecepatanMbps)}</span>
      {paket.kecepatanBoosterMbps ? (
        <span className={styles["pill-booster"]}>
          {paket.kecepatanMbps} {"->"} {paket.kecepatanBoosterMbps} Mbps
        </span>
      ) : null}
    </div>
  );
}

function SelHargaPaket({ paket, modePpn }: { paket: PaketPublik; modePpn: ModePpn }) {
  const { hargaTampil, akhiranPeriode, labelPpn } = ambilRincianHargaTampil(paket, modePpn);

  if (hargaTampil === null) {
    return <span className={styles["teks-hubungi-sales"]}>{labelPpn}</span>;
  }

  return (
    <div className={styles["blok-harga"]}>
      <span className={styles["nilai-harga"]}>
        {formatRupiah(hargaTampil)}
        {akhiranPeriode}
      </span>
      <span className={styles["keterangan-harga"]}>{labelPpn}</span>
    </div>
  );
}

function SelAddonGratisPaket({
  paket,
  petaNamaAddon,
}: {
  paket: PaketPublik;
  petaNamaAddon?: Record<string, string>;
}) {
  if (paket.addonGratis.length === 0) {
    return <span className={styles["teks-kosong"]}>Tidak ada</span>;
  }

  return (
    <div className={styles["daftar-addon"]}>
      {paket.addonGratis.map((slug) => (
        <span key={slug} className={styles["badge-addon"]}>
          {formatNamaAddonDariSlug(slug, petaNamaAddon)}
        </span>
      ))}
    </div>
  );
}

function SelBenefitPaket({
  paket,
  tampilkanCatatan = false,
}: {
  paket: PaketPublik;
  tampilkanCatatan?: boolean;
}) {
  return (
    <div className={styles["blok-benefit-sel"]}>
      <ul className={styles["daftar-benefit"]}>
        {paket.benefit.map((item) => (
          <li key={item} className={styles["item-benefit"]}>
            <Check size={14} aria-hidden="true" className={styles["ikon-centang"]} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
      {tampilkanCatatan && paket.catatanPublik ? (
        <p className={styles["catatan-tabel"]}>{paket.catatanPublik}</p>
      ) : null}
    </div>
  );
}

function SelAksiPaket({
  paket,
  modePpn,
  nomorWaSales,
}: {
  paket: PaketPublik;
  modePpn: ModePpn;
  nomorWaSales: string;
}) {
  const tautanWa = buatTautanWaPaket(paket, modePpn, nomorWaSales);

  return (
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
          className={styles["tombol-primary"]}
        >
          Tanya via WhatsApp
        </a>
      ) : (
        <Link href={`/daftar?paket=${paket.slug}`} className={styles["tombol-primary"]}>
          Langganan Sekarang
        </Link>
      )}

      <Link href={`/paket/${paket.slug}`} className={styles["tombol-outline"]}>
        Lihat Detail Paket
      </Link>
    </div>
  );
}

export function TabelPerbandingan({
  daftarPaket,
  modePpn,
  nomorWaSales,
  petaNamaAddon,
  modeTabel = "kolom",
}: PropsTabelPerbandingan) {
  const [hanyaPerbedaan, setHanyaPerbedaan] = useState(false);

  if (daftarPaket.length === 0) {
    return (
      <div className={styles["keadaan-kosong"]}>
        Pilih minimal 1 paket dari katalog untuk melihat perbandingan.
      </div>
    );
  }

  const adaCatatanPublik = daftarPaket.some((paket) => paket.catatanPublik !== null);

  if (modeTabel === "baris") {
    return (
      <div
        tabIndex={0}
        role="region"
        aria-label="Tabel perbandingan paket, geser horizontal untuk melihat kolom lain"
        className={styles["pembungkus-tabel"]}
      >
        <table className={`${styles["tabel"]} ${styles["tabel-baris"]}`}>
          <caption className="sr-only">
            Tabel perbandingan spesifikasi dan harga paket MyRepublic per kategori
          </caption>
          <thead>
            <tr>
              <th scope="col" className={styles["kolom-atribut-header"]}>
                Paket
              </th>
              <th scope="col" className={styles["kolom-baris-header"]}>
                Kecepatan
              </th>
              <th scope="col" className={styles["kolom-baris-header"]}>
                Harga
              </th>
              <th scope="col" className={styles["kolom-baris-header"]}>
                Perangkat Ideal
              </th>
              <th scope="col" className={styles["kolom-baris-header"]}>
                Add-on Gratis
              </th>
              <th
                scope="col"
                className={`${styles["kolom-baris-header"]} ${styles["kolom-baris-benefit"]}`}
              >
                Benefit
              </th>
              <th scope="col" className={styles["kolom-baris-header"]}>
                Aksi
              </th>
            </tr>
          </thead>
          <tbody>
            {daftarPaket.map((paket) => (
              <tr key={paket.id}>
                <th scope="row" className={styles["kolom-atribut"]}>
                  <div className={styles["sel-nama-paket"]}>
                    <Link href={`/paket/${paket.slug}`} className={styles["tautan-nama-paket"]}>
                      {formatNamaPaketLengkap(paket)}
                    </Link>
                    {paket.labelUnggulan ? (
                      <span className={styles["badge-unggulan-tabel"]}>{paket.labelUnggulan}</span>
                    ) : null}
                  </div>
                </th>
                <td className={styles["sel-nilai"]}>
                  <SelKecepatanPaket paket={paket} />
                </td>
                <td className={styles["sel-nilai"]}>
                  <SelHargaPaket paket={paket} modePpn={modePpn} />
                </td>
                <td className={styles["sel-nilai"]}>{formatIdealPerangkat(paket)}</td>
                <td className={styles["sel-nilai"]}>
                  <SelAddonGratisPaket paket={paket} petaNamaAddon={petaNamaAddon} />
                </td>
                <td className={styles["sel-nilai"]}>
                  <SelBenefitPaket paket={paket} tampilkanCatatan />
                </td>
                <td className={styles["sel-nilai"]}>
                  <SelAksiPaket paket={paket} modePpn={modePpn} nomorWaSales={nomorWaSales} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const barisAtribut: Array<{
    label: string;
    kunci: (paket: PaketPublik) => string;
    sel: (paket: PaketPublik) => ReactNode;
  }> = [
    {
      label: "Segmen",
      kunci: (paket) => (paket.kategori === "business" ? "Business" : "Residensial"),
      sel: (paket) => (
        <span
          className={
            paket.kategori === "business"
              ? styles["badge-segmen-business"]
              : styles["badge-segmen-residensial"]
          }
        >
          {paket.kategori === "business" ? "Business" : "Residensial"}
        </span>
      ),
    },
    {
      label: "Kategori & Sub-Tab",
      kunci: (paket) =>
        paket.subTab
          ? `${LABEL_KATEGORI_PAKET[paket.kategori]} · ${paket.subTab}`
          : LABEL_KATEGORI_PAKET[paket.kategori],
      sel: (paket) =>
        paket.subTab
          ? `${LABEL_KATEGORI_PAKET[paket.kategori]} · ${paket.subTab}`
          : LABEL_KATEGORI_PAKET[paket.kategori],
    },
    {
      label: "Kecepatan",
      kunci: (paket) =>
        `${paket.kecepatanMbps}|${paket.kecepatanBoosterMbps ? paket.kecepatanBoosterMbps : ""}`,
      sel: (paket) => <SelKecepatanPaket paket={paket} />,
    },
    {
      label: "Harga",
      kunci: (paket) => {
        const { hargaTampil, akhiranPeriode, labelPpn } = ambilRincianHargaTampil(paket, modePpn);
        return `${hargaTampil ?? ""}|${akhiranPeriode}|${labelPpn}`;
      },
      sel: (paket) => <SelHargaPaket paket={paket} modePpn={modePpn} />,
    },
    {
      label: "Ideal Perangkat",
      kunci: formatIdealPerangkat,
      sel: formatIdealPerangkat,
    },
    {
      label: "Add-on Gratis",
      kunci: (paket) => [...paket.addonGratis].sort().join("|"),
      sel: (paket) => <SelAddonGratisPaket paket={paket} petaNamaAddon={petaNamaAddon} />,
    },
    {
      label: "Benefit",
      kunci: (paket) => paket.benefit.join("\n"),
      sel: (paket) => <SelBenefitPaket paket={paket} />,
    },
    ...(adaCatatanPublik
      ? [
          {
            label: "Catatan",
            kunci: (paket: PaketPublik) => paket.catatanPublik ?? "—",
            sel: (paket: PaketPublik) =>
              paket.catatanPublik ?? <span className={styles["teks-kosong"]}>—</span>,
          },
        ]
      : []),
  ];

  const barisBerbeda = barisAtribut.filter(
    (baris) => new Set(daftarPaket.map((paket) => baris.kunci(paket))).size > 1
  );
  const cukupPaket = daftarPaket.length >= 2;
  const filterAktif = hanyaPerbedaan && cukupPaket;
  const barisTampil = filterAktif ? barisBerbeda : barisAtribut;

  return (
    <>
      <div className={styles["bilah-perbedaan"]}>
        <label className={styles["toggle-perbedaan"]}>
          <input
            type="checkbox"
            checked={filterAktif}
            disabled={!cukupPaket}
            onChange={(event) => setHanyaPerbedaan(event.target.checked)}
            className={styles["kotak-toggle-perbedaan"]}
          />
          Hanya perbedaan
        </label>
        <p aria-live="polite" className={styles["keterangan-perbedaan"]}>
          {cukupPaket
            ? `${barisBerbeda.length} dari ${barisAtribut.length} atribut berbeda`
            : "Pilih minimal 2 paket untuk melihat perbedaan."}
        </p>
      </div>
      {filterAktif && barisBerbeda.length === 0 ? (
        <p role="status" className={styles["pesan-sama"]}>
          Tidak ada perbedaan atribut antara paket terpilih.
        </p>
      ) : null}
      <div
        tabIndex={0}
        role="region"
        aria-label="Tabel perbandingan paket terpilih, geser horizontal untuk melihat paket lain"
        className={styles["pembungkus-tabel"]}
      >
        <table className={styles["tabel"]}>
          <caption className="sr-only">
            Tabel perbandingan spesifikasi dan harga paket MyRepublic
          </caption>
          <thead>
            <tr>
              <th scope="col" className={styles["kolom-atribut-header"]}>
                Atribut
              </th>
              {daftarPaket.map((paket) => (
                <th key={paket.id} scope="col" className={styles["kolom-paket-header"]}>
                  {formatNamaPaketLengkap(paket)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {barisTampil.map((baris) => (
              <tr key={baris.label}>
                <th scope="row" className={styles["kolom-atribut"]}>
                  {baris.label}
                </th>
                {daftarPaket.map((paket) => (
                  <td key={paket.id} className={styles["sel-nilai"]}>
                    {baris.sel(paket)}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row" className={styles["kolom-atribut"]}>
                Aksi
              </th>
              {daftarPaket.map((paket) => (
                <td key={paket.id} className={styles["sel-nilai"]}>
                  <SelAksiPaket paket={paket} modePpn={modePpn} nomorWaSales={nomorWaSales} />
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
