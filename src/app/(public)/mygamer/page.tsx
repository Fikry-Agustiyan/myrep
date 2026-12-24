import type { Metadata } from "next";
import { metadataSeo } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight, Gamepad2, MessageCircle, ShieldCheck, Zap } from "lucide-react";
import { GambarKonten } from "@/components/gambar-konten/gambar-konten";
import { DaftarPaketDenganPpn } from "@/components/paket/daftar-paket-dengan-ppn";
import {
  ambilKontakSalesAktif,
  ambilPaketTerbit,
  ambilTestimoniTerbit,
} from "@/lib/katalog/ambil-konten-terbit";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import styles from "./mygamer-page.module.css";
import { CtaWa } from "@/components/whatsapp/cta-wa";

export const metadata: Metadata = {
  ...metadataSeo("/mygamer"),
  title: "MyGamer — Internet Gaming Ultra-Low Latency & IP Public Static | MyRepublic Indonesia",
  description:
    "Paket internet khusus gamer MyRepublic dengan Ultra-Low Latency, IP Public Static, No FUP, dan pilihan kecepatan Silver 250 Mbps hingga Platinum 1 Gbps.",
  openGraph: {
    title: "MyGamer — Internet Gaming Ultra-Low Latency & IP Public Static | MyRepublic Indonesia",
    description:
      "Pilihan paket Silver, Gold, Diamond, dan Platinum dari MyGamer dengan testimoni gamer console, mobile, dan PC.",
    locale: "id_ID",
    type: "website",
  },
};

function buatInisialNama(nama: string): string {
  const kata = nama.trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) {
    return "MG";
  }
  if (kata.length === 1) {
    return kata[0].slice(0, 2).toUpperCase();
  }
  return `${kata[0][0] ?? ""}${kata[1][0] ?? ""}`.toUpperCase();
}

export default async function MyGamerPage() {
  const [daftarPaketMyGamer, daftarTestimoni, kontakSales] = await Promise.all([
    ambilPaketTerbit("mygamer"),
    ambilTestimoniTerbit(),
    ambilKontakSalesAktif(),
  ]);

  const testimoniMyGamer = daftarTestimoni.filter((item) => item.kategori === "mygamer");
  const daftarTestimoniTampil = testimoniMyGamer.length > 0 ? testimoniMyGamer : daftarTestimoni;

  const tautanWaMyGamer = buatTautanWa(
    kontakSales.nomorWa,
    "Halo Sales MyRepublic, saya tertarik dengan paket MyGamer untuk kebutuhan gaming."
  );

  return (
    <div className={styles["halaman-mygamer"]}>
      <header className={styles["header-halaman"]}>
        <div className={styles["wadah-header"]}>
          <nav aria-label="Breadcrumb">
            <ol className={styles["breadcrumb-daftar"]}>
              <li>
                <Link href="/" className={styles["tautan-breadcrumb"]}>
                  Beranda
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page">MyGamer</li>
            </ol>
          </nav>

          <span className={styles["lencana-hero"]}>
            <Gamepad2 size={15} aria-hidden="true" />
            <span>Koneksi Khusus Gamer</span>
          </span>

          <h1 className={styles["judul-halaman"]}>
            MyGamer — Ultra-Low Latency & IP Public Static
          </h1>
          <p className={styles["deskripsi-halaman"]}>
            Dirancang khusus untuk gamer console, mobile, maupun PC dengan routing stabil, tanpa
            FUP, serta dukungan IP Public Static langsung dalam paket.
          </p>

          <div className={styles["baris-keunggulan"]}>
            <span className={styles["pill-keunggulan"]}>
              <Zap size={14} aria-hidden="true" />
              <span>Ultra-Low Latency</span>
            </span>
            <span className={styles["pill-keunggulan"]}>
              <ShieldCheck size={14} aria-hidden="true" />
              <span>IP Public Static</span>
            </span>
            <span className={styles["pill-keunggulan"]}>
              <span>No FUP · Unlimited</span>
            </span>
          </div>

          <div className={styles["baris-cta-hero"]}>
            <CtaWa
              href={tautanWaMyGamer}
              target="_blank"
              rel="noopener noreferrer"
              className={styles["tombol-hero-primary"]}
            >
              <span>Langganan via WhatsApp</span>
              <ArrowRight size={16} aria-hidden="true" />
            </CtaWa>
            <CtaWa
              href={tautanWaMyGamer}
              target="_blank"
              rel="noopener noreferrer"
              className={styles["tombol-hero-sekunder"]}
            >
              <MessageCircle size={16} aria-hidden="true" />
              <span>Tanya Sales via WhatsApp</span>
            </CtaWa>
          </div>
        </div>
      </header>

      <div className={styles["wadah-konten"]}>
        <section aria-labelledby="judul-paket-mygamer" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-paket-mygamer" className={styles["judul-section"]}>
              Pilihan Paket MyGamer
            </h2>
            <p className={styles["subjudul-section"]}>
              Lihat paket Silver, Gold, Diamond, dan Platinum dengan harga besar total termasuk PPN
              11% dan rincian harga dasar + PPN di tiap kartu.
            </p>
          </div>

          <DaftarPaketDenganPpn
            daftarPaket={daftarPaketMyGamer}
            nomorWaSales={kontakSales.nomorWa}
          />
        </section>

        <section aria-labelledby="judul-testimoni-mygamer" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-testimoni-mygamer" className={styles["judul-section"]}>
              Kata Para Gamer Pengguna MyRepublic
            </h2>
            <p className={styles["subjudul-section"]}>
              Pengalaman bermain game di console, smartphone, dan PC dengan jaringan MyGamer.
            </p>
          </div>

          <div className={styles["grid-testimoni"]}>
            {daftarTestimoniTampil.map((item) => (
              <article key={item.id} className={styles["kartu-testimoni"]}>
                {item.gambarUrl ? (
                  <GambarKonten
                    gambarUrl={item.gambarUrl}
                    alt={item.nama}
                    judul={item.nama}
                    kategori="testimoni"
                    labelKategori={item.segmen}
                    rasio="kartu"
                  />
                ) : null}

                <div className={styles["kepala-testimoni"]}>
                  <span className={styles["avatar-inisial"]} aria-hidden="true">
                    {buatInisialNama(item.nama)}
                  </span>
                  <div className={styles["identitas-testimoni"]}>
                    <h3 className={styles["nama-testimoni"]}>{item.nama}</h3>
                    <span className={styles["segmen-testimoni"]}>{item.segmen}</span>
                  </div>
                </div>

                <blockquote className={styles["teks-testimoni"]}>
                  &ldquo;{item.teks}&rdquo;
                </blockquote>
              </article>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
