import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Check, Gift } from "lucide-react";
import seedData from "../../../../../data/seed-data.json";
import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import { DetailPaketAksi } from "@/components/paket/detail-paket-aksi";
import {
  ambilAddonOttTerbit,
  ambilAddonPerangkatTerbit,
  ambilKontakSalesAktif,
  ambilPaketBySlug,
  ambilPaketTerbit,
} from "@/lib/katalog/ambil-konten-terbit";
import {
  LABEL_KATEGORI_PAKET,
  buatPetaNamaAddon,
  formatNamaAddonDariSlug,
  formatNamaPaketLengkap,
  type KategoriPaket,
  type PaketPublik,
} from "@/lib/katalog/cakupan-lokasi";
import { formatKecepatan } from "@/lib/validasi/harga-dan-ppn";
import styles from "./detail-paket.module.css";

function pilihPaketTerkait(
  semuaPaket: readonly PaketPublik[],
  paketSaatIni: PaketPublik
): PaketPublik[] {
  const kandidat = semuaPaket.filter(
    (item) =>
      item.kategori === paketSaatIni.kategori && item.slug !== paketSaatIni.slug
  );

  if (paketSaatIni.subTab) {
    const samaSubTab = kandidat.filter(
      (item) => item.subTab === paketSaatIni.subTab
    );
    const bedaSubTab = kandidat.filter(
      (item) => item.subTab !== paketSaatIni.subTab
    );
    return [...samaSubTab, ...bedaSubTab].slice(0, 3);
  }

  return kandidat.slice(0, 3);
}

export async function generateStaticParams() {
  try {
    const daftarPaket = await ambilPaketTerbit();
    if (daftarPaket.length > 0) {
      return daftarPaket.map((item) => ({ slug: item.slug }));
    }
  } catch {
    return seedData.paket
      .filter((item) => item.sudah_terbit === true)
      .map((item) => ({ slug: item.slug }));
  }

  return seedData.paket
    .filter((item) => item.sudah_terbit === true)
    .map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  try {
    const paket = await ambilPaketBySlug(slug);
    if (!paket) {
      return {
        title: "Paket Tidak Ditemukan | MyRepublic Indonesia",
      };
    }

    const namaLengkap = formatNamaPaketLengkap(paket);
    const kecepatanTeks = formatKecepatan(paket.kecepatanMbps);
    return {
      title: `${namaLengkap} (${kecepatanTeks}) | MyRepublic Indonesia`,
      description: `Detail spesifikasi, kecepatan ${kecepatanTeks}, add-on gratis, dan estimasi tagihan PPN 11% untuk paket ${namaLengkap} MyRepublic Indonesia.`,
      openGraph: {
        title: `${namaLengkap} (${kecepatanTeks}) | MyRepublic Indonesia`,
        description: `Paket ${namaLengkap} dengan kecepatan ${kecepatanTeks} dari MyRepublic Indonesia.`,
        locale: "id_ID",
        type: "website",
      },
    };
  } catch {
    const dariSeed = seedData.paket.find(
      (item) => item.sudah_terbit === true && item.slug === slug
    );
    if (!dariSeed) {
      return {
        title: "Paket Tidak Ditemukan | MyRepublic Indonesia",
      };
    }
    const subTabSeed =
      "sub_tab" in dariSeed && typeof dariSeed.sub_tab === "string"
        ? dariSeed.sub_tab
        : null;
    const namaLengkap = formatNamaPaketLengkap({
      nama: dariSeed.nama,
      kategori: dariSeed.kategori as KategoriPaket,
      subTab: subTabSeed,
    });
    const kecepatanTeks = formatKecepatan(dariSeed.kecepatan_mbps);
    return {
      title: `${namaLengkap} (${kecepatanTeks}) | MyRepublic Indonesia`,
      description: `Detail paket ${namaLengkap} dengan kecepatan ${kecepatanTeks} dari MyRepublic Indonesia.`,
    };
  }
}

