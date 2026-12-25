# MyRepublic Indonesia

Website MyRepublic Indonesia: katalog paket internet, promo, channel TV dan OTT, bantuan dan berlangganan langsung lewat WhatsApp, serta panel admin untuk mengelola konten.

## Teknologi

- Next.js 16 (App Router) dan React 19
- TypeScript
- Tailwind CSS 4 dan CSS Modules
- Supabase (PostgreSQL, Auth, Storage)
- Drizzle ORM dan Zod
- Vitest dan Playwright

Butuh Node.js 26.x.

## Menjalankan secara lokal

```bash
npm install
cp .env.example .env.local
npm run dev
```

Isi `.env.local` sesuai proyek Supabase yang dipakai. Daftar variabelnya ada di `.env.example`; nilai rahasia jangan pernah dimasukkan ke repo.

Untuk menyiapkan database:

```bash
npm run db:migrate
npm run db:seed
```

## Perintah yang sering dipakai

| Perintah              | Keterangan                   |
| --------------------- | ---------------------------- |
| `npm run dev`         | Server pengembangan          |
| `npm run build`       | Build produksi               |
| `npm run start`       | Menjalankan hasil build      |
| `npm run lint`        | ESLint                       |
| `npm run typecheck`   | Pemeriksaan tipe TypeScript  |
| `npm run format`      | Format kode dengan Prettier  |
| `npm test`            | Unit test (Vitest)           |
| `npm run test:e2e`    | Test end-to-end (Playwright) |
| `npm run db:generate` | Membuat migration dari skema |
| `npm run db:migrate`  | Menjalankan migration        |
| `npm run db:seed`     | Mengisi data awal            |

## Struktur folder

- `src/app/` — halaman publik dan panel admin
- `src/components/` — komponen antarmuka
- `src/lib/` — logika katalog, validasi, WhatsApp, dan admin
- `db/` — skema Drizzle, migration, dan seed
- `data/seed-data.json` — data awal katalog dan konten
- `tests/unit/` — unit test
- `tests/e2e/` — test end-to-end
- `public/` — aset statis

Panel admin ada di `/admin` dan hanya bisa diakses akun yang terdaftar sebagai admin, editor, atau viewer.
