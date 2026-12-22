import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { and, asc, eq, sql } from "drizzle-orm";
import {
  addonOtt,
  addonPerangkat,
  areaKecamatan,
  areaKota,
  artikel,
  bannerBeranda,
  cabang,
  channelOtt,
  channelTv,
  faq,
  kontakSales,
  paket,
  promo,
  provinsi,
  statistikArea,
  testimoni,
} from "@/db/schema";
import { getDb } from "@/lib/drizzle";
import {
  ambilTanggalHariIniJakarta,
  bersihkanPromoPublik,
  urutkanPromoPublik,
} from "@/lib/validasi/promo";
import { ambilRuteDinamisBanner, isTautanTujuanBannerValid } from "@/lib/validasi/url-dan-formulir";
import {
  type AddonOttPublik,
  type AddonPerangkatPublik,
  type ArtikelPublik,
  type BannerBerandaPublik,
  type CabangPublik,
  type ChannelOttPublik,
  type ChannelTvPublik,
  evaluasiCakupanLokasi,
  type FaqPublik,
  type HasilCakupanLokasi,
  type KategoriPaket,
  type KecamatanPublik,
  type KontakSalesPublik,
  type KotaPublik,
  type PaketPublik,
  type PromoPublik,
  type ProvinsiPublik,
  type StatistikAreaPublik,
  type TestimoniPublik,
} from "./cakupan-lokasi";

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
      sql`${paket.hargaBulananIdr} IS NULL ASC`,
      asc(paket.kecepatanMbps),
      asc(paket.hargaBulananIdr)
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

export async function ambilPromoTerbit(): Promise<PromoPublik[]> {
  "use cache";
  cacheTag("promo");
  cacheLife("hours");

  const daftarPromo = await getDb()
    .select(kolomPromoPublik)
    .from(promo)
    .where(eq(promo.sudahTerbit, true));
  return urutkanPromoPublik(daftarPromo.map(bersihkanPromoPublik), ambilTanggalHariIniJakarta());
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

  return baris ? bersihkanPromoPublik(baris) : null;
}

