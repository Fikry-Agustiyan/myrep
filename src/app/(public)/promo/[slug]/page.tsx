import { metadataSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Calendar, MessageCircle } from "lucide-react";
import seedData from "../../../../../data/seed-data.json";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import { LencanaStatusPromo } from "@/components/promo/lencana-status-promo";
import {
  ambilKontakSalesAktif,
  ambilPromoBySlug,
  ambilPromoTerbit,
} from "@/lib/katalog/ambil-konten-terbit";
import { isUrlGambarLangsungValid, isUrlStorageMediaProyek } from "@/lib/validasi/url-dan-formulir";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import styles from "./detail-promo.module.css";
import { CtaWa } from "@/components/whatsapp/cta-wa";

function ambilGambarOpenGraphAman(url: string | null | undefined, alt: string) {
  const bersih = url?.trim();
  if (!bersih) {
    return undefined;
  }
  if (!isUrlGambarLangsungValid(bersih) && !isUrlStorageMediaProyek(bersih)) {
    return undefined;
  }
  return [{ url: bersih, alt }];
}

export async function generateStaticParams() {
  try {
    const daftarPromo = await ambilPromoTerbit();
    if (daftarPromo.length > 0) {
      return daftarPromo.map((item) => ({ slug: item.slug }));
    }
  } catch {
    return seedData.promo
      .filter((item) => item.sudah_terbit === true)
      .map((item) => ({ slug: item.slug }));
  }

  return seedData.promo
    .filter((item) => item.sudah_terbit === true)
    .map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  let promo: Awaited<ReturnType<typeof ambilPromoBySlug>> = null;

  try {
    promo = await ambilPromoBySlug(slug);
  } catch {
    const dariSeed = seedData.promo.find(
      (item) => item.sudah_terbit === true && item.slug === slug
    );
    if (!dariSeed) {
      notFound();
    }

    const images = ambilGambarOpenGraphAman(dariSeed.gambar_url, dariSeed.nama);
    return {
      ...metadataSeo("/promo/" + slug),
      title: `${dariSeed.nama} | Promo MyRepublic Indonesia`,
      description: dariSeed.deskripsi,
      openGraph: {
        title: `${dariSeed.nama} | Promo MyRepublic Indonesia`,
        description: dariSeed.deskripsi,
        locale: "id_ID",
        type: "website",
        ...(images ? { images } : {}),
      },
    };
  }

  if (!promo) {
    notFound();
  }

  const images = ambilGambarOpenGraphAman(promo.gambarUrl, promo.nama);
  return {
    ...metadataSeo("/promo/" + slug),
    title: `${promo.nama} | Promo MyRepublic Indonesia`,
    description: promo.deskripsi,
    openGraph: {
      title: `${promo.nama} | Promo MyRepublic Indonesia`,
      description: promo.deskripsi,
      locale: "id_ID",
      type: "website",
      ...(images ? { images } : {}),
    },
  };
}

