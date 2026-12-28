import Link from "next/link";
import { Check, ChevronDown, Gift } from "lucide-react";
import {
  LABEL_KATEGORI_PAKET,
  ambilKecepatanBoosterTampil,
  ambilRincianHargaTampil,
  buatTautanWaPaket,
  formatBenefitPublik,
  formatNamaAddonDariSlug,
  type ModePpn,
  type PaketPublik,
} from "@/lib/katalog/tipe-katalog";
import { formatKecepatan, formatRupiah } from "@/lib/validasi/harga-dan-ppn";
import styles from "./kartu-paket.module.css";
import { CtaWa } from "@/components/whatsapp/cta-wa";

export interface PropsKartuPaket {
  paket: PaketPublik;
  nomorWaSales: string | null;
  modePpn?: ModePpn;
  tampilkanSublabelKategori?: boolean;
  petaNamaAddon?: Record<string, string>;
  lencanaTambahan?: string | null;
  terpilihEstimator?: boolean;
  onPilihEstimator?: (slug: string) => void;
  tautanWaKustom?: string | null;
}

export function KartuPaket({
  paket,
  nomorWaSales,
  modePpn = "termasuk",
  tampilkanSublabelKategori = false,
  petaNamaAddon,
  lencanaTambahan = null,
  terpilihEstimator = false,
  onPilihEstimator,
  tautanWaKustom,
}: PropsKartuPaket) {
  const labelKategori = LABEL_KATEGORI_PAKET[paket.kategori];
  const labelSubTab = paket.subTab ? `${labelKategori} · ${paket.subTab}` : labelKategori;
  const kecepatanTampil = formatKecepatan(paket.kecepatanMbps);
  const namaTampil = paket.nama.replace(new RegExp(`\\s+${paket.kecepatanMbps}$`), "");
  const kecepatanBoosterTampil = ambilKecepatanBoosterTampil(paket);
  const {
    hargaTampil,
    akhiranPeriode,
    labelPpn,
    hargaDasarIdr,
    nominalPpnIdr,
    totalTermasukPpnIdr,
  } = ambilRincianHargaTampil(paket, modePpn);
  const tautanWa = tautanWaKustom || buatTautanWaPaket(paket, modePpn, nomorWaSales);
  const benefitBersih = [...new Set(paket.benefit.map(formatBenefitPublik).filter(Boolean))];
  const benefitUtama = benefitBersih.slice(0, 3);
  const benefitLainnya = benefitBersih.slice(3);
  const persona = paket.idealPerangkat?.trim()
    ? paket.idealPerangkat.trim()
    : /^neo$/i.test(paket.nama.trim())
      ? "pemakaian ringan"
      : null;
  const teksFormula =
    hargaDasarIdr !== null &&
    hargaDasarIdr > 0 &&
    nominalPpnIdr !== null &&
    totalTermasukPpnIdr !== null
      ? `Harga dasar ${formatRupiah(hargaDasarIdr)} + PPN 11% (${formatRupiah(nominalPpnIdr)}) = ${formatRupiah(totalTermasukPpnIdr)}${akhiranPeriode}`
      : null;
  const penjelasanTier =
    paket.subTab === "Galaxy Ultimate" &&
    benefitBersih.some((item) => /vision\+ premium sports/i.test(item))
      ? "Galaxy Ultimate menambah Vision+ Premium Sports dibanding Planet Movie pada kecepatan yang sama."
      : paket.subTab === "Planet Movie" &&
          benefitBersih.some((item) => /premium movies/i.test(item)) &&
          !benefitBersih.some((item) => /premium sports/i.test(item))
        ? "Planet Movie mencakup Vision+ Premium Movies; Vision+ Premium Sports ada di Galaxy Ultimate."
        : /businesspro/i.test(paket.nama) &&
            benefitBersih.some((item) => /ip public static/i.test(item)) &&
            benefitBersih.some((item) => /access point/i.test(item)) &&
            benefitBersih.some((item) => /biaya instalasi/i.test(item))
          ? "BusinessPro untuk kebutuhan IP public static dan access point; bandingkan kecepatan dan biaya instalasi dengan Business reguler sebelum memilih."
          : paket.kategori === "business" &&
              !/businesspro/i.test(paket.nama) &&
              benefitBersih.some((item) => /instalasi gratis/i.test(item))
            ? "Business reguler gratis instalasi pada data paket; bandingkan kecepatan dan biaya instalasi dengan BusinessPro sebelum memilih."
            : null;
  const chipAddonGratis = [
    ...new Set(paket.addonGratis.map((slug) => slug.trim()).filter(Boolean)),
  ];

  return (
    <article
      className={`${styles["kartu-paket"]} ${
        paket.labelUnggulan !== null ? styles["kartu-unggulan"] : ""
      }`}
    >
      <div className={styles["baris-lencana"]}>
        {paket.labelUnggulan || lencanaTambahan ? (
          <span className={styles["lencana-unggulan"]}>
            {paket.labelUnggulan ?? lencanaTambahan}
          </span>
        ) : null}
      </div>

      <div className={styles["kepala-kartu"]}>
        {tampilkanSublabelKategori ? (
          <span className={styles["sublabel-kategori"]}>{labelSubTab}</span>
        ) : null}
        <h3 className={styles["nama-paket"]}>
          {namaTampil} {kecepatanTampil}
          {paket.subTab ? ` · ${paket.subTab}` : ""}
        </h3>
        {persona ? <p className={styles["persona-paket"]}>Cocok untuk {persona}</p> : null}
        {kecepatanBoosterTampil ? (
          <div className={styles["baris-kecepatan"]}>
            <span className={styles["pill-booster"]}>
              Boost {kecepatanBoosterTampil} Mbps, hanya selama promo aktif pelanggan baru
            </span>
          </div>
        ) : null}
      </div>

      <div className={styles["blok-harga"]}>
        {hargaTampil === null ? (
          <>
            <span className={styles["teks-hubungi-sales"]}>{labelPpn}</span>
            <span className={styles["keterangan-harga"]}>Konfirmasi harga terbaru ke Sales</span>
          </>
        ) : (
          <>
            <div className={styles["baris-harga"]}>
              <span className={styles["nilai-harga"]}>{formatRupiah(hargaTampil)}</span>
              <span className={styles["periode-harga"]}>{akhiranPeriode}</span>
            </div>
            <span className={styles["keterangan-harga"]}>{labelPpn}</span>
            {teksFormula ? <span className={styles["formula-harga"]}>{teksFormula}</span> : null}
          </>
        )}
      </div>

      {chipAddonGratis.length > 0 ? (
        <div className={styles["blok-chip-addon"]}>
          <span className={styles["label-chip-addon"]}>Add-on termasuk</span>
          <ul className={styles["daftar-chip-addon"]} aria-label="Add-on gratis termasuk paket">
            {chipAddonGratis.map((slug) => (
              <li key={slug} className={styles["chip-addon"]}>
                <Gift size={14} aria-hidden="true" className={styles["ikon-chip-addon"]} />
                <span>{formatNamaAddonDariSlug(slug, petaNamaAddon)}</span>
                <span className={styles["label-gratis-chip"]}>Gratis</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {benefitUtama.length > 0 ? (
        <ul className={styles["daftar-benefit"]}>
          {benefitUtama.map((item) => (
            <li key={item} className={styles["item-benefit"]}>
              <Check size={16} aria-hidden="true" className={styles["ikon-centang"]} />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {benefitLainnya.length > 0 ? (
        <details className={styles["benefit-lainnya"]}>
          <summary>
            <span>Lihat {benefitLainnya.length} manfaat lainnya</span>
            <ChevronDown size={18} aria-hidden="true" className={styles["ikon-chevron"]} />
          </summary>
          <ul className={styles["daftar-benefit"]}>
            {benefitLainnya.map((item) => (
              <li key={item} className={styles["item-benefit"]}>
                <Check size={16} aria-hidden="true" className={styles["ikon-centang"]} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {penjelasanTier ? <p className={styles["catatan-publik"]}>{penjelasanTier}</p> : null}

      {paket.catatanPublik && !/belum termasuk ppn/i.test(paket.catatanPublik) ? (
        <p className={styles["catatan-publik"]}>{paket.catatanPublik}</p>
      ) : null}

      <div className={styles["blok-aksi"]}>
        {paket.sumberSekunder ? (
          <CtaWa
            href={tautanWa}
            target="_blank"
            rel="noopener noreferrer"
            className={styles["tombol-primary"]}
          >
            Hubungi Sales
          </CtaWa>
        ) : paket.hargaBulananIdr === null ? (
          <CtaWa
            href={tautanWa}
            target="_blank"
            rel="noopener noreferrer"
            className={styles["tombol-outline"]}
          >
            Tanya via WhatsApp
          </CtaWa>
        ) : (
          <CtaWa
            href={tautanWa}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Langganan via WhatsApp paket ${paket.nama}`}
            className={styles["tombol-primary"]}
          >
            Langganan via WhatsApp
          </CtaWa>
        )}

        {onPilihEstimator ? (
          <button
            type="button"
            onClick={() => onPilihEstimator(paket.slug)}
            aria-pressed={terpilihEstimator}
            className={styles["tombol-estimator"]}
          >
            {terpilihEstimator ? "Terpilih di Estimator" : "Hitung di Estimator"}
          </button>
        ) : null}
        <Link
          href={`/paket/${paket.slug}`}
          className={styles["tautan-detail"]}
          aria-label={`Lihat detail paket ${paket.nama} ${kecepatanTampil}${paket.subTab ? ` ${paket.subTab}` : ""}`}
        >
          Lihat Detail Paket
        </Link>
      </div>
    </article>
  );
}