async function ambilBannerBerandaTerbitTersimpan(): Promise<BannerBerandaPublik[]> {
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
      })
      .from(bannerBeranda)
      .where(eq(bannerBeranda.sudahTerbit, true))
      .orderBy(asc(bannerBeranda.urutan), asc(bannerBeranda.slug)),
    db.select({ slug: promo.slug }).from(promo).where(eq(promo.sudahTerbit, true)),
    db.select({ slug: paket.slug }).from(paket).where(eq(paket.sudahTerbit, true)),
  ]);
  const slugPromoTerbit = new Set(daftarPromoTerbit.map((item) => item.slug));
  const slugPaketTerbit = new Set(daftarPaketTerbit.map((item) => item.slug));

  return daftarBanner.filter((banner) => {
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

export async function ambilBannerBerandaTerbit(): Promise<BannerBerandaPublik[]> {
  try {
    return await ambilBannerBerandaTerbitTersimpan();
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

  return getDb()
    .select({
      id: channelOtt.id,
      slug: channelOtt.slug,
      nama: channelOtt.nama,
      tipe: channelOtt.tipe,
      gambarUrl: channelOtt.gambarUrl,
    })
    .from(channelOtt)
    .where(eq(channelOtt.sudahTerbit, true));
}

export async function ambilChannelTvTerbit(): Promise<ChannelTvPublik[]> {
  "use cache";
  cacheTag("channel");
  cacheLife("hours");

  return getDb()
    .select({
      id: channelTv.id,
      nomor: channelTv.nomor,
      nama: channelTv.nama,
      gambarUrl: channelTv.gambarUrl,
    })
    .from(channelTv)
    .where(eq(channelTv.sudahTerbit, true))
    .orderBy(asc(channelTv.nomor));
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

export async function ambilCabangTerbit(): Promise<CabangPublik[]> {
  "use cache";
  cacheTag("cabang");
  cacheLife("hours");

  return getDb()
    .select({
      id: cabang.id,
      slug: cabang.slug,
      nama: cabang.nama,
      alamat: cabang.alamat,
    })
    .from(cabang)
    .where(eq(cabang.sudahTerbit, true));
}

export async function ambilArtikelTerbit(): Promise<ArtikelPublik[]> {
  "use cache";
  cacheTag("artikel");
  cacheLife("hours");

  return getDb()
    .select({
      id: artikel.id,
      slug: artikel.slug,
      judul: artikel.judul,
      url: artikel.url,
      gambarUrl: artikel.gambarUrl,
    })
    .from(artikel)
    .where(eq(artikel.sudahTerbit, true));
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

export async function ambilProvinsiSemua(): Promise<ProvinsiPublik[]> {
  "use cache";
  cacheTag("area");
  cacheLife("hours");

  return getDb()
    .select({
      id: provinsi.id,
      slug: provinsi.slug,
      nama: provinsi.nama,
      urutan: provinsi.urutan,
      wilayahAir: provinsi.wilayahAir,
    })
    .from(provinsi)
    .orderBy(asc(provinsi.urutan));
}

export async function ambilKotaTerbit(): Promise<KotaPublik[]> {
  "use cache";
  cacheTag("area");
  cacheLife("hours");

  return getDb()
    .select({
      id: areaKota.id,
      slug: areaKota.slug,
      nama: areaKota.nama,
      jenis: areaKota.jenis,
      provinsiId: areaKota.provinsiId,
      terjangkau: areaKota.terjangkau,
    })
    .from(areaKota)
    .where(eq(areaKota.sudahTerbit, true))
    .orderBy(asc(areaKota.nama));
}

export async function ambilKecamatanTerbit(): Promise<KecamatanPublik[]> {
  "use cache";
  cacheTag("area");
  cacheLife("hours");

  return getDb()
    .select({
      id: areaKecamatan.id,
      slug: areaKecamatan.slug,
      nama: areaKecamatan.nama,
      kotaId: areaKecamatan.kotaId,
    })
    .from(areaKecamatan)
    .where(eq(areaKecamatan.sudahTerbit, true))
    .orderBy(asc(areaKecamatan.nama));
}

export async function ambilStatistikArea(): Promise<StatistikAreaPublik> {
  "use cache";
  cacheTag("area");
  cacheLife("hours");

  const [baris] = await getDb()
    .select({
      kode: statistikArea.kode,
      kota: statistikArea.kota,
      kabupaten: statistikArea.kabupaten,
      totalKotaKabupaten: statistikArea.totalKotaKabupaten,
    })
    .from(statistikArea)
    .limit(1);

  return (
    baris ?? {
      kode: "nasional",
      kota: 64,
      kabupaten: 98,
      totalKotaKabupaten: 162,
    }
  );
}

export async function ambilTotalKotaKabupatenHero(): Promise<number | null> {
  "use cache";
  cacheTag("area");
  cacheLife("hours");

  const [baris] = await getDb()
    .select({ totalKotaKabupaten: statistikArea.totalKotaKabupaten })
    .from(statistikArea)
    .where(eq(statistikArea.kode, "nasional"))
    .limit(1);

  return baris?.totalKotaKabupaten ?? null;
}

export async function ambilKontakSalesAktif(): Promise<KontakSalesPublik> {
  "use cache";
  cacheTag("kontak-sales");
  cacheLife("minutes");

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

  return (
    baris ?? {
      kode: "utama",
      namaKontak: "Sales & Layanan MyRepublic",
      nomorWa: "6288981500818",
      pesanPembukaUmum:
        "Halo Sales MyRepublic, saya ingin bertanya mengenai layanan dan promo internet MyRepublic.",
    }
  );
}

async function ambilDataCakupanTercache(): Promise<
  [KotaPublik[], ProvinsiPublik[], KecamatanPublik[], PaketPublik[]]
> {
  "use cache";
  cacheTag("area", "paket");
  cacheLife("hours");

  return Promise.all([
    ambilKotaTerbit(),
    ambilProvinsiSemua(),
    ambilKecamatanTerbit(),
    ambilPaketTerbit(),
  ]);
}

export async function cariLokasiCakupan(kueri: string): Promise<HasilCakupanLokasi> {
  const [daftarKota, daftarProvinsi, daftarKecamatan, daftarPaket] =
    await ambilDataCakupanTercache();

  return evaluasiCakupanLokasi(kueri, daftarKota, daftarProvinsi, daftarKecamatan, daftarPaket);
}
