# Task List: Kos Manager (working name)

Breakdown eksekusi untuk Claude Code. Kerjakan per fase, urut — tiap fase punya dependency ke fase sebelumnya kecuali ditandai paralel. Centang saat selesai. Referensi lengkap: `PRD.md`.

**Konvensi:** semua task mengikuti Vorca canonical stack (`docs/vorca-default-stack.md`). Jangan tambahkan dependency di luar PRD tanpa menandainya sebagai keputusan.

**Aturan khusus proyek ini — multi-tenant:** setiap query dan mutation wajib di-scope ke `organizationId` yang berasal dari sesi, **tidak pernah** dari input klien. Ini bukan polish di akhir — dibangun sejak Phase 2.

---

## Phase 0 — Project Setup
- [ ] Scaffold Next.js (latest, App Router, TS strict, `src/`) + pnpm
- [ ] Setup Tailwind + shadcn/ui, import brand palette (CSS variables)
- [ ] Setup Biome (lint + format), `@t3-oss/env-nextjs`
- [ ] Setup Drizzle + koneksi Postgres (local dev), config `DATABASE_URL`
- [ ] `.env.example` sesuai PRD §8
- [ ] Helper uang: semua nominal integer rupiah + formatter tampilan (`Rp1.500.000`), tanpa float

## Phase 1 — Data Layer  *(blocked by: Phase 0)*
- [ ] Definisikan Drizzle schema untuk semua entity di PRD §5 (Organization, Property, Room, Tenant, Tenancy, Invoice, InvoiceItem, Payment, Invitation)
- [ ] Index `organizationId` di semua tabel ber-tenant
- [ ] Unique constraint `(tenancyId, periodStart)` di `invoice` — pondasi idempotensi penerbitan tagihan
- [ ] Generate + jalankan migration awal
- [ ] Seed data dummy: 1 organisasi, 1 properti, 12 kamar, 8 tenancy aktif, tagihan campuran (lunas/menunggak/menunggu konfirmasi)

## Phase 2 — Auth & Tenant Isolation  *(blocked by: Phase 1)*
- [ ] Setup Better Auth + adapter Drizzle, email+password
- [ ] Sign-up publik hanya membuat role `owner` + otomatis membuat satu `organization`
- [ ] Role `tenant` hanya bisa lahir dari penerimaan undangan — tidak bisa lewat sign-up publik
- [ ] Auth middleware untuk next-safe-action yang meng-inject `organizationId` + `role` ke context
- [ ] Route guards: grup `(owner)` khusus owner, `(tenant)` khusus tenant
- [ ] **Test isolasi eksplisit:** owner org A tidak bisa membaca/mengubah data org B; tenant tidak bisa membaca tagihan tenant lain (harapkan 403/404)

## Phase 3 — Core Features  *(blocked by: Phase 2)*
> Satu sub-blok per fitur di PRD §3. Tiap fitur: server action (next-safe-action + Zod) → UI (shadcn + RHF) → acceptance criteria hijau.

### 3.1 Properti & Kamar (PRD Feature 1)
- [ ] CRUD properti
- [ ] CRUD kamar + bulk-create rentang kamar (mis. 01–20, harga seragam)
- [ ] Status kamar (`vacant` / `occupied` / `maintenance`) dengan transisi yang dijaga

### 3.2 Penyewa & Tenancy (PRD Feature 2)
- [ ] CRUD penyewa; normalisasi nomor HP ke E.164 (untuk link `wa.me`)
- [ ] Buat tenancy: snapshot `monthlyRent` dari kamar, set `dueDayOfMonth` (validasi 1–28)
- [ ] Cegah dua tenancy aktif pada satu kamar
- [ ] Checkout tenancy → kamar kembali `vacant`, riwayat tetap tersimpan

### 3.3 Undangan & Portal Penyewa (PRD Feature 3)
- [ ] Generate undangan (token di-hash, ada `expiresAt`) + halaman `invitation/[token]`
- [ ] Terima undangan → set password → tautkan `user` ke `tenant` yang benar
- [ ] Revoke & resend undangan
- [ ] Portal penyewa: daftar tagihan sendiri, detail kamar, kontak pemilik
- [ ] ⚠️ Butuh keputusan email — lihat Open Decisions

### 3.4 Tagihan Otomatis (PRD Feature 4) — **inti produk**
- [ ] Modul `lib/invoicing/`: hitung periode berikutnya & `dueDate` dari `dueDayOfMonth`, timezone Asia/Jakarta
- [ ] Route handler `/api/cron/generate-invoices`, dilindungi `CRON_SECRET`
- [ ] Idempotensi: jalankan job dua kali berturut-turut, pastikan tidak ada tagihan ganda (tes eksplisit)
- [ ] Transisi otomatis `unpaid` → `overdue` saat lewat jatuh tempo
- [ ] Tagihan manual + `addInvoiceItem` (denda, biaya perbaikan)
- [ ] Verifikasi: perubahan harga kamar tidak mengubah tagihan yang sudah terbit
- [ ] ⚠️ Butuh keputusan scheduler — lihat Open Decisions

### 3.5 Pembayaran & Bukti Transfer (PRD Feature 5)
- [ ] Upload bukti oleh penyewa (nominal + tanggal klaim + file)
- [ ] Owner: konfirmasi / tolak (dengan alasan) / catat pembayaran tunai langsung
- [ ] Dukung pembayaran parsial: status `paid` hanya saat total terkonfirmasi ≥ total tagihan
- [ ] Audit trail: siapa mencatat, siapa mengonfirmasi, kapan — tidak bisa dihapus diam-diam
- [ ] ⚠️ Butuh keputusan file storage — lihat Open Decisions

