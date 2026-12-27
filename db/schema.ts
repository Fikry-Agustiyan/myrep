import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgPolicy,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { anonRole } from "drizzle-orm/supabase";

export const kategoriPaketEnum = pgEnum("kategori_paket", [
  "internet_only",
  "internet_streaming",
  "internet_tv",
  "mygamer",
  "myrepublic_air",
  "business",
]);

export const tipeChannelOttEnum = pgEnum("tipe_channel_ott", ["ott"]);

export const peranAdminEnum = pgEnum("peran_admin", ["admin", "editor", "viewer"]);

const kolomWaktu = () => ({
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const paket = pgTable(
  "paket",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    nama: text("nama").notNull(),
    kategori: kategoriPaketEnum("kategori").notNull(),
    subTab: text("sub_tab"),
    kecepatanMbps: integer("kecepatan_mbps").notNull(),
    kecepatanBoosterMbps: integer("kecepatan_booster_mbps"),
    hargaBulananIdr: integer("harga_bulanan_idr"),
    hargaTermasukPpn: boolean("harga_termasuk_ppn").notNull().default(false),
    hargaCoretIdr: integer("harga_coret_idr"),
    idealPerangkat: text("ideal_perangkat"),
    maksPerangkat: integer("maks_perangkat"),
    addonGratis: text("addon_gratis")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    labelUnggulan: text("label_unggulan"),
    benefit: text("benefit")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    sumber: text("sumber").notNull(),
    catatan: text("catatan"),
    catatanPublik: text("catatan_publik"),
    sudahTerbit: boolean("sudah_terbit").notNull().default(false),
    sumberSekunder: boolean("sumber_sekunder").notNull().default(false),
    ...kolomWaktu(),
  },
  (tabel) => [
    index("idx_paket_kategori_sudah_terbit").on(tabel.kategori, tabel.sudahTerbit),
    index("idx_paket_harga_bulanan_idr").on(tabel.hargaBulananIdr),
    index("idx_paket_kecepatan_mbps").on(tabel.kecepatanMbps),
    pgPolicy("paket_baca_anon_terbit", {
      for: "select",
      to: anonRole,
      using: sql`sudah_terbit = true`,
    }),
  ]
).enableRLS();

export const addonPerangkat = pgTable(
  "addon_perangkat",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    nama: text("nama").notNull(),
    hargaBulananIdr: integer("harga_bulanan_idr").notNull(),
    hargaCoretIdr: integer("harga_coret_idr"),
    benefit: text("benefit")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    hargaTermasukPpn: boolean("harga_termasuk_ppn").notNull().default(false),
    catatan: text("catatan"),
    sumber: text("sumber").notNull(),
    sudahTerbit: boolean("sudah_terbit").notNull().default(false),
    ...kolomWaktu(),
  },
  () => [
    pgPolicy("addon_perangkat_baca_anon_terbit", {
      for: "select",
      to: anonRole,
      using: sql`sudah_terbit = true`,
    }),
  ]
).enableRLS();

export const addonOtt = pgTable(
  "addon_ott",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    nama: text("nama").notNull(),
    hargaBulananIdr: integer("harga_bulanan_idr").notNull(),
    hargaCoretIdr: integer("harga_coret_idr"),
    catatan: text("catatan"),
    hargaTermasukPpn: boolean("harga_termasuk_ppn").notNull().default(false),
    sumber: text("sumber").notNull(),
    sudahTerbit: boolean("sudah_terbit").notNull().default(false),
    ...kolomWaktu(),
  },
  () => [
    pgPolicy("addon_ott_baca_anon_terbit", {
      for: "select",
      to: anonRole,
      using: sql`sudah_terbit = true`,
    }),
  ]
).enableRLS();

export const promo = pgTable(
  "promo",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    nama: text("nama").notNull(),
    periode: text("periode").notNull(),
    periodeMulai: date("periode_mulai"),
    periodeSelesai: date("periode_selesai"),
    catatan: text("catatan"),
    catatanPublik: text("catatan_publik"),
    deskripsi: text("deskripsi").notNull(),
    gambarUrl: text("gambar_url"),
    sumber: text("sumber").notNull(),
    sudahTerbit: boolean("sudah_terbit").notNull().default(false),
    ...kolomWaktu(),
  },
  (tabel) => [
    index("idx_promo_sudah_terbit").on(tabel.sudahTerbit),
    pgPolicy("promo_baca_anon_terbit", {
      for: "select",
      to: anonRole,
      using: sql`sudah_terbit = true`,
    }),
  ]
).enableRLS();

