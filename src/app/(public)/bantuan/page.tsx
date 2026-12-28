import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Mail, MessageCircle, MessageSquareWarning, Phone, Wifi } from "lucide-react";
import { FaqAccordion } from "@/components/faq/faq-accordion";
import { HeaderHalamanPublik } from "@/components/formulir/elemen-formulir";
import { GambarResmi } from "@/components/gambar-resmi/gambar-resmi";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CtaWa } from "@/components/whatsapp/cta-wa";
import { ambilFaqTerbit, ambilKontakSalesAktif } from "@/lib/katalog/ambil-konten-terbit";
import { DAFTAR_TOPIK_BANTUAN } from "@/lib/katalog/tipe-katalog";
import { metadataSeo } from "@/lib/seo";
import { buatTautanWaUmum } from "@/lib/whatsapp/buat-tautan-wa";

export const metadata: Metadata = metadataSeo("/bantuan", {
  title: "Pusat Bantuan & Layanan Pelanggan | MyRepublic",
  description:
    "Pilih bantuan gangguan dan tagihan atau berlangganan lewat WhatsApp resmi MyRepublic Indonesia, Call Center 1500-818, email info@myrepublic.co.id, dan pertanyaan umum.",
});

const PILIHAN_BANTUAN = [
  {
    lencana: "Sudah Berlangganan",
    judul: "Gangguan / Tagihan",
    deskripsi:
      "Koneksi bermasalah, tagihan tidak sesuai, atau ada kendala instalasi? Sampaikan lewat WhatsApp agar langsung ditindaklanjuti.",
    labelTombol: "Hubungi Bantuan Gangguan / Tagihan",
    pesanWa:
      "Halo MyRepublic, saya pelanggan MyRepublic dan butuh bantuan terkait gangguan/tagihan layanan saya.",
    konteksWa: "Saya pelanggan MyRepublic dan butuh bantuan terkait gangguan/tagihan layanan saya.",
    ikon: MessageSquareWarning,
  },
  {
    lencana: "Baru Mau Pasang",
    judul: "Berlangganan",
    deskripsi:
      "Tanya paket, promo yang berjalan, dan pemasangan baru langsung ke Sales MyRepublic lewat WhatsApp.",
    labelTombol: "Hubungi Sales untuk Berlangganan",
    pesanWa:
      "Halo Sales MyRepublic, saya ingin bertanya dan berlangganan paket internet MyRepublic.",
    konteksWa: "Saya ingin bertanya dan berlangganan paket internet MyRepublic.",
    ikon: Wifi,
  },
] as const;

