# Handoff: Kos Manager → Claude Code

> Paste blok di bawah ke Claude Code di root folder project. Taruh `PRD.md` dan `tasks.md` di root yang sama sebelum menjalankan.

---

Kamu akan membangun **Kos Manager**, sebuah web app multi-tenant untuk pemilik kos/kontrakan skala kecil (10–30 kamar) mengelola kamar, penyewa, dan tagihan sewa bulanan — dengan portal terpisah untuk penyewa, plus landing page publik di repo yang sama.

**Baca dulu sebelum menulis kode apa pun:**
1. `PRD.md` — spec produk lengkap (fitur, data model, API, struktur, env).
2. `tasks.md` — urutan eksekusi per fase. Kerjakan berurutan, hormati dependency antar fase.

**Tech stack — WAJIB, jangan menyimpang:**
Next.js (latest, App Router, Server Components default) · TypeScript strict · Tailwind + shadcn/ui · **Drizzle ORM** · PostgreSQL (local dev → **Neon** prod, swap `DATABASE_URL`) · **Better Auth** · Zod + React Hook Form · next-safe-action · `@t3-oss/env-nextjs` · Biome · Lucide · pnpm · Vercel. Jangan pakai Prisma, Supabase, NextAuth, atau Clerk.

**Batasan scope v1 — jangan diperluas sendiri:**
- **Tidak ada payment gateway.** Pembayaran dicatat manual oleh pemilik. Jangan pasang Midtrans/Xendit/Stripe.
- **Tidak ada pengiriman WhatsApp otomatis.** Aplikasi hanya menyusun draft pesan + link `wa.me`. Jangan integrasikan Fonnte/Wablas/WA Business API.
- Tidak ada marketplace publik, tidak ada pencatatan meteran air/listrik, tidak ada multi-staff di bawah satu pemilik.

**Tiga hal yang paling gampang salah di proyek ini — perhatikan:**
1. **Isolasi multi-tenant.** `organizationId` selalu diambil dari sesi lewat middleware next-safe-action, **tidak pernah** dari input klien. Tenant hanya boleh membaca datanya sendiri. Bangun ini di Phase 2, bukan ditambal di akhir.
2. **Idempotensi penerbitan tagihan.** Job harian yang jalan dua kali tidak boleh menghasilkan tagihan ganda — dijaga oleh unique constraint `(tenancyId, periodStart)`, bukan hanya oleh logika aplikasi. Tulis tesnya.
3. **Harga produk belum ada.** Landing page (PRD Feature 8) punya bagian harga, tapi angkanya belum diputuskan. Isi `lib/marketing/pricing.ts` dengan placeholder yang jelas terbaca sebagai placeholder. **Jangan mengarang nominal, nama tier, atau batas kamar per tier** — itu keputusan bisnis, bukan detail implementasi.

**Landing page — arah desain sudah ditetapkan, jangan diganti:**
Estetika buku besar / papan kunci, bukan template SaaS. Hairline rule sebagai pemisah (bukan kartu bertumpuk + bayangan), angka pakai font mono rata kanan, satu warna aksen yang membawa makna (merah = menunggak), tanpa gradien dan tanpa sudut membulat kecuali kartu harga. Copy bahasa Indonesia, sentence case, tanpa istilah korporat. Grid kamar di landing wajib memakai komponen/token status yang sama dengan dashboard pemilik — ekstrak jadi komponen bersama, jangan duplikat nilai warna. Tanpa testimoni: produk belum punya pengguna.

**Konvensi teknis:**
- Semua nominal uang = **integer rupiah**, tidak ada float/decimal. Format tampilan di layer UI (`id-ID`).
- Tanggal disimpan UTC, semua logika jatuh tempo dihitung di **Asia/Jakarta**.
- `dueDayOfMonth` dibatasi 1–28 agar valid di semua bulan.

**Cara kerja:**
- Mulai dari `tasks.md` Phase 0, kerjakan turun. Update checklist saat selesai.
- Untuk tiap fitur, penuhi acceptance criteria di `PRD.md` §3 sebelum lanjut.
- Kalau ketemu keputusan di luar stack (lihat PRD §10 Open Questions — scheduler, file storage, email provider), **berhenti dan tanya** — jangan asal pilih, dan jangan diam-diam pakai Supabase.
- Commit per fase dengan pesan yang jelas.

**Scaffold & run — WAJIB, jangan improvisasi tooling:**
- Scaffold dengan `pnpm create next-app@latest` (App Router, TS, Tailwind, `src/`). JANGAN bikin config webpack/server custom atau ganti bundler.
- Package manager **pnpm** saja — jangan campur npm/yarn (jangan commit `package-lock.json`/`yarn.lock`).
- Dev server: **`pnpm dev`** (default port 3000). JANGAN tulis `server.js`, Express, atau static-server sendiri — Next.js sudah punya dev & prod server. Kalau port bentrok, pakai `pnpm dev -p 3001`, bukan bikin server baru.
- Env: copy `.env.example` → `.env.local`, isi sesuai PRD §8. Jangan hardcode secret.
- Sebelum bilang "selesai" per fase: pastikan `pnpm build` lulus dan `pnpm dev` kebuka tanpa error.

Mulai dengan mengonfirmasi rencana Phase 0, lalu jalan.
