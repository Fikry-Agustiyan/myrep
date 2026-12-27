import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { and, asc, eq, sql } from "drizzle-orm";
import {
  addonOtt,
  addonPerangkat,
  bannerBeranda,
  channelOtt,
  channelTv,
  faq,
  kontakSales,
  paket,
  promo,
  testimoni,
} from "@/db/schema";
import { getDb } from "@/lib/drizzle";
import {
  gambarChannelResmi,
  gambarOttResmi,
  gambarPromoPublik,
  isBannerBerandaDicabut,
  pilihGambarUrl,
} from "./gambar-resmi";
import {
  ambilTanggalHariIniJakarta,
  bersihkanPromoPublik,
  isPromoAktif,
  isPromoTayangPublik,
  urutkanPromoPublik,
} from "@/lib/validasi/promo";
import { ambilRuteDinamisBanner, isTautanTujuanBannerValid } from "@/lib/validasi/url-dan-formulir";
import {
  type AddonOttPublik,
  type AddonPerangkatPublik,
  type BannerBerandaPublik,
  type ChannelOttPublik,
  type ChannelTvPublik,
  isBannerBerandaTayang,
  type FaqPublik,
  type KategoriPaket,
  type KontakSalesPublik,
  type PaketPublik,
  type PromoPublik,
  type TestimoniPublik,
} from "./tipe-katalog";

const kolomPaketPublik = {
  id: paket.id,
  slug: paket.slug,
  nama: paket.nama,
  kategori: paket.kategori,
  subTab: paket.subTab,
  kecepatanMbps: paket.kecepatanMbps,
  kecepatanBoosterMbps: paket.kecepatanBoosterMbps,
  hargaBulananIdr: paket.hargaBulananIdr,
  hargaTermasukPpn: paket.hargaTermasukPpn,
  hargaCoretIdr: paket.hargaCoretIdr,
  idealPerangkat: paket.idealPerangkat,
  maksPerangkat: paket.maksPerangkat,
  addonGratis: paket.addonGratis,
  labelUnggulan: paket.labelUnggulan,
  benefit: paket.benefit,
  catatanPublik: paket.catatanPublik,
  sudahTerbit: paket.sudahTerbit,
  sumberSekunder: paket.sumberSekunder,
};

const kolomPromoPublik = {
  id: promo.id,
  slug: promo.slug,
  nama: promo.nama,
  periode: promo.periode,
  periodeMulai: promo.periodeMulai,
  periodeSelesai: promo.periodeSelesai,
  catatanPublik: promo.catatanPublik,
  deskripsi: promo.deskripsi,
  gambarUrl: promo.gambarUrl,
};

export async function ambilPaketTerbit(kategori?: KategoriPaket): Promise<PaketPublik[]> {
  "use cache";
  cacheTag("paket");
  cacheLife("hours");

  const kondisi = kategori
    ? and(eq(paket.sudahTerbit, true), eq(paket.kategori, kategori))
    : eq(paket.sudahTerbit, true);

  return getDb()
    .select(kolomPaketPublik)
    .from(paket)
    .where(kondisi)
    .orderBy(
      sql`CASE ${paket.kategori}
        WHEN 'internet_only' THEN 0
        WHEN 'internet_streaming' THEN 1
        WHEN 'internet_tv' THEN 2
        WHEN 'mygamer' THEN 3
        WHEN 'myrepublic_air' THEN 4
        WHEN 'business' THEN 5
        ELSE 6
      END`,
      asc(paket.kecepatanMbps),
      sql`${paket.hargaBulananIdr} IS NULL ASC`,
      asc(paket.hargaBulananIdr),
      asc(paket.nama)
    );
}

export async function ambilPaketBySlug(slug: string): Promise<PaketPublik | null> {
  "use cache";
  cacheTag("paket");
  cacheLife("hours");

  const [baris] = await getDb()
    .select(kolomPaketPublik)
    .from(paket)
    .where(and(eq(paket.sudahTerbit, true), eq(paket.slug, slug)))
    .limit(1);

  return baris ?? null;
}

export async function ambilTanggalHariIniTerbit(): Promise<string> {
  "use cache";
  cacheTag("promo");
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  return ambilTanggalHariIniJakarta();
}

async function ambilPromoTerbitTersimpan(hariIniJakarta: string): Promise<PromoPublik[]> {
  "use cache";
  cacheTag("promo");
  cacheLife("hours");

  const daftarPromo = await getDb()
    .select(kolomPromoPublik)
    .from(promo)
    .where(eq(promo.sudahTerbit, true));
  return urutkanPromoPublik(
    daftarPromo.map((promo) =>
      bersihkanPromoPublik({
        ...promo,
        gambarUrl: gambarPromoPublik(promo.slug, promo.nama, promo.gambarUrl),
      })
    ),
    hariIniJakarta
  );
}

export async function ambilPromoTerbit(): Promise<PromoPublik[]> {
  "use cache";
  cacheTag("promo");
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  return ambilPromoTerbitTersimpan(ambilTanggalHariIniJakarta());
}

