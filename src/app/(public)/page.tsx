import Link from "next/link";
import { ArrowRight, Gamepad2, MessageCircle, MonitorPlay, Percent, Tv, Wifi } from "lucide-react";
import { CarouselBannerBeranda } from "@/components/banner-beranda/carousel-banner-beranda";
import { FaqStatis } from "@/components/faq/faq-statis";
import { KartuPaket } from "@/components/kartu-paket/kartu-paket";
import { KartuPromo } from "@/components/kartu-promo/kartu-promo";
import { StripPenghargaan } from "@/components/penghargaan/strip-penghargaan";
import { GeserRail } from "@/components/rail/geser-rail";
import { RailChannel } from "@/components/rail/rail-channel";
import { RailOtt } from "@/components/rail/rail-ott";
import {
  ambilBannerBerandaTerbit,
  ambilChannelOttTerbit,
  ambilChannelTvTerbit,
  ambilFaqTerbit,
  ambilKontakSalesAktif,
  ambilPaketTerbit,
  ambilPromoTerbit,
  ambilTanggalHariIniTerbit,
} from "@/lib/katalog/ambil-konten-terbit";
import { pilihPaketUnggulanBeranda } from "@/lib/katalog/tipe-katalog";
import { buatTautanWaUmum } from "@/lib/whatsapp/buat-tautan-wa";
import { isPromoTayangPublik, urutkanPromoCalonDulu } from "@/lib/validasi/promo";
import { CtaWa } from "@/components/whatsapp/cta-wa";
import { formatRupiah, hitungHargaDenganPpn } from "@/lib/validasi/harga-dan-ppn";

const SHORTCUT = [
  { label: "Internet", href: "/paket", Ikon: Wifi },
  { label: "Internet + Streaming", href: "/paket?kategori=internet_streaming", Ikon: MonitorPlay },
  { label: "Internet + TV", href: "/paket?kategori=internet_tv", Ikon: Tv },
  { label: "Gamer", href: "/mygamer", Ikon: Gamepad2 },
  { label: "Promo", href: "/promo", Ikon: Percent },
];

