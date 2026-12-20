import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { isTeksPublikPromoAman } from "../src/lib/validasi/promo";
import { buatKlienSkrip } from "./klien-skrip";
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
} from "./schema";

const skemaSeedData = z.object({
  paket: z.array(
    z.object({
      slug: z.string().min(1),
      nama: z.string().min(1),
      kategori: z.enum([
        "internet_only",
        "internet_streaming",
        "internet_tv",
        "mygamer",
        "myrepublic_air",
        "business",
      ]),
      sub_tab: z.string().nullable().optional().default(null),
      kecepatan_mbps: z.number().int(),
      kecepatan_booster_mbps: z.number().int().nullable(),
      harga_bulanan_idr: z.number().int().nullable(),
      harga_termasuk_ppn: z.boolean(),
      harga_coret_idr: z.number().int().nullable(),
      ideal_perangkat: z.string().nullable(),
      maks_perangkat: z.number().int().nullable(),
      addon_gratis: z.array(z.string()),
      label_unggulan: z.string().nullable(),
      benefit: z.array(z.string()),
      sumber: z.string(),
      catatan: z.string().nullable(),
      catatan_publik: z.string().nullable(),
      sudah_terbit: z.boolean(),
      sumber_sekunder: z.boolean(),
    })
  ),
  addon_perangkat: z.array(
    z.object({
      slug: z.string().min(1),
      nama: z.string().min(1),
      harga_bulanan_idr: z.number().int(),
      harga_coret_idr: z.number().int().nullable(),
      benefit: z.array(z.string()),
      harga_termasuk_ppn: z.boolean(),
      catatan: z.string().nullable(),
      sumber: z.string(),
      sudah_terbit: z.boolean(),
    })
  ),
  addon_ott: z.array(
    z.object({
      slug: z.string().min(1),
      nama: z.string().min(1),
      harga_bulanan_idr: z.number().int(),
      harga_coret_idr: z.number().int().nullable(),
      catatan: z.string().nullable(),
      harga_termasuk_ppn: z.boolean(),
      sumber: z.string(),
      sudah_terbit: z.boolean(),
    })
  ),
  promo: z.array(
    z
      .object({
        slug: z.string().min(1),
        nama: z.string().min(1),
        periode: z.string().min(1),
        periode_mulai: z.string().nullable(),
        periode_selesai: z.string().nullable(),
        catatan: z.string().nullable(),
        catatan_publik: z.string().nullable(),
        deskripsi: z.string(),
        gambar_url: z.string().nullable(),
        gambar_url_catatan: z.string().nullable().optional(),
        sumber: z.string(),
        sudah_terbit: z.boolean(),
      })
      .refine(
        (data) =>
          data.periode_mulai === null ||
          data.periode_selesai === null ||
          data.periode_selesai >= data.periode_mulai,
        { message: "Tanggal selesai promo seed tidak boleh lebih awal dari tanggal mulai" }
      )
      .refine(
        (data) =>
          [data.nama, data.periode, data.deskripsi, data.catatan_publik].every(
            isTeksPublikPromoAman
          ),
        { message: "Teks publik promo seed tidak boleh memuat catatan internal" }
      )
  ),
  banner_beranda: z.array(
    z.object({
      slug: z.string().min(1),
      judul: z.string().min(1),
      alt: z.string().min(1),
      gambar_url: z.string().min(1),
      tautan_tujuan: z.string().min(1),
      urutan: z.number().int().positive(),
      sudah_terbit: z.boolean(),
    })
  ),
  channel_ott: z.array(
    z.object({
      slug: z.string().min(1),
      nama: z.string().min(1),
      tipe: z.enum(["ott"]),
      gambar_url: z.string().nullable(),
      gambar_url_catatan: z.string().nullable().optional(),
      sumber: z.string(),
      sudah_terbit: z.boolean(),
    })
  ),
  channel_tv: z.array(
    z.object({
      nomor: z.number().int(),
      nama: z.string().min(1),
      gambar_url: z.string().nullable(),
      gambar_url_catatan: z.string().nullable().optional(),
      sudah_terbit: z.boolean(),
      sumber: z.string(),
    })
  ),
  area_jangkauan: z.object({
    statistik: z.object({
      kode: z.string().min(1),
      kota: z.number().int(),
      kabupaten: z.number().int(),
      total_kota_kabupaten: z.number().int(),
      sumber: z.string(),
    }),
    provinsi: z.array(
      z.object({
        slug: z.string().min(1),
        nama: z.string().min(1),
        urutan: z.number().int(),
        wilayah_air: z.boolean(),
        sumber: z.string(),
      })
    ),
    kota_utama: z.array(
      z.object({
        slug: z.string().min(1),
        nama: z.string().min(1),
        jenis: z.string().min(1),
        provinsi: z.string().min(1),
        terjangkau: z.boolean(),
        sudah_terbit: z.boolean(),
        sumber_nama: z.string(),
      })
    ),
  }),
  area_kecamatan: z.array(
    z.object({
      slug: z.string().min(1),
      nama: z.string().min(1),
      kota_slug: z.string().min(1),
      sudah_terbit: z.boolean(),
      catatan: z.string().nullable(),
    })
  ),
  faq: z.array(
    z.object({
      slug: z.string().min(1),
      topik: z.string().min(1),
      pertanyaan: z.string().min(1),
      jawaban: z.string().min(1),
      urutan: z.number().int(),
      sudah_terbit: z.boolean(),
      sumber: z.string(),
    })
  ),
  cabang: z.array(
    z.object({
      slug: z.string().min(1),
      nama: z.string().min(1),
      alamat: z.string().min(1),
      sudah_terbit: z.boolean(),
      sumber: z.string(),
    })
  ),
  artikel_dan_berita: z.array(
    z.object({
      slug: z.string().min(1),
      judul: z.string().min(1),
      url: z.string().min(1),
      gambar_url: z.string().nullable(),
      sudah_terbit: z.boolean(),
      sumber: z.string(),
    })
  ),
  testimoni: z.array(
    z.object({
      slug: z.string().min(1),
      nama: z.string().min(1),
      segmen: z.string().min(1),
      kategori: z.string().min(1),
      teks: z.string().min(1),
      gambar_url: z.string().nullable(),
      sudah_terbit: z.boolean(),
      sumber: z.string(),
    })
  ),
  kontak_sales: z.object({
    kode: z.string().min(1),
    nama_kontak: z.string().min(1),
    nomor_wa: z.string().min(1),
    pesan_pembuka_umum: z.string().min(1),
    diubah_oleh: z.string().nullable(),
  }),
});