export default async function BantuanPage() {
  const [daftarFaq, kontakSales] = await Promise.all([ambilFaqTerbit(), ambilKontakSalesAktif()]);

  return (
    <div className="bg-background text-foreground">
      <HeaderHalamanPublik
        labelBreadcrumb="Pusat Bantuan"
        judul="Pusat Bantuan MyRepublic Indonesia"
        deskripsi="Pilih kebutuhan Anda di bawah ini, lalu lanjut lewat saluran resmi MyRepublic."
        varian="gelap"
      />

      <div className="mx-auto flex w-full max-w-[var(--container-max-width)] flex-col gap-12 px-[var(--container-padding-mobile)] py-10 sm:px-[var(--container-padding-desktop)]">
        <section aria-labelledby="judul-pilihan-bantuan" className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h2 id="judul-pilihan-bantuan" className="text-2xl font-bold">
              Bantuan apa yang Anda butuhkan?
            </h2>
            <p className="max-w-[720px] text-sm leading-relaxed text-muted-foreground">
              Dua pilihan ini terhubung ke WhatsApp yang sama. Pesan pembukanya berbeda supaya pesan
              Anda langsung jelas sejak awal.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {PILIHAN_BANTUAN.map((pilihan) => {
              const Ikon = pilihan.ikon;
              return (
                <Card key={pilihan.judul} className="min-w-0 gap-5 py-7">
                  <CardHeader className="gap-3 px-5 sm:px-7">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
                        <Ikon size={24} aria-hidden="true" />
                      </span>
                      <Badge variant="secondary">{pilihan.lencana}</Badge>
                    </div>
                    <CardTitle className="text-[26px] leading-tight">
                      <h3>{pilihan.judul}</h3>
                    </CardTitle>
                    <CardDescription className="text-[15px]">{pilihan.deskripsi}</CardDescription>
                  </CardHeader>
                  <CardFooter className="mt-auto flex-col items-stretch gap-2 px-5 sm:px-7">
                    <Button
                      asChild
                      size="lg"
                      className="h-auto min-h-11 w-full whitespace-normal text-center"
                    >
                      <CtaWa
                        href={buatTautanWaUmum(kontakSales, pilihan.pesanWa, pilihan.konteksWa)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle aria-hidden="true" />
                        <span>{pilihan.labelTombol}</span>
                      </CtaWa>
                    </Button>
                    {pilihan.judul === "Berlangganan" ? (
                      <Button asChild variant="ghost" className="w-full">
                        <Link href="/paket">
                          <span>Lihat Paket Dulu</span>
                          <ArrowRight aria-hidden="true" />
                        </Link>
                      </Button>
                    ) : null}
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="judul-saluran-lain" className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h2 id="judul-saluran-lain" className="text-2xl font-bold">
              Saluran Resmi Lainnya
            </h2>
            <p className="max-w-[720px] text-sm leading-relaxed text-muted-foreground">
              Selain WhatsApp, Anda juga bisa menghubungi Call Center dan email resmi MyRepublic
              Indonesia.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <Phone size={20} aria-hidden="true" className="text-primary" />
                  <CardTitle className="text-lg">
                    <h3>Call Center 24/7</h3>
                  </CardTitle>
                </div>
                <p className="text-[19px] font-bold text-primary tabular-nums">1500-818</p>
                <CardDescription>
                  Layanan telepon resmi 24 jam untuk dukungan teknis, gangguan jaringan, serta
                  pertanyaan akun pelanggan.
                </CardDescription>
              </CardHeader>
              <CardFooter className="mt-auto">
                <Button asChild variant="outline" className="w-full">
                  <a href="tel:1500818">
                    <Phone aria-hidden="true" />
                    <span>Hubungi 1500-818</span>
                  </a>
                </Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2.5">
                  <Mail size={20} aria-hidden="true" className="text-primary" />
                  <CardTitle className="text-lg">
                    <h3>Email Resmi</h3>
                  </CardTitle>
                </div>
                <p className="text-[19px] font-bold break-all text-primary">
                  info@myrepublic.co.id
                </p>
                <CardDescription>
                  Kirim pertanyaan tertulis mengenai layanan, penawaran, maupun kebutuhan informasi
                  pelanggan MyRepublic.
                </CardDescription>
              </CardHeader>
              <CardFooter className="mt-auto">
                <Button asChild variant="outline" className="w-full">
                  <a href="mailto:info@myrepublic.co.id">
                    <Mail aria-hidden="true" />
                    <span>Kirim Email</span>
                  </a>
                </Button>
              </CardFooter>
            </Card>
          </div>
        </section>

        <section aria-labelledby="judul-topik-bantuan" className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h2 id="judul-topik-bantuan" className="text-2xl font-bold">
              Topik Bantuan Pelanggan
            </h2>
            <p className="max-w-[720px] text-sm leading-relaxed text-muted-foreground">
              Enam topik layanan resmi yang mencakup kebutuhan berlangganan, instalasi, hingga
              perangkat dan TV kabel.
            </p>
          </div>
          <ul className="flex flex-wrap gap-2.5">
            {DAFTAR_TOPIK_BANTUAN.map((topik) => (
              <li key={topik}>
                <CtaWa
                  href={buatTautanWaUmum(
                    kontakSales,
                    `Halo MyRepublic, saya butuh bantuan terkait topik ${topik}.`,
                    `Saya butuh bantuan terkait topik ${topik}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center rounded-full bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground hover:bg-[#e9ddf5] hover:text-primary hover:ring-1 hover:ring-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
                >
                  {topik}
                </CtaWa>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="judul-faq-gangguan-tagihan" className="flex flex-col gap-4">
          <h2 id="judul-faq-gangguan-tagihan" className="text-2xl font-bold">
            Pertanyaan Gangguan &amp; Tagihan
          </h2>
          {[
            [
              "Internet mati atau sangat lambat, apa langkah pertama?",
              "Siapkan ID pelanggan dan alamat pemasangan, lalu hubungi bantuan gangguan/tagihan lewat WhatsApp di atas atau telepon Call Center 1500-818 agar koneksi Anda diperiksa dari sisi jaringan. Sampaikan sejak kapan gangguan terjadi dan apakah semua perangkat terdampak.",
            ],
            [
              "Tagihan saya berbeda dari harga paket, kenapa?",
              "Harga besar pada kartu paket sudah termasuk PPN 11%. Selisih dapat berasal dari add-on berbayar, sewa Set Top Box, atau biaya administrasi bila berlaku pada layanan Anda. Minta rincian tagihan lewat bantuan WhatsApp agar tiap komponen dijelaskan.",
            ],
            [
              "Bagaimana cara membayar dan mengecek tagihan?",
              "Tagihan dapat dicek dan dibayar melalui aplikasi MyRep, atau tanyakan kanal pembayaran resmi lewat bantuan WhatsApp dan Call Center 1500-818. Bayar hanya melalui kanal resmi MyRepublic.",
            ],
          ].map(([pertanyaan, jawaban]) => (
            <details
              key={pertanyaan}
              className="rounded-xl border border-border bg-background px-5 py-4"
            >
              <summary className="min-h-11 cursor-pointer font-semibold">{pertanyaan}</summary>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{jawaban}</p>
            </details>
          ))}
        </section>

        <section
          id="aplikasi-myrepublic"
          aria-label="Aplikasi MyRepublic"
          className="flex flex-wrap items-center gap-5 border-t border-border pt-8"
        >
          <GambarResmi
            src="/images/bantuan/maira.webp"
            alt="Maira, asisten virtual MyRepublic"
            width={140}
            height={140}
            className="size-[120px] object-contain"
          />
          <div>
            <h2 className="text-2xl font-bold">Aplikasi MyRepublic</h2>
            <p className="mt-1.5 max-w-[720px] text-sm leading-relaxed text-muted-foreground">
              Kelola layanan dan dapatkan bantuan melalui aplikasi resmi MyRepublic.
            </p>
            <div className="mt-3.5 flex flex-wrap gap-3">
              <a
                href="https://apps.apple.com/id/app/myrep/id6472151365"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Unduh aplikasi MyRep di App Store"
                className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
              >
                <GambarResmi
                  src="/images/badge/app-store.webp"
                  loading="lazy"
                  alt="Lencana App Store aplikasi MyRepublic"
                  width={160}
                  height={48}
                  className="h-[50px] w-[168px] rounded-lg bg-black object-contain p-[3px]"
                />
              </a>
              <a
                href="https://play.google.com/store/apps/details?id=id.net.myrepublic"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Unduh aplikasi MyRep di Google Play"
                className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring-light"
              >
                <GambarResmi
                  src="/images/badge/play-store.webp"
                  loading="lazy"
                  alt="Lencana Google Play Store aplikasi MyRepublic"
                  width={160}
                  height={48}
                  className="h-[50px] w-[168px] rounded-lg bg-black object-contain p-[3px]"
                />
              </a>
            </div>
          </div>
        </section>
      </div>

      <FaqAccordion daftarFaq={daftarFaq.slice(0, 6)} tampilkanTautanSemua />

      <div className="mx-auto w-full max-w-[var(--container-max-width)] px-[var(--container-padding-mobile)] pt-10 pb-24 sm:px-[var(--container-padding-desktop)]">
        <Card className="items-center px-6 text-center">
          <CardContent className="flex flex-col items-center gap-2 px-0">
            <CardTitle className="text-xl">Masih butuh bantuan?</CardTitle>
            <CardDescription>
              Lihat daftar pertanyaan lengkap, atau langsung hubungi WhatsApp resmi MyRepublic.
            </CardDescription>
          </CardContent>
          <CardFooter className="flex flex-wrap justify-center gap-3 px-0">
            <Button asChild variant="outline">
              <Link href="/faq">
                <span>Lihat Semua Pertanyaan</span>
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild>
              <CtaWa
                href={buatTautanWaUmum(
                  kontakSales,
                  "Halo MyRepublic, saya masih butuh bantuan terkait layanan saya.",
                  "Saya masih butuh bantuan terkait layanan saya."
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                <MessageCircle aria-hidden="true" />
                <span>Hubungi WhatsApp Resmi</span>
              </CtaWa>
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
