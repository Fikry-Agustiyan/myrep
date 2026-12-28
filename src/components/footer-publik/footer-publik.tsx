import Link from "next/link";
import { ArrowUp, Mail, MessageCircle, Phone } from "lucide-react";
import { buatTautanWaUmum, formatNomorWaLokal } from "@/lib/whatsapp/buat-tautan-wa";
import { GambarResmi } from "@/components/gambar-resmi/gambar-resmi";
import { LogoMyRepublic } from "@/components/header-publik/logo-myrepublic";
import styles from "./footer-publik.module.css";
import { CtaWa } from "@/components/whatsapp/cta-wa";

const KOLOM_NAVIGASI = [
  {
    judul: "Paket & Segmen",
    tautan: [
      { label: "Residensial", href: "/paket?segmen=residensial" },
      { label: "Apartemen", href: "/paket?segmen=apartemen" },
      { label: "Bisnis", href: "/bisnis" },
      { label: "Internet Fiber", href: "/paket" },
      { label: "Internet + Streaming", href: "/paket?kategori=internet_streaming" },
    ],
  },
  {
    judul: "Hiburan & Add-on",
    tautan: [
      { label: "Combo TV", href: "/paket?kategori=internet_tv" },
      { label: "MyGamer", href: "/mygamer" },
      { label: "MyRepublic Air", href: "/air" },
      { label: "Add-on", href: "/addon" },
      { label: "Channel TV & OTT", href: "/channel-ott" },
    ],
  },
  {
    judul: "Promo & Layanan",
    tautan: [
      { label: "Promo", href: "/promo" },
      { label: "Paket Rumah", href: "/paket" },
      { label: "Business", href: "/bisnis" },
    ],
  },
  {
    judul: "Bantuan & Informasi",
    tautan: [
      { label: "Bantuan", href: "/bantuan" },
      { label: "FAQ", href: "/faq" },
      { label: "Tentang Kami", href: "/tentang-kami" },
      { label: "Kebijakan Privasi", href: "/kebijakan-privasi" },
    ],
  },
];

export function FooterPublik({
  nomorWaSales,
  namaKontak,
  pesanPembukaUmum,
}: {
  nomorWaSales: string | null;
  namaKontak?: string | null;
  pesanPembukaUmum?: string | null;
}) {
  return (
    <footer id="footer-publik" className={styles["footer-publik"]}>
      <div className={styles["wadah-dalam"]}>
        <div className={styles["blok-brand"]}>
          <span className={styles["plakat-logo"]}>
            <LogoMyRepublic loading="lazy" />
          </span>
          <p className={styles["nama-perusahaan"]}>PT Eka Mas Republik</p>
          <div className={styles["daftar-kontak"]}>
            <a
              href="tel:1500818"
              aria-label="Telepon Call Center 1500-818"
              className={styles["tautan-kontak"]}
            >
              <Phone size={16} aria-hidden="true" />
              <span>Call Center 1500-818</span>
            </a>
            <CtaWa
              href={buatTautanWaUmum(
                { nomorWa: nomorWaSales, namaKontak, pesanPembukaUmum },
                "Halo Sales MyRepublic, saya ingin bertanya mengenai layanan MyRepublic."
              )}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`WhatsApp ${formatNomorWaLokal(nomorWaSales)} ${namaKontak?.trim() || "Sales"}`}
              className={styles["tautan-kontak"]}
            >
              <MessageCircle size={16} aria-hidden="true" />
              <span>WhatsApp {formatNomorWaLokal(nomorWaSales)}</span>
            </CtaWa>
            <a
              href="mailto:info@myrepublic.co.id"
              aria-label="Email info@myrepublic.co.id"
              className={styles["tautan-kontak"]}
            >
              <Mail size={16} aria-hidden="true" />
              <span>info@myrepublic.co.id</span>
            </a>
          </div>
        </div>

        <div className={styles["blok-aplikasi"]}>
          <div className={styles["daftar-badge"]}>
            <a
              href="https://apps.apple.com/id/app/myrep/id6472151365"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Unduh aplikasi MyRep di App Store"
            >
              <GambarResmi
                src="/images/badge/app-store.webp"
                loading="lazy"
                alt="Lencana App Store aplikasi MyRepublic"
                width={160}
                height={48}
                className={styles["badge-toko"]}
              />
            </a>
            <a
              href="https://play.google.com/store/apps/details?id=id.net.myrepublic"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Unduh aplikasi MyRep di Google Play"
            >
              <GambarResmi
                src="/images/badge/play-store.webp"
                loading="lazy"
                alt="Lencana Google Play Store aplikasi MyRepublic"
                width={160}
                height={48}
                className={styles["badge-toko"]}
              />
            </a>
          </div>
          <ul className={styles["daftar-sosial"]} aria-label="Media sosial MyRepublic">
            {(
              [
                ["Facebook", "/images/sosial/facebook.svg", null],
                [
                  "Instagram",
                  "/images/sosial/instagram.svg",
                  "https://www.instagram.com/myrepublicindonesia",
                ],
                ["X", "/images/sosial/x-twitter.svg", null],
                ["YouTube", "/images/sosial/youtube.svg", null],
                ["LinkedIn", "/images/sosial/linkedin.svg", null],
                ["Telegram", "/images/sosial/telegram.svg", "https://t.me/myrepublicidbot"],
                ["TikTok", "/images/sosial/tiktok.svg", null],
              ] as const
            )
              .filter(([, , href]) => href !== null)
              .map(([nama, src, href]) => (
                <li key={nama}>
                  <a
                    href={href ?? undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`MyRepublic di ${nama}`}
                    className={styles["tautan-sosial"]}
                  >
                    <GambarResmi
                      src={src}
                      alt=""
                      width={28}
                      height={28}
                      className={styles["ikon-sosial"]}
                    />
                  </a>
                </li>
              ))}
          </ul>
        </div>

        <nav aria-label="Navigasi Footer" className={styles["grid-kolom"]}>
          {KOLOM_NAVIGASI.map((kolom) => (
            <div key={kolom.judul} className={styles["kolom"]}>
              <h2 className={styles["judul-kolom"]}>{kolom.judul}</h2>
              <ul className={styles["daftar-tautan"]}>
                {kolom.tautan.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className={styles["tautan-footer"]}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className={styles["baris-bawah"]}>
          <p className={styles["catatan-bawah"]}>
            © 2026 PT Eka Mas Republik. MyRepublic Indonesia — Layanan internet fiber untuk rumah
            dan bisnis.
          </p>
          <a href="#konten-utama" className={styles["tautan-ke-atas"]}>
            <ArrowUp size={16} aria-hidden="true" />
            <span>Kembali ke Atas</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
