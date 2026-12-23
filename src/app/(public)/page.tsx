import Link from "next/link";
import { ArrowRight, Briefcase, Gamepad2, MonitorPlay, Percent, Tv, Wifi } from "lucide-react";
import { CarouselBannerBeranda } from "@/components/banner-beranda/carousel-banner-beranda";
import { FaqAccordion } from "@/components/faq/faq-accordion";
import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import { DirektoriChannelTv } from "@/components/channel/direktori-channel-tv";
import { RailOtt } from "@/components/rail/rail-ott";
import {
  ambilBannerBerandaTerbit,
  ambilChannelOttTerbit,
  ambilChannelTvTerbit,
  ambilFaqTerbit,
  ambilKontakSalesAktif,
  ambilPaketTerbit,
} from "@/lib/katalog/ambil-konten-terbit";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import { CtaWa } from "@/components/whatsapp/cta-wa";

const SHORTCUT = [
  { label: "Internet", href: "/paket", Ikon: Wifi },
  { label: "Internet + Streaming", href: "/paket?kategori=internet_streaming", Ikon: MonitorPlay },
  { label: "Internet + TV", href: "/paket?kategori=internet_tv", Ikon: Tv },
  { label: "Gamer", href: "/mygamer", Ikon: Gamepad2 },
  { label: "Promo", href: "/promo", Ikon: Percent },
];

export default async function BerandaPage() {
  const [daftarPaket, daftarOtt, daftarChannel, daftarFaq, kontakSales, daftarBanner] =
    await Promise.all([
      ambilPaketTerbit("internet_only"),
      ambilChannelOttTerbit(),
      ambilChannelTvTerbit(),
      ambilFaqTerbit(),
      ambilKontakSalesAktif(),
      ambilBannerBerandaTerbit(),
    ]);
  const tautanKetersediaan = buatTautanWa(
    kontakSales.nomorWa,
    "Halo Sales MyRepublic, saya ingin menanyakan ketersediaan layanan MyRepublic."
  );
  const tautanBisnis = buatTautanWa(
    kontakSales.nomorWa,
    "Halo Sales MyRepublic, saya ingin bertanya mengenai paket Business."
  );

  return (
    <>
      <section aria-label="Promo dan layanan MyRepublic" className="bg-base-white">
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
        <nav
          aria-label="Pintasan layanan"
          className="mx-auto grid max-w-[var(--container-max-width)] grid-cols-2 gap-3 px-4 pb-10 sm:grid-cols-3 sm:px-6 lg:grid-cols-5"
        >
          {SHORTCUT.map(({ label, href, Ikon }) => (
            <Link
              key={href}
              href={href}
              className="flex min-h-[44px] items-center gap-3 rounded-lg border border-border-light bg-base-white px-4 py-3 text-sm font-semibold text-base-ink hover:border-rds-primary-200 hover:text-rds-primary-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
            >
              <Ikon size={20} aria-hidden="true" className="shrink-0 text-rds-primary-200" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </section>

      <section aria-labelledby="judul-ketersediaan" className="bg-surface-light-muted py-10">
        <div className="mx-auto flex max-w-[var(--container-max-width)] flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <div>
            <h2 id="judul-ketersediaan" className="text-xl font-bold text-base-ink sm:text-2xl">
              Ketersediaan Layanan
            </h2>
            <p className="mt-1 text-sm text-placeholder">
              Tanyakan langsung ke Sales MyRepublic melalui WhatsApp.
            </p>
          </div>
          <CtaWa
            href={tautanKetersediaan}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center rounded-md bg-rds-primary-200 px-5 py-3 text-sm font-semibold text-base-white hover:bg-rds-primary-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
          >
            Tanyakan ketersediaan via WhatsApp
          </CtaWa>
        </div>
      </section>

      <section aria-labelledby="judul-paket-beranda" className="bg-base-white py-12 lg:py-16">
        <div className="mx-auto flex max-w-[var(--container-max-width)] flex-col gap-6 px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 id="judul-paket-beranda" className="text-xl font-bold text-base-ink sm:text-2xl">
                Paket Rumah Unggulan
              </h2>
              <p className="mt-1 text-sm text-placeholder">
                Kecepatan dasar dan harga yang jelas sebelum berlangganan.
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {daftarPaket.slice(0, 3).map((paket) => (
              <KartuPaket key={paket.id} paket={paket} nomorWaSales={kontakSales.nomorWa} />
            ))}
          </div>
        </div>
      </section>

      <RailOtt daftarOtt={daftarOtt} />

      <section aria-labelledby="judul-channel-beranda" className="bg-base-white py-12 lg:py-16">
        <div className="mx-auto flex max-w-[var(--container-max-width)] flex-col gap-6 px-4 sm:px-6">
          <div>
            <h2 id="judul-channel-beranda" className="text-xl font-bold text-base-ink sm:text-2xl">
              {daftarChannel.length} Channel TV
            </h2>
            <p className="mt-1 text-sm text-placeholder">
              Seluruh channel TV MyRepublic, dari film, olahraga, hiburan, sampai anak.
            </p>
          </div>
          <DirektoriChannelTv daftarChannel={daftarChannel} />
        </div>
      </section>

      <section aria-labelledby="judul-bisnis-beranda" className="bg-surface-light-muted py-12">
        <div className="mx-auto flex max-w-[var(--container-max-width)] flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-start gap-4">
            <Briefcase size={28} aria-hidden="true" className="mt-1 text-rds-primary-200" />
            <div>
              <h2 id="judul-bisnis-beranda" className="text-xl font-bold text-base-ink sm:text-2xl">
                MyRepublic Business
              </h2>
              <p className="mt-1 max-w-xl text-sm text-placeholder">
                Paket internet untuk kantor dan usaha dengan pilihan kecepatan sesuai kebutuhan.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/bisnis"
              className="inline-flex min-h-[44px] items-center rounded-md border border-rds-primary-200 px-5 py-3 text-sm font-semibold text-rds-primary-200 hover:bg-base-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
            >
              Lihat Paket Business
            </Link>
            <CtaWa
              href={tautanBisnis}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center rounded-md bg-rds-primary-200 px-5 py-3 text-sm font-semibold text-base-white hover:bg-rds-primary-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
            >
              Hubungi Sales
            </CtaWa>
          </div>
        </div>
      </section>

      <FaqAccordion daftarFaq={daftarFaq.slice(0, 6)} />
    </>
  );
}