async function KontenDetailPaket({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [
    paket,
    kontakSales,
    semuaPaket,
    daftarAddonPerangkat,
    daftarAddonOtt,
  ] = await Promise.all([
    ambilPaketBySlug(slug),
    ambilKontakSalesAktif(),
    ambilPaketTerbit(),
    ambilAddonPerangkatTerbit(),
    ambilAddonOttTerbit(),
  ]);

  if (!paket) {
    notFound();
  }

  const petaNamaAddon = buatPetaNamaAddon(daftarAddonPerangkat, daftarAddonOtt);

  const namaLengkap = formatNamaPaketLengkap(paket);
  const labelKategori = LABEL_KATEGORI_PAKET[paket.kategori];
  const isBusiness = paket.kategori === "business";
  const kecepatanTeks = formatKecepatan(paket.kecepatanMbps);
  const teksIdealPerangkat =
    paket.idealPerangkat ??
    (paket.maksPerangkat !== null
      ? `Hingga ${paket.maksPerangkat} perangkat`
      : "Sesuai kebutuhan");
  const paketTerkait = pilihPaketTerkait(semuaPaket, paket);

  return (
    <div className={styles["halaman-detail"]}>
      <header className={styles["hero-detail"]}>
        <div className={styles["wadah-dalam"]}>
          <nav aria-label="Breadcrumb">
            <ol className={styles["breadcrumb-daftar"]}>
              <li>
                <Link href="/" className={styles["tautan-breadcrumb"]}>
                  Beranda
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/paket" className={styles["tautan-breadcrumb"]}>
                  Paket
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">{namaLengkap}</li>
            </ol>
          </nav>

          <div className={styles["baris-badge"]}>
            <span
              className={
                isBusiness
                  ? styles["badge-segmen-business"]
                  : styles["badge-segmen-residensial"]
              }
            >
              {isBusiness ? "Business" : "Residensial"}
            </span>
            <span className={styles["badge-kategori"]}>{labelKategori}</span>
            {paket.subTab ? (
              <span className={styles["badge-kategori"]}>{paket.subTab}</span>
            ) : null}
            {paket.labelUnggulan ? (
              <span className={styles["badge-unggulan"]}>
                {paket.labelUnggulan}
              </span>
            ) : null}
          </div>

          <h1 className={styles["judul-paket"]}>{namaLengkap}</h1>

          <div className={styles["baris-kecepatan"]}>
            <span className={styles["nilai-kecepatan"]}>{kecepatanTeks}</span>
            {paket.kecepatanBoosterMbps ? (
              <span className={styles["pill-booster"]}>
                Booster {paket.kecepatanMbps} {"->"} {paket.kecepatanBoosterMbps}{" "}
                Mbps
              </span>
            ) : null}
          </div>
        </div>
      </header>

      <div className={styles["wadah-konten"]}>
        <div className={styles["grid-utama"]}>
          <div className={styles["kolom-informasi"]}>
            <section
              aria-labelledby="judul-spesifikasi"
              className={styles["kartu-info"]}
            >
              <h2 id="judul-spesifikasi" className={styles["judul-blok"]}>
                Ringkasan Spesifikasi
              </h2>
              <div className={styles["grid-spesifikasi"]}>
                <div className={styles["item-spesifikasi"]}>
                  <span className={styles["label-spesifikasi"]}>Kecepatan</span>
                  <span className={styles["nilai-spesifikasi"]}>
                    {kecepatanTeks}
                    {paket.kecepatanBoosterMbps
                      ? ` (Booster ke ${paket.kecepatanBoosterMbps} Mbps)`
                      : ""}
                  </span>
                </div>
                <div className={styles["item-spesifikasi"]}>
                  <span className={styles["label-spesifikasi"]}>
                    Ideal Perangkat
                  </span>
                  <span className={styles["nilai-spesifikasi"]}>
                    {teksIdealPerangkat}
                  </span>
                </div>
                <div className={styles["item-spesifikasi"]}>
                  <span className={styles["label-spesifikasi"]}>Segmen</span>
                  <span className={styles["nilai-spesifikasi"]}>
                    {isBusiness ? "Business" : "Residensial"}
                  </span>
                </div>
                <div className={styles["item-spesifikasi"]}>
                  <span className={styles["label-spesifikasi"]}>Kategori</span>
                  <span className={styles["nilai-spesifikasi"]}>
                    {paket.subTab
                      ? `${labelKategori} · ${paket.subTab}`
                      : labelKategori}
                  </span>
                </div>
              </div>
            </section>

            <section
              aria-labelledby="judul-addon-gratis"
              className={styles["kartu-info"]}
            >
              <h2 id="judul-addon-gratis" className={styles["judul-blok"]}>
                Add-on Gratis Termasuk Paket
              </h2>
              {paket.addonGratis.length > 0 ? (
                <div className={styles["daftar-addon"]}>
                  {paket.addonGratis.map((slugAddon) => (
                    <span key={slugAddon} className={styles["badge-addon-gratis"]}>
                      <Gift size={14} aria-hidden="true" />
                      <span>
                        {formatNamaAddonDariSlug(slugAddon, petaNamaAddon)}
                      </span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className={styles["teks-muted"]}>
                  Tidak ada add-on tambahan otomatis pada paket ini. Anda dapat
                  menambahkan perangkat atau layanan streaming OTT melalui
                  Estimator Tagihan.
                </p>
              )}
            </section>

            <section
              aria-labelledby="judul-benefit-paket"
              className={styles["kartu-info"]}
            >
              <h2 id="judul-benefit-paket" className={styles["judul-blok"]}>
                Benefit & Keunggulan Paket
              </h2>
              <ul className={styles["daftar-benefit"]}>
                {paket.benefit.map((item) => (
                  <li key={item} className={styles["item-benefit"]}>
                    <Check
                      size={18}
                      aria-hidden="true"
                      className={styles["ikon-centang"]}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            {paket.catatanPublik ? (
              <section
                aria-labelledby="judul-catatan-publik"
                className={styles["blok-catatan-publik"]}
              >
                <h2 id="judul-catatan-publik" className={styles["judul-blok"]}>
                  Catatan Penting
                </h2>
                <p className={styles["teks-catatan-publik"]}>
                  {paket.catatanPublik}
                </p>
              </section>
            ) : null}
          </div>

          <div className={styles["kolom-aksi"]}>
            <DetailPaketAksi paket={paket} nomorWaSales={kontakSales.nomorWa} />
          </div>
        </div>

        {paketTerkait.length > 0 ? (
          <section
            aria-labelledby="judul-paket-terkait"
            className={styles["section-terkait"]}
          >
            <div className={styles["kepala-terkait"]}>
              <h2 id="judul-paket-terkait" className={styles["judul-terkait"]}>
                Paket {labelKategori} Lainnya
              </h2>
              <Link
                href={`/paket?kategori=${paket.kategori}`}
                className={styles["tautan-semua"]}
              >
                <span>Lihat Semua {labelKategori}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            <div className={styles["grid-terkait"]}>
              {paketTerkait.map((item) => (
                <KartuPaket
                  key={item.id}
                  paket={item}
                  nomorWaSales={kontakSales.nomorWa}
                  tampilkanSublabelKategori
                />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}

export default function DetailPaketPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className={styles["memuat-detail"]} role="status" aria-live="polite">
          Memuat detail paket MyRepublic...
        </div>
      }
    >
      <KontenDetailPaket params={params} />
    </Suspense>
  );
}
