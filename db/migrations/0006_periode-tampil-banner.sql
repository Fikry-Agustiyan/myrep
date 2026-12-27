ALTER TABLE "banner_beranda" ADD COLUMN "tampil_mulai" date;--> statement-breakpoint
ALTER TABLE "banner_beranda" ADD COLUMN "tampil_selesai" date;--> statement-breakpoint
ALTER POLICY "banner_beranda_baca_anon_terbit" ON "banner_beranda" TO anon USING (sudah_terbit = true and (tampil_mulai is null or tampil_mulai <= (now() at time zone 'Asia/Jakarta')::date) and (tampil_selesai is null or tampil_selesai >= (now() at time zone 'Asia/Jakarta')::date));--> statement-breakpoint
GRANT SELECT ("tampil_mulai", "tampil_selesai") ON TABLE "banner_beranda" TO "anon";--> statement-breakpoint
UPDATE "banner_beranda" SET "tampil_mulai" = DATE '2026-12-12', "tampil_selesai" = DATE '2026-12-31' WHERE "slug" IN ('promo-12-12-bonus-1-bulan', 'promo-12-12-rp121226');--> statement-breakpoint
UPDATE "banner_beranda" SET "tampil_mulai" = DATE '2026-12-07', "tampil_selesai" = DATE '2026-12-31' WHERE "slug" IN ('promo-desember-bayar-3-dapat-4', 'promo-desember-bayar-12-dapat-24');--> statement-breakpoint
UPDATE "banner_beranda" SET "tampil_mulai" = DATE '2026-01-01', "tampil_selesai" = DATE '2026-12-31' WHERE "slug" = 'promo-platinum-lite-android-box';
