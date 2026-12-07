CREATE TYPE "public"."kategori_paket" AS ENUM('internet_only', 'internet_streaming', 'internet_tv', 'mygamer', 'myrepublic_air', 'business');--> statement-breakpoint
CREATE TYPE "public"."peran_admin" AS ENUM('admin', 'editor', 'viewer');--> statement-breakpoint
CREATE TYPE "public"."tipe_channel_ott" AS ENUM('ott');--> statement-breakpoint
CREATE TABLE "addon_ott" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"nama" text NOT NULL,
	"harga_bulanan_idr" integer NOT NULL,
	"harga_coret_idr" integer,
	"catatan" text,
	"harga_termasuk_ppn" boolean DEFAULT false NOT NULL,
	"sumber" text NOT NULL,
	"sudah_terbit" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "addon_ott_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "addon_ott" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "addon_perangkat" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"nama" text NOT NULL,
	"harga_bulanan_idr" integer NOT NULL,
	"harga_coret_idr" integer,
	"benefit" text[] DEFAULT '{}'::text[] NOT NULL,
	"harga_termasuk_ppn" boolean DEFAULT false NOT NULL,
	"catatan" text,
	"sumber" text NOT NULL,
	"sudah_terbit" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "addon_perangkat_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "addon_perangkat" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "admin_user" (
	"id" uuid PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"peran" "peran_admin" DEFAULT 'viewer' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admin_user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "admin_user" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "area_kecamatan" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"nama" text NOT NULL,
	"kota_id" uuid NOT NULL,
	"sudah_terbit" boolean DEFAULT false NOT NULL,
	"catatan" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "area_kecamatan_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "area_kecamatan" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "area_kota" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"nama" text NOT NULL,
	"jenis" text NOT NULL,
	"provinsi_id" uuid NOT NULL,
	"terjangkau" boolean DEFAULT false NOT NULL,
	"sudah_terbit" boolean DEFAULT false NOT NULL,
	"sumber" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "area_kota_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "area_kota" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "artikel" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"judul" text NOT NULL,
	"url" text NOT NULL,
	"gambar_url" text,
	"sudah_terbit" boolean DEFAULT false NOT NULL,
	"sumber" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "artikel_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "artikel" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "cabang" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"nama" text NOT NULL,
	"alamat" text NOT NULL,
	"sudah_terbit" boolean DEFAULT false NOT NULL,
	"sumber" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cabang_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "cabang" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "channel_ott" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"nama" text NOT NULL,
	"tipe" "tipe_channel_ott" DEFAULT 'ott' NOT NULL,
	"gambar_url" text,
	"sumber" text NOT NULL,
	"sudah_terbit" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "channel_ott_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "channel_ott" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "channel_tv" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nomor" integer NOT NULL,
	"nama" text NOT NULL,
	"gambar_url" text,
	"sudah_terbit" boolean DEFAULT false NOT NULL,
	"sumber" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "channel_tv_nomor_unique" UNIQUE("nomor")
);
--> statement-breakpoint
ALTER TABLE "channel_tv" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "faq" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"topik" text NOT NULL,
	"pertanyaan" text NOT NULL,
	"jawaban" text NOT NULL,
	"urutan" integer NOT NULL,
	"sudah_terbit" boolean DEFAULT false NOT NULL,
	"sumber" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "faq_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "faq" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "kontak_sales" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kode" text NOT NULL,
	"nama_kontak" text NOT NULL,
	"nomor_wa" text NOT NULL,
	"pesan_pembuka_umum" text NOT NULL,
	"diubah_oleh" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "kontak_sales_kode_unique" UNIQUE("kode")
);
--> statement-breakpoint
ALTER TABLE "kontak_sales" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "paket" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"nama" text NOT NULL,
	"kategori" "kategori_paket" NOT NULL,
	"sub_tab" text,
	"kecepatan_mbps" integer NOT NULL,
	"kecepatan_booster_mbps" integer,
	"harga_bulanan_idr" integer,
	"harga_termasuk_ppn" boolean DEFAULT false NOT NULL,
	"harga_coret_idr" integer,
	"ideal_perangkat" text,
	"maks_perangkat" integer,
	"addon_gratis" text[] DEFAULT '{}'::text[] NOT NULL,
	"label_unggulan" text,
	"benefit" text[] DEFAULT '{}'::text[] NOT NULL,
	"sumber" text NOT NULL,
	"catatan" text,
	"catatan_publik" text,
	"sudah_terbit" boolean DEFAULT false NOT NULL,
	"sumber_sekunder" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "paket_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "paket" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "promo" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"nama" text NOT NULL,
	"periode" text NOT NULL,
	"periode_mulai" date,
	"periode_selesai" date,
	"catatan" text,
	"catatan_publik" text,
	"deskripsi" text NOT NULL,
	"gambar_url" text,
	"sumber" text NOT NULL,
	"sudah_terbit" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "promo_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "promo" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "provinsi" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"nama" text NOT NULL,
	"urutan" integer NOT NULL,
	"wilayah_air" boolean DEFAULT false NOT NULL,
	"sumber" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "provinsi_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "provinsi" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "statistik_area" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kode" text NOT NULL,
	"kota" integer NOT NULL,
	"kabupaten" integer NOT NULL,
	"total_kota_kabupaten" integer NOT NULL,
	"sumber" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "statistik_area_kode_unique" UNIQUE("kode")
);
--> statement-breakpoint
ALTER TABLE "statistik_area" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "testimoni" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"nama" text NOT NULL,
	"segmen" text NOT NULL,
	"kategori" text NOT NULL,
	"teks" text NOT NULL,
	"gambar_url" text,
	"sudah_terbit" boolean DEFAULT false NOT NULL,
	"sumber" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "testimoni_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "testimoni" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "area_kecamatan" ADD CONSTRAINT "area_kecamatan_kota_id_area_kota_id_fk" FOREIGN KEY ("kota_id") REFERENCES "public"."area_kota"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "area_kota" ADD CONSTRAINT "area_kota_provinsi_id_provinsi_id_fk" FOREIGN KEY ("provinsi_id") REFERENCES "public"."provinsi"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_area_kecamatan_kota_sudah_terbit" ON "area_kecamatan" USING btree ("kota_id","sudah_terbit");--> statement-breakpoint
