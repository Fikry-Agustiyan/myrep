import { metadataSeo } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowRight, Calendar, MessageCircle } from "lucide-react";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import { DaftarPromo } from "@/components/promo/daftar-promo";
import { LencanaStatusPromo } from "@/components/promo/lencana-status-promo";
import {
  ambilKontakSalesAktif,
  ambilPromoBySlug,
  ambilPromoTerbit,
  ambilTanggalHariIniTerbit,
} from "@/lib/katalog/ambil-konten-terbit";
import { isUrlGambarLangsungValid, isUrlStorageMediaProyek } from "@/lib/validasi/url-dan-formulir";
import { buatTautanWaPromo } from "@/lib/katalog/tipe-katalog";
import { ambilStatusPromo, buatBarisKelayakanPromo } from "@/lib/validasi/promo";
import { buatTautanWaUmum } from "@/lib/whatsapp/buat-tautan-wa";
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
    return daftarPromo.map((item) => ({ slug: item.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const promo = await ambilPromoBySlug(slug);

  if (!promo) {
    notFound();
  }

  const images = ambilGambarOpenGraphAman(promo.gambarUrl, promo.nama);
  const berakhir =
    ambilStatusPromo(
      promo.periodeMulai,
      promo.periodeSelesai,
      await ambilTanggalHariIniTerbit()
    ) === "berakhir";
  return metadataSeo("/promo/" + slug, {
    title: berakhir
      ? `${promo.nama} (Berakhir) | Promo MyRepublic`
      : `${promo.nama} | Promo MyRepublic`,
    description: berakhir ? `Promo ini sudah berakhir. ${promo.deskripsi}` : promo.deskripsi,
    images,
    noindex: berakhir,
  });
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
  const tanggalHariIni = await ambilTanggalHariIniTerbit();
  const statusPromo = ambilStatusPromo(promo.periodeMulai, promo.periodeSelesai, tanggalHariIni);
  const promoBerakhir = statusPromo === "berakhir";
  const promoBelumDimulai = statusPromo === "belum_dimulai";
  const periodeKosong = !promo.periodeMulai && !promo.periodeSelesai;
  const tautanWaPromo = buatTautanWaPromo(promo, kontakSales.nomorWa);
  const tautanWaPromoTerbaru = buatTautanWaUmum(
    kontakSales,
    "Halo Sales MyRepublic, saya ingin bertanya tentang promo terbaru yang sedang berlaku.",
    "Saya ingin bertanya tentang promo terbaru yang sedang berlaku."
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
            {promo.gambarUrl ? (
              <GambarKonten
                gambarUrl={promo.gambarUrl}
                alt={`Gambar promo ${promo.nama}`}
                judul={promo.nama}
                kategori="promo"
                labelKategori="Promo"
                rasio="kartu"
                prioritas
                sizes="(max-width: 640px) 100vw, 768px"
                kualitas={60}
              />
            ) : null}

            <section aria-labelledby="judul-deskripsi-promo" className={styles["kartu-rincian"]}>
              <h2 id="judul-deskripsi-promo" className={styles["judul-blok"]}>
                Ringkasan Promo
              </h2>
              <p className={styles["teks-deskripsi"]}>{promo.deskripsi}</p>
              <p className={styles["teks-deskripsi"]}>
                Kelayakan dan syarat utama: {buatBarisKelayakanPromo(promo)}
              </p>
              {buatBarisKelayakanPromo(promo) === "Syarat lengkap dikonfirmasi Sales." ? (
                <p className={styles["teks-deskripsi"]}>
                  Syarat lengkap promo (kelayakan, ketentuan PPN, dan kontrak) belum tercantum di
                  halaman ini. Konfirmasi syaratnya ke Sales sebelum berlangganan.
                </p>
              ) : null}
            </section>

            {promo.catatanPublik && promo.catatanPublik.trim() !== promo.deskripsi.trim() ? (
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
              <h2 className={styles["judul-blok"]}>
                {promoBerakhir
                  ? "Promo Ini Sudah Berakhir"
                  : promoBelumDimulai
                    ? "Promo Belum Dimulai"
                    : periodeKosong
                      ? "Periode Belum Tercantum"
                      : "Ambil Promo Ini"}
              </h2>
              <p className={styles["deskripsi-aksi"]}>
                {promoBerakhir
                  ? "Periode promo ini sudah lewat. Tanyakan promo terbaru yang sedang berlaku langsung dengan tim Sales MyRepublic."
                  : promoBelumDimulai
                    ? `Promo ini belum dimulai dan baru dapat diambil mulai ${promo.periode}. Tanyakan promo terbaru yang sedang berlaku langsung dengan tim Sales MyRepublic.`
                    : periodeKosong
                      ? "Periode promo ini belum tercantum. Konfirmasi ketersediaan dan syaratnya ke Sales sebelum berlangganan."
                      : "Klaim promo ini atau konfirmasi ketersediaannya di alamat Anda langsung dengan tim Sales MyRepublic."}
              </p>
              {promoBerakhir || promoBelumDimulai ? (
                <>
                  {promoBelumDimulai ? (
                    <span className={styles["tombol-primary"]} aria-disabled="true">
                      <span>Belum Dimulai</span>
                    </span>
                  ) : null}
                  <CtaWa
                    href={tautanWaPromoTerbaru}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={
                      promoBelumDimulai ? styles["tombol-outline"] : styles["tombol-primary"]
                    }
                  >
                    <MessageCircle size={18} aria-hidden="true" />
                    <span>Tanya Promo Terbaru via WhatsApp</span>
                  </CtaWa>
                </>
              ) : (
                <>
                  <CtaWa
                    href={tautanWaPromo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles["tombol-primary"]}
                    aria-label={`Ambil promo ${promo.nama} via WhatsApp`}
                  >
                    <MessageCircle size={18} aria-hidden="true" />
                    <span>{periodeKosong ? "Konfirmasi ke Sales" : "Ambil promo"}</span>
                  </CtaWa>
                  <CtaWa
                    href={tautanWaPromo}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles["tombol-outline"]}
                  >
                    <span>Tanya Promo via WhatsApp</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </CtaWa>
                </>
              )}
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

            <DaftarPromo
              daftarPromo={promoLainnya}
              nomorWaSales={kontakSales.nomorWa}
              tanggalHariIni={tanggalHariIni}
            />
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