export async function ambilPromoBySlug(slug: string): Promise<PromoPublik | null> {
  "use cache";
  cacheTag("promo");
  cacheLife("hours");

  const [baris] = await getDb()
    .select(kolomPromoPublik)
    .from(promo)
    .where(and(eq(promo.sudahTerbit, true), eq(promo.slug, slug)))
    .limit(1);

  return baris
    ? bersihkanPromoPublik({
        ...baris,
        gambarUrl: gambarPromoPublik(baris.slug, baris.nama, baris.gambarUrl),
      })
    : null;
}

async function ambilBannerBerandaTerbitTersimpan(
  hariIniJakarta: string
): Promise<BannerBerandaPublik[]> {
  "use cache";
  cacheTag("banner", "promo", "paket");
  cacheLife("hours");

  const db = getDb();
  const [daftarBanner, daftarPromoTerbit, daftarPaketTerbit] = await Promise.all([
    db
      .select({
        id: bannerBeranda.id,
        slug: bannerBeranda.slug,
        judul: bannerBeranda.judul,
        alt: bannerBeranda.alt,
        gambarUrl: bannerBeranda.gambarUrl,
        tautanTujuan: bannerBeranda.tautanTujuan,
        urutan: bannerBeranda.urutan,
        tampilMulai: bannerBeranda.tampilMulai,
        tampilSelesai: bannerBeranda.tampilSelesai,
      })
      .from(bannerBeranda)
      .where(eq(bannerBeranda.sudahTerbit, true))
      .orderBy(asc(bannerBeranda.urutan), asc(bannerBeranda.slug)),
    db
      .select({
        slug: promo.slug,
        periodeMulai: promo.periodeMulai,
        periodeSelesai: promo.periodeSelesai,
      })
      .from(promo)
      .where(eq(promo.sudahTerbit, true)),
    db.select({ slug: paket.slug }).from(paket).where(eq(paket.sudahTerbit, true)),
  ]);
  const slugPromoTerbit = new Set(
    daftarPromoTerbit
      .filter((item) => isPromoTayangPublik(item.periodeMulai, item.periodeSelesai, hariIniJakarta))
      .map((item) => item.slug)
  );
  const slugPaketTerbit = new Set(daftarPaketTerbit.map((item) => item.slug));

  return daftarBanner.filter((banner) => {
    if (!isBannerBerandaTayang(banner.tampilMulai, banner.tampilSelesai, hariIniJakarta)) {
      return false;
    }
    if (isBannerBerandaDicabut(banner)) {
      return false;
    }
    if (!isTautanTujuanBannerValid(banner.tautanTujuan)) {
      return false;
    }
    const ruteDinamis = ambilRuteDinamisBanner(banner.tautanTujuan);
    if (!ruteDinamis) {
      return true;
    }
    return ruteDinamis.jenis === "promo"
      ? slugPromoTerbit.has(ruteDinamis.slug)
      : slugPaketTerbit.has(ruteDinamis.slug);
  });
}

async function ambilBannerBerandaTerbitSegar(): Promise<BannerBerandaPublik[]> {
  "use cache";
  cacheTag("banner", "promo", "paket");
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  return ambilBannerBerandaTerbitTersimpan(ambilTanggalHariIniJakarta());
}

export async function ambilBannerBerandaTerbit(): Promise<BannerBerandaPublik[]> {
  try {
    return await ambilBannerBerandaTerbitSegar();
  } catch {
    console.error(
      JSON.stringify({
        waktu: new Date().toISOString(),
        konteks: "ambilBannerBerandaTerbit",
        pesan: "Banner beranda tidak dapat diambil; beranda ditampilkan tanpa banner",
      })
    );
    return [];
  }
}

export async function ambilChannelOttTerbit(): Promise<ChannelOttPublik[]> {
  "use cache";
  cacheTag("channel");
  cacheLife("hours");

  const daftar = await getDb()
    .select({
      id: channelOtt.id,
      slug: channelOtt.slug,
      nama: channelOtt.nama,
      tipe: channelOtt.tipe,
      gambarUrl: channelOtt.gambarUrl,
    })
    .from(channelOtt)
    .where(eq(channelOtt.sudahTerbit, true));
  return daftar.map((item) => ({
    ...item,
    gambarUrl: pilihGambarUrl(item.gambarUrl, gambarOttResmi(item.slug, item.nama)),
  }));
}

export async function ambilChannelTvTerbit(): Promise<ChannelTvPublik[]> {
  "use cache";
  cacheTag("channel");
  cacheLife("hours");

  const daftar = await getDb()
    .select({
      id: channelTv.id,
      nomor: channelTv.nomor,
      nama: channelTv.nama,
      gambarUrl: channelTv.gambarUrl,
    })
    .from(channelTv)
    .where(eq(channelTv.sudahTerbit, true))
    .orderBy(asc(channelTv.nomor));
  return daftar.map((item) => ({
    ...item,
    gambarUrl: pilihGambarUrl(item.gambarUrl, gambarChannelResmi(item.nomor, item.nama)),
  }));
}