### 3.6 Dashboard Pemilik (PRD Feature 6)
- [ ] Kartu ringkasan: hunian, total belum lunas bulan berjalan, bukti menunggu konfirmasi
- [ ] Daftar tunggakan, urut dari paling lama telat
- [ ] Grid kamar dengan indikator status
- [ ] Filter per properti

### 3.7 Draft Pesan WA (PRD Feature 7)
- [ ] Modul `lib/wa/`: render template + placeholder tervalidasi (`{nama}`, `{kamar}`, `{periode}`, `{jumlah}`, `{jatuh_tempo}`)
- [ ] Tombol "Tagih via WA" → buka `wa.me` dengan teks terisi
- [ ] Editor template + instruksi transfer di halaman pengaturan
- [ ] Aksi massal: pilih beberapa tagihan → daftar link WA (bukan kirim otomatis)
- [ ] Catat `lastRemindedAt` saat link dibuka

### 3.8 Landing Page Publik (PRD Feature 8)
> Bisa dikerjakan **paralel** dengan 3.1–3.7 — statis, tidak menyentuh DB. Kerjakan saat menunggu Open Decision lain terjawab.
- [ ] Route group `(marketing)` di root path `/`, Server Component statis
- [ ] `lib/marketing/pricing.ts` — satu-satunya sumber nama tier & angka harga; isi placeholder bertanda
- [ ] Hero: eyebrow segmen, headline pertanyaan, subheadline, CTA → `/sign-up`, penegas "tanpa kartu kredit"
- [ ] Bagian perbandingan cara lama vs papan digital (dua kolom dipisah garis, menumpuk di mobile)
- [ ] Grid kamar di landing memakai token status **sama persis** dengan dashboard pemilik — ekstrak jadi komponen bersama, jangan duplikat warna
- [ ] Daftar 4 fitur bergaris atas (bukan kartu ikon bulat)
- [ ] Bagian harga 3 tier, satu ditandai "paling pas", dirender dari konstanta
- [ ] Halaman `/privasi` dan `/syarat`
- [ ] Metadata + `index` untuk `(marketing)`; `noindex` untuk `(owner)` & `(tenant)`
- [ ] Aksesibilitas: satu `h1`, ikon dekoratif `aria-hidden`, kontras memadai
- [ ] ⚠️ **Jangan deploy publik sebelum harga final** — lihat Open Decisions

## Phase 4 — Integrasi Eksternal  *(paralel dengan 3.3/3.5 setelah Open Decisions diputuskan)*
- [x] Transactional email untuk undangan — **Resend + React Email**, adapter dipilih otomatis saat `RESEND_API_KEY` ada, fallback ke console adapter
- [x] File storage untuk bukti transfer — **UploadThing** (UTApi langsung, bukan file router), adapter dipilih saat `UPLOADTHING_TOKEN` ada, fallback ke filesystem lokal
- [x] Scheduler penerbitan tagihan — **Vercel Cron** (`vercel.json`), schedule `0 17 * * *` (00:00 Jakarta tiap hari; generate jalan hanya di tgl 1, idempotent)
- [x] **Tidak ada payment gateway di v1** — Midtrans/Xendit hanya kalau scope v1 di-override eksplisit

## Phase 5 — Polish
- [x] Loading / empty / error states (loading.tsx + error.tsx untuk setiap route owner/tenant, not-found global)
- [x] Responsive check, mobile-first — bottom-tab nav untuk owner di mobile (sidebar tetap di md+)
- [x] Accessibility pass dasar (`lang="id"`, focus ring dari shadcn, aria-current di nav, aria-label di nav mobile, `role="alert"` untuk error form)
- [x] Audit SEO akhir landing page (robots.ts disallow untuk semua path non-marketing, sitemap.xml hanya untuk halaman publik, area app tetap noindex via segment metadata)
- [x] Format tanggal & mata uang lokal (id-ID) konsisten di seluruh UI (formatDateId/Short di lib/time.ts, semua call site share; formatRupiah sudah dari lib/money)

## Phase 6 — Deploy
- [ ] Swap `DATABASE_URL` ke Neon (prod), jalankan migration
- [ ] Deploy ke Vercel, set env production (termasuk `CRON_SECRET`)
- [ ] Pasang & verifikasi scheduled job jalan di prod
- [ ] Smoke test end-to-end: sign up owner → buat kamar → tempatkan penyewa → undang → tagihan terbit → penyewa upload bukti → owner konfirmasi

---

## Open Decisions (dari PRD §10)
- [ ] **Scheduler** penerbitan tagihan: Vercel Cron vs cron eksternal → blokir 3.4
- [ ] **File storage** bukti transfer: UploadThing vs Cloudflare R2 → blokir 3.5
- [ ] **Email provider** + domain pengirim untuk undangan → blokir 3.3
- [ ] **Model & angka harga** (satuan tagih + nominal) → struktur landing boleh dibangun, tapi blokir **peluncuran publik** 3.8
- [ ] **Nama produk & domain** final → blokir UI berlabel nama (3.8 + Phase 5)
- [ ] **Penanganan pindah kamar** — konfirmasi asumsi "akhiri + buat baru, proration manual" cukup untuk v1
- [ ] **Target angka success metrics** — tunggu pilot ditentukan, jangan diisi karangan