export const bannerBeranda = pgTable(
  "banner_beranda",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    judul: text("judul").notNull(),
    alt: text("alt").notNull(),
    gambarUrl: text("gambar_url").notNull(),
    tautanTujuan: text("tautan_tujuan").notNull(),
    urutan: integer("urutan").notNull(),
    tampilMulai: date("tampil_mulai"),
    tampilSelesai: date("tampil_selesai"),
    sudahTerbit: boolean("sudah_terbit").notNull().default(false),
    ...kolomWaktu(),
  },
  (tabel) => [
    index("idx_banner_beranda_sudah_terbit_urutan").on(tabel.sudahTerbit, tabel.urutan),
    pgPolicy("banner_beranda_baca_anon_terbit", {
      for: "select",
      to: anonRole,
      using: sql`sudah_terbit = true and (tampil_mulai is null or tampil_mulai <= (now() at time zone 'Asia/Jakarta')::date) and (tampil_selesai is null or tampil_selesai >= (now() at time zone 'Asia/Jakarta')::date)`,
    }),
  ]
).enableRLS();

export const channelOtt = pgTable(
  "channel_ott",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    nama: text("nama").notNull(),
    tipe: tipeChannelOttEnum("tipe").notNull().default("ott"),
    gambarUrl: text("gambar_url"),
    sumber: text("sumber").notNull(),
    sudahTerbit: boolean("sudah_terbit").notNull().default(false),
    ...kolomWaktu(),
  },
  () => [
    pgPolicy("channel_ott_baca_anon_terbit", {
      for: "select",
      to: anonRole,
      using: sql`sudah_terbit = true`,
    }),
  ]
).enableRLS();

export const channelTv = pgTable(
  "channel_tv",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    nomor: integer("nomor").notNull().unique(),
    nama: text("nama").notNull(),
    gambarUrl: text("gambar_url"),
    sudahTerbit: boolean("sudah_terbit").notNull().default(false),
    sumber: text("sumber").notNull(),
    ...kolomWaktu(),
  },
  (tabel) => [
    index("idx_channel_tv_sudah_terbit_nomor").on(tabel.sudahTerbit, tabel.nomor),
    pgPolicy("channel_tv_baca_anon_terbit", {
      for: "select",
      to: anonRole,
      using: sql`sudah_terbit = true`,
    }),
  ]
).enableRLS();

export const faq = pgTable(
  "faq",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    topik: text("topik").notNull(),
    pertanyaan: text("pertanyaan").notNull(),
    jawaban: text("jawaban").notNull(),
    urutan: integer("urutan").notNull(),
    sudahTerbit: boolean("sudah_terbit").notNull().default(false),
    sumber: text("sumber").notNull(),
    ...kolomWaktu(),
  },
  (tabel) => [
    index("idx_faq_sudah_terbit_urutan").on(tabel.sudahTerbit, tabel.urutan),
    pgPolicy("faq_baca_anon_terbit", {
      for: "select",
      to: anonRole,
      using: sql`sudah_terbit = true`,
    }),
  ]
).enableRLS();

export const testimoni = pgTable(
  "testimoni",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    nama: text("nama").notNull(),
    segmen: text("segmen").notNull(),
    kategori: text("kategori").notNull(),
    teks: text("teks").notNull(),
    gambarUrl: text("gambar_url"),
    sudahTerbit: boolean("sudah_terbit").notNull().default(false),
    sumber: text("sumber").notNull(),
    ...kolomWaktu(),
  },
  () => [
    pgPolicy("testimoni_baca_anon_terbit", {
      for: "select",
      to: anonRole,
      using: sql`sudah_terbit = true`,
    }),
  ]
).enableRLS();

export const kontakSales = pgTable(
  "kontak_sales",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kode: text("kode").notNull().unique(),
    namaKontak: text("nama_kontak").notNull(),
    nomorWa: text("nomor_wa").notNull(),
    pesanPembukaUmum: text("pesan_pembuka_umum").notNull(),
    diubahOleh: text("diubah_oleh"),
    ...kolomWaktu(),
  },
  () => [
    pgPolicy("kontak_sales_baca_anon", {
      for: "select",
      to: anonRole,
      using: sql`true`,
    }),
  ]
).enableRLS();

export const adminUser = pgTable("admin_user", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull().unique(),
  peran: peranAdminEnum("peran").notNull().default("viewer"),
  ...kolomWaktu(),
}).enableRLS();

export const percobaanLogin = pgTable(
  "percobaan_login",
  {
    email: text("email").primaryKey(),
    jumlah: integer("jumlah").notNull().default(0),
    jendelaMulai: timestamp("jendela_mulai", { withTimezone: true }).notNull().defaultNow(),
  },
  (tabel) => [index("idx_percobaan_login_jendela_mulai").on(tabel.jendelaMulai)]
).enableRLS();