export async function ambilFaqTerbit(): Promise<FaqPublik[]> {
  "use cache";
  cacheTag("faq");
  cacheLife("hours");

  return getDb()
    .select({
      id: faq.id,
      slug: faq.slug,
      topik: faq.topik,
      pertanyaan: faq.pertanyaan,
      jawaban: faq.jawaban,
      urutan: faq.urutan,
    })
    .from(faq)
    .where(eq(faq.sudahTerbit, true))
    .orderBy(asc(faq.urutan));
}

export async function ambilTestimoniTerbit(): Promise<TestimoniPublik[]> {
  "use cache";
  cacheTag("testimoni");
  cacheLife("hours");

  return getDb()
    .select({
      id: testimoni.id,
      slug: testimoni.slug,
      nama: testimoni.nama,
      segmen: testimoni.segmen,
      kategori: testimoni.kategori,
      teks: testimoni.teks,
      gambarUrl: testimoni.gambarUrl,
    })
    .from(testimoni)
    .where(eq(testimoni.sudahTerbit, true));
}

export async function ambilAddonPerangkatTerbit(): Promise<AddonPerangkatPublik[]> {
  "use cache";
  cacheTag("addon");
  cacheLife("hours");

  return getDb()
    .select({
      id: addonPerangkat.id,
      slug: addonPerangkat.slug,
      nama: addonPerangkat.nama,
      hargaBulananIdr: addonPerangkat.hargaBulananIdr,
      hargaCoretIdr: addonPerangkat.hargaCoretIdr,
      benefit: addonPerangkat.benefit,
      hargaTermasukPpn: addonPerangkat.hargaTermasukPpn,
    })
    .from(addonPerangkat)
    .where(eq(addonPerangkat.sudahTerbit, true))
    .orderBy(asc(addonPerangkat.hargaBulananIdr));
}

export async function ambilAddonOttTerbit(): Promise<AddonOttPublik[]> {
  "use cache";
  cacheTag("addon");
  cacheLife("hours");

  return getDb()
    .select({
      id: addonOtt.id,
      slug: addonOtt.slug,
      nama: addonOtt.nama,
      hargaBulananIdr: addonOtt.hargaBulananIdr,
      hargaCoretIdr: addonOtt.hargaCoretIdr,
      hargaTermasukPpn: addonOtt.hargaTermasukPpn,
    })
    .from(addonOtt)
    .where(eq(addonOtt.sudahTerbit, true))
    .orderBy(asc(addonOtt.hargaBulananIdr));
}

export async function ambilKontakSalesAktif(): Promise<KontakSalesPublik> {
  "use cache";
  cacheTag("kontak-sales");
  cacheLife("minutes");

  const bawaan = {
    kode: "utama",
    namaKontak: "Sales & Layanan MyRepublic",
    nomorWa: null,
    pesanPembukaUmum:
      "Halo Sales MyRepublic, saya ingin bertanya mengenai layanan dan promo internet MyRepublic.",
  };
  try {
    const [baris] = await getDb()
      .select({
        kode: kontakSales.kode,
        namaKontak: kontakSales.namaKontak,
        nomorWa: kontakSales.nomorWa,
        pesanPembukaUmum: kontakSales.pesanPembukaUmum,
      })
      .from(kontakSales)
      .where(eq(kontakSales.kode, "utama"))
      .limit(1);
    return baris ?? bawaan;
  } catch {
    return bawaan;
  }
}

export interface EntriSitemapTerbit {
  slug: string;
  updatedAt: Date;
}

async function ambilEntriSitemapTerbitTersimpan(hariIniJakarta: string): Promise<{
  paket: EntriSitemapTerbit[];
  promo: EntriSitemapTerbit[];
}> {
  "use cache";
  cacheTag("paket", "promo");
  cacheLife("hours");
  const db = getDb();
  const [daftarPaket, daftarPromo] = await Promise.all([
    db
      .select({ slug: paket.slug, updatedAt: paket.updatedAt })
      .from(paket)
      .where(eq(paket.sudahTerbit, true)),
    db
      .select({
        slug: promo.slug,
        updatedAt: promo.updatedAt,
        periodeMulai: promo.periodeMulai,
        periodeSelesai: promo.periodeSelesai,
      })
      .from(promo)
      .where(eq(promo.sudahTerbit, true)),
  ]);
  return {
    paket: daftarPaket,
    promo: daftarPromo
      .filter((item) => isPromoAktif(item.periodeMulai, item.periodeSelesai, hariIniJakarta))
      .map((item) => ({ slug: item.slug, updatedAt: item.updatedAt })),
  };
}

export async function ambilEntriSitemapTerbit(): Promise<{
  paket: EntriSitemapTerbit[];
  promo: EntriSitemapTerbit[];
}> {
  "use cache";
  cacheTag("paket", "promo");
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  return ambilEntriSitemapTerbitTersimpan(ambilTanggalHariIniJakarta());
}