async function KontenDetailPromo({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const [promo, semuaPromo, kontakSales] = await Promise.all([
    ambilPromoBySlug(slug),
    ambilPromoTerbit(),
    ambilKontakSalesAktif(),
  ]);

  if (!promo) {
    notFound();
  }

  const promoLainnya = semuaPromo.filter((item) => item.slug !== promo.slug);
  const tautanWaPromo = buatTautanWa(
    kontakSales.nomorWa,
    `Halo Sales MyRepublic, saya ingin bertanya tentang promo "${promo.nama}" (periode: ${promo.periode}).`
  );

  return (
    <div className={styles["halaman-detail"]}>
      <header className={styles["hero-detail"]}>
        <div className={styles["wadah-header"]}>
          <nav aria-label="Breadcrumb">
            <ol className={styles["breadcrumb-daftar"]}>
              <li>
                <Link href="/" className={styles["tautan-breadcrumb"]}>
                  Beranda
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/promo" className={styles["tautan-breadcrumb"]}>
                  Promo
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">{promo.nama}</li>
            </ol>
          </nav>

          <div className={styles["baris-status"]}>
            <span className={styles["badge-promo"]}>Promo Resmi</span>
            <LencanaStatusPromo
              periodeMulai={promo.periodeMulai}
              periodeSelesai={promo.periodeSelesai}
            />
          </div>

          <h1 className={styles["judul-promo"]}>{promo.nama}</h1>

          <p className={styles["periode-hero"]}>
            <Calendar size={18} aria-hidden="true" className={styles["ikon-kalender"]} />
            <span>Periode: {promo.periode}</span>
          </p>
        </div>
      </header>

      <div className={styles["wadah-konten"]}>
        <div className={styles["grid-utama"]}>
          <div className={styles["kolom-utama"]}>
            <GambarKonten
              gambarUrl={promo.gambarUrl}
              alt={promo.nama}
              judul={promo.nama}
              kategori="promo"
              labelKategori="Promo"
              rasio="kartu"
              sizes="(max-width: 640px) 100vw, 768px"
            />

            <section aria-labelledby="judul-deskripsi-promo" className={styles["kartu-rincian"]}>
              <h2 id="judul-deskripsi-promo" className={styles["judul-blok"]}>
                Ketentuan & Ringkasan Promo
              </h2>
              <p className={styles["teks-deskripsi"]}>{promo.deskripsi}</p>
            </section>

            {promo.catatanPublik ? (
              <section
                aria-labelledby="judul-catatan-promo"
                className={styles["blok-catatan-publik"]}
              >
                <h2 id="judul-catatan-promo" className={styles["judul-blok"]}>
                  Informasi Tambahan
                </h2>
                <p className={styles["teks-catatan-publik"]}>{promo.catatanPublik}</p>
              </section>
            ) : null}
          </div>

          <aside className={styles["kolom-aksi"]}>
            <div className={styles["panel-aksi"]}>
              <h2 className={styles["judul-blok"]}>Klaim atau Tanya Promo</h2>
              <p className={styles["deskripsi-aksi"]}>
                Ajukan pendaftaran layanan baru atau konfirmasi ketersediaan promo di alamat Anda
                langsung dengan tim Sales MyRepublic.
              </p>
              <CtaWa
                href={tautanWaPromo}
                target="_blank"
                rel="noopener noreferrer"
                className={styles["tombol-primary"]}
              >
                <span>Langganan via WhatsApp</span>
                <ArrowRight size={16} aria-hidden="true" />
              </CtaWa>
              <CtaWa
                href={tautanWaPromo}
                target="_blank"
                rel="noopener noreferrer"
                className={styles["tombol-outline"]}
              >
                <MessageCircle size={18} aria-hidden="true" />
                <span>Tanya Promo via WhatsApp</span>
              </CtaWa>
            </div>
          </aside>
        </div>

        {promoLainnya.length > 0 ? (
          <section aria-labelledby="judul-promo-lainnya" className={styles["section-lainnya"]}>
            <div className={styles["kepala-lainnya"]}>
              <h2 id="judul-promo-lainnya" className={styles["judul-lainnya"]}>
                Promo Lainnya
              </h2>
              <Link href="/promo" className={styles["tautan-semua"]}>
                <span>Lihat Semua Promo</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>

            <div className={styles["grid-lainnya"]}>
              {promoLainnya.map((item) => (
                <article key={item.id} className={styles["kartu-lainnya"]}>
                  <GambarKonten
                    gambarUrl={item.gambarUrl}
                    alt={item.nama}
                    judul={item.nama}
                    kategori="promo"
                    labelKategori="Promo"
                    rasio="kartu"
                  />
                  <div className={styles["kepala-kartu-lainnya"]}>
                    <h3 className={styles["judul-kartu-lainnya"]}>{item.nama}</h3>
                    <LencanaStatusPromo
                      periodeMulai={item.periodeMulai}
                      periodeSelesai={item.periodeSelesai}
                    />
                  </div>
                  <p className={styles["periode-kartu-lainnya"]}>{item.periode}</p>
                  {item.catatanPublik ? (
                    <p className={styles["teks-catatan-publik"]}>{item.catatanPublik}</p>
                  ) : null}
                  <div className={styles["blok-bawah-kartu"]}>
                    <Link href={`/promo/${item.slug}`} className={styles["tombol-outline"]}>
                      Lihat Detail Promo
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}

export default function DetailPromoPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense
      fallback={
        <div className={styles["memuat-detail"]} role="status" aria-live="polite">
          Memuat detail promo MyRepublic...
        </div>
      }
    >
      <KontenDetailPromo params={params} />
    </Suspense>
  );
}
