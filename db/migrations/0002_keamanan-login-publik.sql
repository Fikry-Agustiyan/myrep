CREATE TABLE "percobaan_login" (
	"email" text PRIMARY KEY NOT NULL,
	"jumlah" integer DEFAULT 0 NOT NULL,
	"jendela_mulai" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "percobaan_login" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "idx_percobaan_login_jendela_mulai" ON "percobaan_login" USING btree ("jendela_mulai");--> statement-breakpoint
REVOKE ALL ON TABLE "paket", "addon_perangkat", "addon_ott", "promo", "banner_beranda", "channel_ott", "channel_tv", "provinsi", "area_kota", "area_kecamatan", "faq", "cabang", "artikel", "testimoni", "statistik_area", "kontak_sales", "admin_user", "percobaan_login" FROM PUBLIC, "anon", "authenticated";--> statement-breakpoint
GRANT SELECT ("id", "slug", "nama", "kategori", "sub_tab", "kecepatan_mbps", "kecepatan_booster_mbps", "harga_bulanan_idr", "harga_termasuk_ppn", "harga_coret_idr", "ideal_perangkat", "maks_perangkat", "addon_gratis", "label_unggulan", "benefit", "catatan_publik", "sudah_terbit", "sumber_sekunder") ON TABLE "paket" TO "anon";--> statement-breakpoint
GRANT SELECT ("id", "slug", "nama", "harga_bulanan_idr", "harga_coret_idr", "benefit", "harga_termasuk_ppn", "sudah_terbit") ON TABLE "addon_perangkat" TO "anon";--> statement-breakpoint
GRANT SELECT ("id", "slug", "nama", "harga_bulanan_idr", "harga_coret_idr", "harga_termasuk_ppn", "sudah_terbit") ON TABLE "addon_ott" TO "anon";--> statement-breakpoint
GRANT SELECT ("id", "slug", "nama", "periode", "periode_mulai", "periode_selesai", "catatan_publik", "deskripsi", "gambar_url", "sudah_terbit") ON TABLE "promo" TO "anon";--> statement-breakpoint
GRANT SELECT ("id", "slug", "judul", "alt", "gambar_url", "tautan_tujuan", "urutan", "sudah_terbit") ON TABLE "banner_beranda" TO "anon";--> statement-breakpoint
GRANT SELECT ("id", "slug", "nama", "tipe", "gambar_url", "sudah_terbit") ON TABLE "channel_ott" TO "anon";--> statement-breakpoint
GRANT SELECT ("id", "nomor", "nama", "gambar_url", "sudah_terbit") ON TABLE "channel_tv" TO "anon";--> statement-breakpoint
GRANT SELECT ("id", "slug", "topik", "pertanyaan", "jawaban", "urutan", "sudah_terbit") ON TABLE "faq" TO "anon";--> statement-breakpoint
GRANT SELECT ("id", "slug", "nama", "segmen", "kategori", "teks", "gambar_url", "sudah_terbit") ON TABLE "testimoni" TO "anon";--> statement-breakpoint
GRANT SELECT ("id", "kode", "nama_kontak", "nomor_wa", "pesan_pembuka_umum") ON TABLE "kontak_sales" TO "anon";