CREATE INDEX "idx_area_kota_provinsi_sudah_terbit" ON "area_kota" USING btree ("provinsi_id","sudah_terbit");--> statement-breakpoint
CREATE INDEX "idx_channel_tv_sudah_terbit_nomor" ON "channel_tv" USING btree ("sudah_terbit","nomor");--> statement-breakpoint
CREATE INDEX "idx_faq_sudah_terbit_urutan" ON "faq" USING btree ("sudah_terbit","urutan");--> statement-breakpoint
CREATE INDEX "idx_paket_kategori_sudah_terbit" ON "paket" USING btree ("kategori","sudah_terbit");--> statement-breakpoint
CREATE INDEX "idx_paket_harga_bulanan_idr" ON "paket" USING btree ("harga_bulanan_idr");--> statement-breakpoint
CREATE INDEX "idx_paket_kecepatan_mbps" ON "paket" USING btree ("kecepatan_mbps");--> statement-breakpoint
CREATE INDEX "idx_promo_sudah_terbit" ON "promo" USING btree ("sudah_terbit");--> statement-breakpoint
CREATE POLICY "addon_ott_baca_anon_terbit" ON "addon_ott" AS PERMISSIVE FOR SELECT TO "anon" USING (sudah_terbit = true);--> statement-breakpoint
CREATE POLICY "addon_perangkat_baca_anon_terbit" ON "addon_perangkat" AS PERMISSIVE FOR SELECT TO "anon" USING (sudah_terbit = true);--> statement-breakpoint
CREATE POLICY "area_kecamatan_baca_anon_terbit" ON "area_kecamatan" AS PERMISSIVE FOR SELECT TO "anon" USING (sudah_terbit = true);--> statement-breakpoint
CREATE POLICY "area_kota_baca_anon_terbit" ON "area_kota" AS PERMISSIVE FOR SELECT TO "anon" USING (sudah_terbit = true);--> statement-breakpoint
CREATE POLICY "artikel_baca_anon_terbit" ON "artikel" AS PERMISSIVE FOR SELECT TO "anon" USING (sudah_terbit = true);--> statement-breakpoint
CREATE POLICY "cabang_baca_anon_terbit" ON "cabang" AS PERMISSIVE FOR SELECT TO "anon" USING (sudah_terbit = true);--> statement-breakpoint
CREATE POLICY "channel_ott_baca_anon_terbit" ON "channel_ott" AS PERMISSIVE FOR SELECT TO "anon" USING (sudah_terbit = true);--> statement-breakpoint
CREATE POLICY "channel_tv_baca_anon_terbit" ON "channel_tv" AS PERMISSIVE FOR SELECT TO "anon" USING (sudah_terbit = true);--> statement-breakpoint
CREATE POLICY "faq_baca_anon_terbit" ON "faq" AS PERMISSIVE FOR SELECT TO "anon" USING (sudah_terbit = true);--> statement-breakpoint
CREATE POLICY "kontak_sales_baca_anon" ON "kontak_sales" AS PERMISSIVE FOR SELECT TO "anon" USING (true);--> statement-breakpoint
CREATE POLICY "paket_baca_anon_terbit" ON "paket" AS PERMISSIVE FOR SELECT TO "anon" USING (sudah_terbit = true);--> statement-breakpoint
CREATE POLICY "promo_baca_anon_terbit" ON "promo" AS PERMISSIVE FOR SELECT TO "anon" USING (sudah_terbit = true);--> statement-breakpoint
CREATE POLICY "provinsi_baca_anon" ON "provinsi" AS PERMISSIVE FOR SELECT TO "anon" USING (true);--> statement-breakpoint
CREATE POLICY "statistik_area_baca_anon" ON "statistik_area" AS PERMISSIVE FOR SELECT TO "anon" USING (true);--> statement-breakpoint
CREATE POLICY "testimoni_baca_anon_terbit" ON "testimoni" AS PERMISSIVE FOR SELECT TO "anon" USING (sudah_terbit = true);