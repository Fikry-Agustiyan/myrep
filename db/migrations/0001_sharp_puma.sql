CREATE TABLE "banner_beranda" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"judul" text NOT NULL,
	"alt" text NOT NULL,
	"gambar_url" text NOT NULL,
	"tautan_tujuan" text NOT NULL,
	"urutan" integer NOT NULL,
	"sudah_terbit" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "banner_beranda_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "banner_beranda" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "idx_banner_beranda_sudah_terbit_urutan" ON "banner_beranda" USING btree ("sudah_terbit","urutan");--> statement-breakpoint
CREATE POLICY "banner_beranda_baca_anon_terbit" ON "banner_beranda" AS PERMISSIVE FOR SELECT TO "anon" USING (sudah_terbit = true);