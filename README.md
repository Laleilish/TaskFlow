# TaskFlow

Aplikasi manajemen tugas kuliah pribadi: daftar tugas per kategori mata kuliah,
deadline, prioritas, status, lampiran foto di deskripsi tugas, papan jadwal
mingguan (drag-and-drop), dan tema terang/gelap/sistem.

## Stack

- React 19 + TypeScript
- Tailwind CSS 4
- TanStack React Query
- Drizzle ORM + SQLite
- Zod
- Bun (build & runtime server)

## Menjalankan di lokal

Butuh [Bun](https://bun.sh) terpasang. Dari folder proyek ini:

```bash
bun install
bun run start
```

Lalu buka http://localhost:3000 di browser.

- `bun run start` = build client lalu jalankan server lokal.
- `bun run serve` = jalankan server saja (client sudah ter-build).
- Port bisa diganti lewat environment variable `PORT`, mis. `PORT=8080 bun run start`.
- Data tersimpan di file `data/taskflow.db` (SQLite) di folder `data/`,
  dibuat otomatis saat pertama jalan. Hapus file itu kalau mau mulai dari kosong.
- Versi lokal ini mulai dari database kosong dan tidak terhubung ke data
  TaskFlow hosted di Muse.

## Struktur

- `client/` — frontend React: entry `src/main.tsx`, shell aplikasi di
  `src/App.tsx`, halaman di `src/pages/`, komponen di `src/components/`,
  helper dan tipe di `src/lib/` dan `src/types.ts`, RPC client di `src/api.ts`
- `server/` — server actions (`src/actions.ts`), skema database
  (`src/schema.ts`), migrasi ter-embed (`src/migrations.ts`), halaman
  login/setup (`src/auth-pages.ts`), dan entry server lokal (`src/local.ts`)
- `api/actions.ts` — endpoint serverless Vercel (database Turso)
- `middleware.ts` — pemeriksaan cookie sesi untuk deploy Vercel (tampilan
  halaman login/setup ada di `server/src/auth-pages.ts`)
- `api/login.ts` / `api/logout.ts` — endpoint login/logout (kredensial dari env, sesi 30 hari)
- `drizzle/` — migrasi SQL database
- `vendor/space-sdk/` — pengganti lokal `@hatch/space-sdk` (SDK internal
  Muse tempat aplikasi ini awalnya dibangun) dengan permukaan API yang sama,
  supaya aplikasi bisa jalan di luar Muse

## Deploy gratis ke Vercel + Turso

Versi ini sudah disiapkan untuk Vercel: frontend jadi file statis,
server actions jalan sebagai serverless function di `api/actions.ts`,
dan databasenya Turso (SQLite cloud, tier gratis 5GB tanpa kartu kredit).
Skema dan migrasi yang sama dipakai apa adanya, diterapkan otomatis
saat function pertama kali jalan. Database Turso gratis diarsipkan
kalau 10 hari sama sekali tidak diakses, jadi buka TaskFlow-nya rutin.

Langkahnya:

1. Buat database di [turso.tech](https://turso.tech) (login pakai GitHub),
   lalu ambil **Database URL** (`libsql://...`) dan buat **auth token**
   dari dashboard database tersebut.
2. Push folder ini ke repo GitHub.
3. Di [vercel.com](https://vercel.com), **Add New Project**, import repo
   tersebut. Build command dan output directory sudah diatur di
   `vercel.json`, tidak perlu diubah.
4. Sebelum deploy, isi **Environment Variables** (lihat `.env.example`):
   - `TURSO_DATABASE_URL` dan `TURSO_AUTH_TOKEN` dari langkah 1.
   - `TASKFLOW_USER` dan `TASKFLOW_PASSWORD` untuk halaman login.
5. Deploy. Buka URL-nya, masuk lewat halaman login pakai username +
   password dari langkah 4 (sesi berlaku 30 hari; keluar lewat
   `/api/logout`), lalu TaskFlow siap dipakai dari mana saja.

Penting soal keamanan: URL Vercel itu publik, jadi kredensial login
(`TASKFLOW_USER`/`TASKFLOW_PASSWORD`) wajib diisi. Kalau `TASKFLOW_USER`/`TASKFLOW_PASSWORD` kosong, situs sengaja
ditutup dengan pesan penjelasan, bukan dibuka untuk umum. Jangan
commit file `.env` asli atau token Turso ke GitHub.

Data di Turso mulai dari kosong, terpisah dari data lokal maupun data
TaskFlow hosted di Muse.
