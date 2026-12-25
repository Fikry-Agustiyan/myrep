import type { Metadata } from "next";
import { metadataSeo } from "@/lib/seo";
import Link from "next/link";
import { ArrowRight, Calculator, Check, MessageCircle } from "lucide-react";
import {
  ambilAddonOttTerbit,
  ambilAddonPerangkatTerbit,
  ambilKontakSalesAktif,
} from "@/lib/katalog/ambil-konten-terbit";
import { CtaWa } from "@/components/whatsapp/cta-wa";
import { buatTautanWa } from "@/lib/whatsapp/buat-tautan-wa";
import type { AddonOttPublik } from "@/lib/katalog/tipe-katalog";
import {
  formatRupiah,
  hitungDiskonPersen,
  hitungHargaDenganPpn,
} from "@/lib/validasi/harga-dan-ppn";
import { GambarResmi } from "@/components/gambar-resmi/gambar-resmi";
import { GAMBAR_OTT_RESMI } from "@/lib/katalog/gambar-resmi";
import styles from "./addon-page.module.css";

const LOGO_ADDON: Record<string, string> = {
  vidio: GAMBAR_OTT_RESMI.vidio,
  visionplus: GAMBAR_OTT_RESMI.visionplus,
  wetv: GAMBAR_OTT_RESMI.wetv,
  bilibili: GAMBAR_OTT_RESMI.bilibili,
  genflix: GAMBAR_OTT_RESMI.genflix,
  myplay: GAMBAR_OTT_RESMI.myplay,
};

function logoAddon(nama: string): string | null {
  const kunci = nama.toLowerCase().replace(/[^a-z]/g, "");
  for (const [merek, gambar] of Object.entries(LOGO_ADDON)) {
    if (kunci.includes(merek)) {
      return gambar;
    }
  }
  return null;
}

interface PropsKartuAddon {
  item: AddonOttPublik & { benefit?: string[] };
  nomorWaSales: string | null;
}