export default async function BerandaPage() {
  const [
    daftarPaket,
    daftarPromo,
    daftarOtt,
    daftarChannel,
    daftarFaq,
    kontakSales,
    daftarBanner,
    hariIni,
  ] = await Promise.all([
    ambilPaketTerbit("internet_only"),
    ambilPromoTerbit(),
    ambilChannelOttTerbit(),
    ambilChannelTvTerbit(),
    ambilFaqTerbit(),
    ambilKontakSalesAktif(),
    ambilBannerBerandaTerbit(),
    ambilTanggalHariIniTerbit(),
  ]);
  const promoBerjalan = urutkanPromoCalonDulu(daftarPromo).filter((promo) =>
    isPromoTayangPublik(promo.periodeMulai, promo.periodeSelesai, hariIni)
  );
  const hargaMulai = daftarPaket
    .filter(
      (paket) =>
        paket.hargaBulananIdr !== null &&
        paket.kategori !== "business" &&
        paket.kategori !== "myrepublic_air"
    )
    .map((paket) => hitungHargaDenganPpn(paket.hargaBulananIdr as number, paket.hargaTermasukPpn))
    .sort((a, b) => a - b)[0];
  const tautanWaHero = buatTautanWaUmum(
    kontakSales,
    "Halo Sales MyRepublic, saya ingin berlangganan internet fiber MyRepublic. Mohon info paket dan ketersediaan di alamat saya.",
    "Saya ingin berlangganan internet fiber MyRepublic."
  );
  const tautanKetersediaan = buatTautanWaUmum(
    kontakSales,
    "Halo Sales MyRepublic, saya ingin menanyakan ketersediaan layanan MyRepublic.",
    "Saya ingin menanyakan ketersediaan layanan MyRepublic."
  );

  return (
    <>
      <div className="mx-auto flex max-w-[var(--container-max-width)] flex-col items-center gap-3 px-4 pt-6 text-center sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:text-left">
        <div className="flex flex-col items-center gap-3 lg:items-start">
          <h1 className="max-w-3xl text-balance text-2xl font-bold leading-tight text-base-ink sm:text-3xl">
            Internet Fiber MyRepublic untuk Rumah dan Hiburan
          </h1>
          <p className="max-w-2xl text-sm text-placeholder sm:text-base">
            {hargaMulai
              ? `Paket rumah mulai ${formatRupiah(hargaMulai)}/bulan termasuk PPN 11%, `
              : ""}
            internet UNLIMITED tanpa FUP dan ONT/modem termasuk paket rumah unggulan.
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-center gap-3">
          <CtaWa
            href={tautanWaHero}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-rds-primary-200 px-5 py-3 text-sm font-semibold text-base-white hover:bg-[#522178] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
          >
            <MessageCircle size={16} aria-hidden="true" />
            <span>Berlangganan via WhatsApp</span>
          </CtaWa>
          <Link
            href="/paket"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-rds-primary-200 px-5 py-3 text-sm font-semibold text-rds-primary-200 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
          >
            <span>Lihat Harga Paket</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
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
          className="mx-auto grid max-w-[var(--container-max-width)] grid-cols-2 gap-3 px-4 pb-10 pt-4 sm:grid-cols-3 sm:px-6 lg:grid-cols-5"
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
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-rds-primary-200 px-4 py-2 text-sm font-semibold text-rds-primary-200 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
            >
              <span>Lihat Semua Paket</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {daftarPaket.length === 0 ? (
            <p
              role="status"
              className="rounded-2xl border border-border-light bg-surface-light-muted p-6 text-sm text-placeholder"
            >
              Belum ada paket unggulan yang diterbitkan saat ini. Tanyakan pilihan paket ke Sales
              MyRepublic melalui WhatsApp.
            </p>
          ) : null}
          <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pilihPaketUnggulanBeranda(daftarPaket).map((paket) => (
              <KartuPaket key={paket.id} paket={paket} nomorWaSales={kontakSales.nomorWa} />
            ))}
          </div>
        </div>
      </section>

      {promoBerjalan.length > 0 ? (
        <section
          aria-labelledby="judul-promo-beranda"
          className="bg-surface-light-muted py-12 lg:py-16"
        >
          <div className="mx-auto flex max-w-[var(--container-max-width)] flex-col gap-6 px-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2
                  id="judul-promo-beranda"
                  className="text-xl font-bold text-base-ink sm:text-2xl"
                >
                  Promo
                </h2>
                <p className="mt-1 text-sm text-placeholder">
                  Penawaran yang sedang berjalan untuk pelanggan MyRepublic.
                </p>
              </div>
              <Link
                href="/promo"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-rds-primary-200 bg-base-white px-4 py-2 text-sm font-semibold text-rds-primary-200 hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
              >
                <span>Lihat Semua Promo</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <GeserRail
              label="Daftar promo"
              labelKiri="Geser daftar promo ke kiri"
              labelKanan="Geser daftar promo ke kanan"
            >
              {promoBerjalan.map((promo) => (
                <div
                  key={promo.id}
                  className="flex shrink-0 basis-[85%] snap-start sm:basis-[calc((100%-16px)/2.2)] lg:basis-[calc((100%-32px)/3)] [&>article]:w-full"
                >
                  <KartuPromo promo={promo} nomorWaSales={kontakSales.nomorWa} />
                </div>
              ))}
            </GeserRail>
          </div>
        </section>
      ) : null}

      <RailOtt daftarOtt={daftarOtt} />

      <RailChannel daftarChannel={daftarChannel} />

      <StripPenghargaan />

      <FaqStatis daftarFaq={daftarFaq.slice(0, 6)} />

      <section
        aria-labelledby="judul-ketersediaan"
        className="tunda-render bg-rds-primary-200 py-12 lg:py-16"
      >
        <div className="mx-auto flex max-w-[var(--container-max-width)] flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <div>
            <h2 id="judul-ketersediaan" className="text-xl font-bold text-base-white sm:text-2xl">
              Ketersediaan Layanan
            </h2>
            <p className="mt-1 text-sm text-rds-ocean-700">
              Tanyakan langsung ke Sales MyRepublic melalui WhatsApp.
            </p>
          </div>
          <CtaWa
            href={tautanKetersediaan}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center rounded-md bg-base-white px-5 py-3 text-sm font-semibold text-rds-primary-200 hover:bg-[#e9ddf5] hover:text-[#522178] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-base-white"
          >
            Tanyakan ketersediaan via WhatsApp
          </CtaWa>
        </div>
      </section>
    </>
  );
}
