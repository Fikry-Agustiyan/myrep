import Link from "next/link";
import { ArrowUp, Mail, Phone } from "lucide-react";
import { LogoMyRepublic } from "@/components/header-publik/logo-myrepublic";
import styles from "./footer-publik.module.css";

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
    judul: "Hiburan & Add On",
    tautan: [
      { label: "Combo TV", href: "/paket?kategori=internet_tv" },
      { label: "MyGamer", href: "/mygamer" },
      { label: "MyRepublic Air", href: "/air" },
      { label: "Add On", href: "/addon" },
      { label: "Channel TV & OTT", href: "/channel-ott" },
    ],
  },
  {
    judul: "Layanan & Jangkauan",
    tautan: [
      { label: "Promo", href: "/promo" },
      { label: "Cek Lokasi", href: "/cek-lokasi" },
      { label: "Speed Test", href: "/speed-test" },
      { label: "Cabang", href: "/cabang" },
      { label: "Berita", href: "/berita" },
      { label: "Daftar Berlangganan", href: "/daftar" },
    ],
  },
  {
    judul: "Bantuan & Informasi",
    tautan: [
      { label: "Pengaduan 24/7", href: "/pengaduan" },
      { label: "Bantuan", href: "/bantuan" },
      { label: "FAQ", href: "/faq" },
      { label: "Tentang Kami", href: "/tentang-kami" },
      { label: "Kebijakan Privasi", href: "/kebijakan-privasi" },
    ],
  },
];

export function FooterPublik() {
  return (
    <footer id="footer-publik" className={styles["footer-publik"]}>
      <div className={styles["wadah-dalam"]}>
        <div className={styles["blok-brand"]}>
          <LogoMyRepublic />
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
            MyRepublic Indonesia — Layanan internet fiber untuk rumah dan bisnis.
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
