import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FaqAccordion } from "@/components/faq/faq-accordion";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import { HeroCekLokasi } from "@/components/hero/hero-cek-lokasi";
import { hitungRingkasanHero } from "@/lib/katalog/ringkasan-hero";
import { CarouselBannerBeranda } from "@/components/banner-beranda/carousel-banner-beranda";
import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import { LencanaStatusPromo } from "@/components/promo/lencana-status-promo";
import { RailOtt } from "@/components/rail/rail-ott";
import {
  ambilChannelOttTerbit,
  ambilBannerBerandaTerbit,
  ambilFaqTerbit,
  ambilKontakSalesAktif,
  ambilPaketTerbit,
  ambilPromoTerbit,
  ambilTotalKotaKabupatenHero,
} from "@/lib/katalog/ambil-konten-terbit";

export default async function BerandaPage() {
  const [
    daftarPaketInternetOnly,
    daftarOtt,
    daftarPromo,
    daftarFaq,
    kontakSales,
    daftarBanner,
    totalKotaKabupatenHero,
  ] = await Promise.all([
    ambilPaketTerbit("internet_only"),
    ambilChannelOttTerbit(),
    ambilPromoTerbit(),
    ambilFaqTerbit(),
    ambilKontakSalesAktif(),
    ambilBannerBerandaTerbit(),
    ambilTotalKotaKabupatenHero(),
  ]);

  const ringkasanHero = hitungRingkasanHero(daftarPaketInternetOnly, totalKotaKabupatenHero);

  const situsUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.myrepublic.co.id";
  const jsonLdOrganisasi = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "MyRepublic Indonesia",
    legalName: "PT Eka Mas Republik",
    telephone: "1500-818",
    email: "info@myrepublic.co.id",
    url: situsUrl,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLdOrganisasi).replace(/</g, "\\u003c"),
        }}
      />

      <HeroCekLokasi kontakSales={kontakSales} ringkasan={ringkasanHero} />

      <CarouselBannerBeranda
        daftarBanner={daftarBanner.map((banner) => ({
          slug: banner.slug,
          judul: banner.judul,
          alt: banner.alt,
          gambar_url: banner.gambarUrl,
          tautan_tujuan: banner.tautanTujuan,
          urutan: banner.urutan,
          sudah_terbit: true,
        }))}
      />

      <section
        aria-labelledby="judul-katalog-beranda"
        className="bg-base-white py-12 text-base-ink lg:py-20"
      >
        <div className="mx-auto flex max-w-[var(--container-max-width)] flex-col gap-6 px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2
                id="judul-katalog-beranda"
                className="font-display text-xl font-bold leading-tight text-base-ink sm:text-2xl"
              >
                Paket Internet Fiber Ultra Cepat
              </h2>
              <p className="text-sm text-placeholder">
                Pilih kecepatan dan harga yang sesuai kebutuhan rumahmu.
              </p>
            </div>
            <Link
              href="/paket"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-rds-primary-200 px-4 py-2 text-sm font-semibold text-rds-primary-200 hover:bg-surface-light-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
            >
              <span>Lihat Semua Paket</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {daftarPaketInternetOnly.map((paket) => (
              <KartuPaket key={paket.id} paket={paket} nomorWaSales={kontakSales.nomorWa} />
            ))}
          </div>
        </div>
      </section>

      <RailOtt daftarOtt={daftarOtt} />

      <section
        aria-labelledby="judul-promo-beranda"
        className="bg-base-white py-12 text-base-ink lg:py-20"
      >
        <div className="mx-auto flex max-w-[var(--container-max-width)] flex-col gap-6 px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2
              id="judul-promo-beranda"
              className="font-display text-xl font-bold leading-tight text-base-ink sm:text-2xl"
            >
              Promo Pilihan
            </h2>
            <Link
              href="/promo"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-rds-primary-200 px-4 py-2 text-sm font-semibold text-rds-primary-200 hover:bg-surface-light-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
            >
              <span>Lihat Semua Promo</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {daftarPromo.map((item) => (
              <article
                key={item.id}
                className="flex flex-col gap-4 rounded-2xl border border-border-light bg-base-white p-6"
              >
                <GambarKonten
                  gambarUrl={item.gambarUrl}
                  alt={item.nama}
                  judul={item.nama}
                  kategori="promo"
                  labelKategori="Promo"
                  rasio="kartu"
                />

                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold leading-snug text-base-ink">
                    {item.nama}
                  </h3>
                  <LencanaStatusPromo
                    periodeMulai={item.periodeMulai}
                    periodeSelesai={item.periodeSelesai}
                  />
                </div>

                <p className="text-sm font-medium text-placeholder">{item.periode}</p>

                {item.catatanPublik ? (
                  <p className="text-sm leading-relaxed text-base-ink">{item.catatanPublik}</p>
                ) : null}

                <div className="mt-auto">
                  <Link
                    href={`/promo/${item.slug}`}
                    className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md bg-rds-primary-200 px-4 py-2 text-sm font-semibold text-base-white hover:bg-rds-primary-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
                  >
                    Lihat Detail Promo
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <FaqAccordion daftarFaq={daftarFaq} />
    </>
  );
}