function bacaDataSeed() {
  const jalur = resolve(process.cwd(), "data/seed-data.json");
  const isiMentah = readFileSync(jalur, "utf8");
  const jsonMentah: unknown = JSON.parse(isiMentah);
  return skemaSeedData.parse(jsonMentah);
}

async function jalankanSeed() {
  const data = bacaDataSeed();
  const { db, tutup } = buatKlienSkrip();

  try {
    await db.transaction(async (tx) => {
      await tx
        .insert(provinsi)
        .values(
          data.area_jangkauan.provinsi.map((item) => ({
            slug: item.slug,
            nama: item.nama,
            urutan: item.urutan,
            wilayahAir: item.wilayah_air,
            sumber: item.sumber,
          }))
        )
        .onConflictDoNothing({ target: provinsi.slug });

      const daftarProvinsi = await tx
        .select({ id: provinsi.id, nama: provinsi.nama })
        .from(provinsi);

      const petaProvinsi = new Map<string, string>();
      for (const baris of daftarProvinsi) {
        petaProvinsi.set(baris.nama, baris.id);
        petaProvinsi.set(baris.nama.trim().toUpperCase(), baris.id);
      }

      await tx
        .insert(areaKota)
        .values(
          data.area_jangkauan.kota_utama.map((item) => {
            const provinsiId =
              petaProvinsi.get(item.provinsi) ??
              petaProvinsi.get(item.provinsi.trim().toUpperCase());
            if (!provinsiId) {
              throw new Error(`Provinsi tidak ditemukan untuk kota ${item.nama}: ${item.provinsi}`);
            }
            return {
              slug: item.slug,
              nama: item.nama,
              jenis: item.jenis,
              provinsiId,
              terjangkau: item.terjangkau,
              sudahTerbit: item.sudah_terbit,
              sumber: item.sumber_nama,
            };
          })
        )
        .onConflictDoNothing({ target: areaKota.slug });

      const daftarKota = await tx.select({ id: areaKota.id, slug: areaKota.slug }).from(areaKota);

      const petaKota = new Map(daftarKota.map((baris) => [baris.slug, baris.id]));

      await tx
        .insert(areaKecamatan)
        .values(
          data.area_kecamatan.map((item) => {
            const kotaId = petaKota.get(item.kota_slug);
            if (!kotaId) {
              throw new Error(
                `Kota tidak ditemukan untuk kecamatan ${item.nama}: ${item.kota_slug}`
              );
            }
            return {
              slug: item.slug,
              nama: item.nama,
              kotaId,
              sudahTerbit: item.sudah_terbit,
              catatan: item.catatan,
            };
          })
        )
        .onConflictDoNothing({ target: areaKecamatan.slug });

      await tx
        .insert(paket)
        .values(
          data.paket.map((item) => ({
            slug: item.slug,
            nama: item.nama,
            kategori: item.kategori,
            subTab: item.sub_tab,
            kecepatanMbps: item.kecepatan_mbps,
            kecepatanBoosterMbps: item.kecepatan_booster_mbps,
            hargaBulananIdr: item.harga_bulanan_idr,
            hargaTermasukPpn: item.harga_termasuk_ppn,
            hargaCoretIdr: item.harga_coret_idr,
            idealPerangkat: item.ideal_perangkat,
            maksPerangkat: item.maks_perangkat,
            addonGratis: item.addon_gratis,
            labelUnggulan: item.label_unggulan,
            benefit: item.benefit,
            sumber: item.sumber,
            catatan: item.catatan,
            catatanPublik: item.catatan_publik,
            sudahTerbit: item.sudah_terbit,
            sumberSekunder: item.sumber_sekunder,
          }))
        )
        .onConflictDoNothing({ target: paket.slug });

      await tx
        .insert(addonPerangkat)
        .values(
          data.addon_perangkat.map((item) => ({
            slug: item.slug,
            nama: item.nama,
            hargaBulananIdr: item.harga_bulanan_idr,
            hargaCoretIdr: item.harga_coret_idr,
            benefit: item.benefit,
            hargaTermasukPpn: item.harga_termasuk_ppn,
            catatan: item.catatan,
            sumber: item.sumber,
            sudahTerbit: item.sudah_terbit,
          }))
        )
        .onConflictDoNothing({ target: addonPerangkat.slug });

      await tx
        .insert(addonOtt)
        .values(
          data.addon_ott.map((item) => ({
            slug: item.slug,
            nama: item.nama,
            hargaBulananIdr: item.harga_bulanan_idr,
            hargaCoretIdr: item.harga_coret_idr,
            catatan: item.catatan,
            hargaTermasukPpn: item.harga_termasuk_ppn,
            sumber: item.sumber,
            sudahTerbit: item.sudah_terbit,
          }))
        )
        .onConflictDoNothing({ target: addonOtt.slug });

      await tx
        .insert(promo)
        .values(
          data.promo.map((item) => ({
            slug: item.slug,
            nama: item.nama,
            periode: item.periode,
            periodeMulai: item.periode_mulai,
            periodeSelesai: item.periode_selesai,
            catatan: item.catatan,
            catatanPublik: item.catatan_publik,
            deskripsi: item.deskripsi,
            gambarUrl: item.gambar_url,
            sumber: item.sumber,
            sudahTerbit: item.sudah_terbit,
          }))
        )
        .onConflictDoNothing({ target: promo.slug });

      const promoAndroidBox = data.promo.find(
        (item) => item.slug === "android-entertainment-box-85-ribu"
      );
      if (promoAndroidBox?.gambar_url) {
        await tx
          .update(promo)
          .set({ gambarUrl: promoAndroidBox.gambar_url })
          .where(and(eq(promo.slug, promoAndroidBox.slug), isNull(promo.gambarUrl)));
      }

      const [bannerAwal] = await tx.select({ id: bannerBeranda.id }).from(bannerBeranda).limit(1);
      if (!bannerAwal) {
        await tx
          .insert(bannerBeranda)
          .values(
            data.banner_beranda.map((item) => ({
              slug: item.slug,
              judul: item.judul,
              alt: item.alt,
              gambarUrl: item.gambar_url,
              tautanTujuan: item.tautan_tujuan,
              urutan: item.urutan,
              sudahTerbit: item.sudah_terbit,
            }))
          )
          .onConflictDoNothing({ target: bannerBeranda.slug });
      }

      await tx
        .insert(channelOtt)
        .values(
          data.channel_ott.map((item) => ({
            slug: item.slug,
            nama: item.nama,
            tipe: item.tipe,
            gambarUrl: item.gambar_url,
            sumber: item.sumber,
            sudahTerbit: item.sudah_terbit,
          }))
        )
        .onConflictDoNothing({ target: channelOtt.slug });

      await tx
        .insert(channelTv)
        .values(
          data.channel_tv.map((item) => ({
            nomor: item.nomor,
            nama: item.nama,
            gambarUrl: item.gambar_url,
            sudahTerbit: item.sudah_terbit,
            sumber: item.sumber,
          }))
        )
        .onConflictDoNothing({ target: channelTv.nomor });

      await tx
        .insert(statistikArea)
        .values({
          kode: data.area_jangkauan.statistik.kode,
          kota: data.area_jangkauan.statistik.kota,
          kabupaten: data.area_jangkauan.statistik.kabupaten,
          totalKotaKabupaten: data.area_jangkauan.statistik.total_kota_kabupaten,
          sumber: data.area_jangkauan.statistik.sumber,
        })
        .onConflictDoNothing({ target: statistikArea.kode });

      await tx
        .insert(faq)
        .values(
          data.faq.map((item) => ({
            slug: item.slug,
            topik: item.topik,
            pertanyaan: item.pertanyaan,
            jawaban: item.jawaban,
            urutan: item.urutan,
            sudahTerbit: item.sudah_terbit,
            sumber: item.sumber,
          }))
        )
        .onConflictDoNothing({ target: faq.slug });

      await tx
        .insert(cabang)
        .values(
          data.cabang.map((item) => ({
            slug: item.slug,
            nama: item.nama,
            alamat: item.alamat,
            sudahTerbit: item.sudah_terbit,
            sumber: item.sumber,
          }))
        )
        .onConflictDoNothing({ target: cabang.slug });

      await tx
        .insert(artikel)
        .values(
          data.artikel_dan_berita.map((item) => ({
            slug: item.slug,
            judul: item.judul,
            url: item.url,
            gambarUrl: item.gambar_url,
            sudahTerbit: item.sudah_terbit,
            sumber: item.sumber,
          }))
        )
        .onConflictDoNothing({ target: artikel.slug });

      await tx
        .insert(testimoni)
        .values(
          data.testimoni.map((item) => ({
            slug: item.slug,
            nama: item.nama,
            segmen: item.segmen,
            kategori: item.kategori,
            teks: item.teks,
            gambarUrl: item.gambar_url,
            sudahTerbit: item.sudah_terbit,
            sumber: item.sumber,
          }))
        )
        .onConflictDoNothing({ target: testimoni.slug });

      await tx
        .insert(kontakSales)
        .values({
          kode: data.kontak_sales.kode,
          namaKontak: data.kontak_sales.nama_kontak,
          nomorWa: data.kontak_sales.nomor_wa,
          pesanPembukaUmum: data.kontak_sales.pesan_pembuka_umum,
          diubahOleh: data.kontak_sales.diubah_oleh,
        })
        .onConflictDoNothing({ target: kontakSales.kode });
    });

    console.info("Seeding 16 tabel dari data/seed-data.json selesai dengan idempoten.");
  } finally {
    await tutup();
  }
}

jalankanSeed().catch((galat) => {
  console.error("Gagal menjalankan seeding database:", galat);
  process.exitCode = 1;
});