function KartuAddon({ item, nomorWaSales }: PropsKartuAddon) {
  const hargaCoretTampil = item.slug === "myplay" ? null : item.hargaCoretIdr;
  const diskonPersen = hitungDiskonPersen(item.hargaBulananIdr, hargaCoretTampil);
  const totalTermasukPpn = hitungHargaDenganPpn(item.hargaBulananIdr, item.hargaTermasukPpn);
  const totalCoret =
    hargaCoretTampil !== null
      ? hitungHargaDenganPpn(hargaCoretTampil, item.hargaTermasukPpn)
      : null;

  return (
    <article className={styles["kartu-addon"]}>
      {logoAddon(item.nama) ? (
        <GambarResmi
          src={logoAddon(item.nama) as string}
          alt={`Logo ${item.nama}`}
          width={240}
          height={120}
          className={styles["logo-addon"]}
        />
      ) : null}
      <div className={styles["kepala-kartu"]}>
        <h3 className={styles["nama-addon"]}>{item.nama}</h3>
        {diskonPersen !== null ? (
          <span className={styles["badge-diskon"]}>Hemat {diskonPersen}%</span>
        ) : null}
      </div>

      <div className={styles["blok-harga"]}>
        {totalCoret !== null ? (
          <del className={styles["harga-coret"]}>{formatRupiah(totalCoret)}/bulan</del>
        ) : null}
        <div className={styles["baris-harga"]}>
          <span className={styles["nilai-harga"]}>{formatRupiah(totalTermasukPpn)}</span>
          <span className={styles["periode-harga"]}>/bulan</span>
        </div>
        <span className={styles["keterangan-ppn"]}>Total termasuk PPN 11%</span>
        {!item.hargaTermasukPpn ? (
          <span className={styles["formula-harga"]}>
            Harga dasar {formatRupiah(item.hargaBulananIdr)} + PPN 11% (
            {formatRupiah(totalTermasukPpn - item.hargaBulananIdr)}) ={" "}
            {formatRupiah(totalTermasukPpn)}/bulan
          </span>
        ) : null}
      </div>

      {item.benefit && item.benefit.length > 0 ? (
        <ul className={styles["daftar-benefit"]}>
          {item.benefit.map((fitur) => (
            <li key={fitur} className={styles["item-benefit"]}>
              <Check size={16} aria-hidden="true" className={styles["ikon-centang"]} />
              <span>{fitur}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <CtaWa
        href={buatTautanWa(
          nomorWaSales,
          `Halo Sales MyRepublic, saya ingin bertanya tentang add-on ${item.nama} (${formatRupiah(totalTermasukPpn)}/bulan total termasuk PPN 11%).`
        )}
        target="_blank"
        rel="noopener noreferrer"
        className={styles["tombol-primary"]}
      >
        <MessageCircle size={16} aria-hidden="true" />
        <span>Tanya Add-on via WhatsApp</span>
      </CtaWa>
    </article>
  );
}

function KeadaanKosongAddon({
  namaSection,
  nomorWaSales,
}: {
  namaSection: string;
  nomorWaSales: string | null;
}) {
  return (
    <div className={styles["keadaan-kosong"]}>
      <p>Belum ada pilihan {namaSection} yang diterbitkan saat ini.</p>
      <CtaWa
        href={buatTautanWa(
          nomorWaSales,
          `Halo Sales MyRepublic, saya ingin bertanya tentang ${namaSection}.`
        )}
        target="_blank"
        rel="noopener noreferrer"
        className={styles["tombol-primary"]}
      >
        <MessageCircle size={16} aria-hidden="true" />
        <span>Tanya via WhatsApp Sales</span>
      </CtaWa>
    </div>
  );
}

export const metadata: Metadata = {
  ...metadataSeo("/addon", {
    title: "Add-on Perangkat & Streaming OTT | MyRepublic Indonesia",
    description:
      "Lengkapi paket internet MyRepublic dengan tambahan perangkat jaringan dan langganan hiburan OTT.",
  }),
  title: "Add-on Perangkat & Streaming OTT | MyRepublic Indonesia",
  description:
    "Daftar add-on perangkat Wi-Fi Router, Wi-Fi Mesh, IP Public Static V4, Android Entertainment Box, dan add-on streaming OTT Vidio, Vision+, WeTV, Bilibili, Genflix.",
};

export default async function AddonPage() {
  const [daftarPerangkat, daftarOtt, kontakSales] = await Promise.all([
    ambilAddonPerangkatTerbit(),
    ambilAddonOttTerbit(),
    ambilKontakSalesAktif(),
  ]);

  return (
    <div className={styles["halaman-addon"]}>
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
              <li aria-current="page">Add-on</li>
            </ol>
          </nav>
          <h1 className={styles["judul-halaman"]}>Add-on Perangkat & Streaming OTT</h1>
          <p className={styles["deskripsi-halaman"]}>
            Tingkatkan jangkauan Wi-Fi rumah, tambahkan IP Public Static V4, atau lengkapi hiburan
            Anda dengan add-on platform streaming resmi.
          </p>
        </div>
      </header>

      <div className={styles["wadah-konten"]}>
        <section aria-labelledby="judul-addon-perangkat" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-addon-perangkat" className={styles["judul-section"]}>
              Add-on Perangkat ({daftarPerangkat.length} Pilihan)
            </h2>
            <p className={styles["subjudul-section"]}>
              Tambahan perangkat keras dan layanan konektivitas untuk performa jaringan rumah yang
              lebih optimal.
            </p>
          </div>

          {daftarPerangkat.length === 0 ? (
            <KeadaanKosongAddon namaSection="add-on perangkat" nomorWaSales={kontakSales.nomorWa} />
          ) : (
            <div className={styles["grid-addon"]}>
              {daftarPerangkat.map((item) => (
                <KartuAddon key={item.id} item={item} nomorWaSales={kontakSales.nomorWa} />
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="judul-addon-ott" className={styles["section-blok"]}>
          <div className={styles["kepala-section"]}>
            <h2 id="judul-addon-ott" className={styles["judul-section"]}>
              Add-on Streaming OTT ({daftarOtt.length} Pilihan)
            </h2>
            <p className={styles["subjudul-section"]}>
              Tambahkan paket hiburan Vidio, Vision+, WeTV, Bstation / Bilibili, Genflix, dan MyPlay
              ke tagihan bulanan Anda.
            </p>
          </div>

          {daftarOtt.length === 0 ? (
            <KeadaanKosongAddon
              namaSection="add-on streaming OTT"
              nomorWaSales={kontakSales.nomorWa}
            />
          ) : (
            <div className={styles["grid-addon"]}>
              {[...daftarOtt]
                .sort((a, b) => a.hargaBulananIdr - b.hargaBulananIdr)
                .map((item) => (
                  <KartuAddon key={item.id} item={item} nomorWaSales={kontakSales.nomorWa} />
                ))}
            </div>
          )}
        </section>

        <section aria-labelledby="judul-cta-addon" className={styles["panel-cta"]}>
          <div className={styles["blok-teks-cta"]}>
            <h2 id="judul-cta-addon" className={styles["judul-cta"]}>
              Simulasikan Total Tagihan Paket + Add-on
            </h2>
            <p className={styles["deskripsi-cta"]}>
              Cek add-on yang sudah gratis di paket pilihan Anda serta estimasi biaya bulanan
              termasuk PPN 11% di Estimator Tagihan.
            </p>
          </div>

          <div className={styles["baris-tombol-cta"]}>
            <Link href="/paket#estimator" className={styles["tombol-primary"]}>
              <Calculator size={16} aria-hidden="true" />
              <span>Buka Estimator Tagihan</span>
            </Link>
            <Link href="/paket" className={styles["tombol-sekunder"]}>
              <span>Lihat Paket</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
