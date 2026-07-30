# PRD: Kos Manager (working name)

**Version:** 1.0
**Date:** 2026-07-30
**Author:** Yudha / Vorca Studio — side project (produk sendiri, bukan kerjaan klien)
**Status:** Draft

---

## 1. Overview

### 1.1 Product Summary

Kos Manager adalah web app multi-tenant untuk **pemilik kos/kontrakan skala kecil–menengah** (kisaran 10–30 kamar) yang masih mengelola penghunian dan tagihan lewat buku tulis, catatan HP, atau spreadsheet. Pemilik mendaftar sendiri, mendaftarkan properti dan kamarnya, mencatat penyewa, lalu sistem menerbitkan tagihan sewa bulanan otomatis dan menampilkan siapa yang belum bayar.

Penyewa punya akun sendiri (diundang oleh pemilik) untuk melihat tagihan, mengunggah bukti transfer, dan melihat riwayat pembayaran. Pembayaran **tidak** diproses online di v1 — pemilik yang mengonfirmasi lunas. Notifikasi juga tidak dikirim otomatis: aplikasi menyusun draft pesan tagihan yang tinggal diklik pemilik untuk dibuka di WhatsApp.

Pembeda dari produk existing (Mamikos dkk) adalah fokusnya: ini **alat operasional pemilik**, bukan marketplace pencari kos.

### 1.2 Goals

- Pemilik bisa melihat status hunian dan tunggakan seluruh kamar dalam satu layar, tanpa membuka catatan manual.
- Tagihan sewa bulanan terbit otomatis tanpa pemilik harus mengingat tanggal jatuh tempo tiap penyewa.
- Penyewa bisa mengecek tagihan dan mengunggah bukti transfer sendiri, sehingga pemilik tidak lagi menerima bukti bayar tercecer di chat.
- Data terisolasi penuh per pemilik (multi-tenant), sehingga produk bisa dijual ke banyak pemilik tanpa rewrite data layer.

### 1.3 Non-Goals (Out of Scope for v1)

- **Payment gateway online** (Midtrans/Xendit). Pembayaran dicatat manual di v1. Reserved for later.
- **Pengiriman WhatsApp otomatis** via gateway (Fonnte/Wablas/WA Business API). v1 hanya menghasilkan draft pesan + link `wa.me`.
- **Marketplace / listing publik** untuk calon penyewa mencari kos.
- **Pencatatan meteran air & listrik per kamar** — tagihan v1 hanya sewa + biaya tambahan manual. Reserved for later.
- **Akuntansi penuh / laporan pajak.**
- **Manajemen multi-staff** (admin/penjaga kos dengan akun terpisah di bawah satu pemilik). v1: satu pemilik = satu akun.
- Mobile native app / AI-ML training (selalu out of scope untuk Vorca).

---

## 2. Users & Roles

| Role | Deskripsi | Akses inti |
|---|---|---|
| `owner` | Pemilik kos yang mendaftar sendiri. Menjadi pemilik satu tenant/organisasi. | CRUD properti, kamar, penyewa; terbitkan & konfirmasi tagihan; lihat dashboard & laporan; undang penyewa |
| `tenant` | Penyewa (anak kos) yang diundang pemilik lewat email. Terikat ke satu penyewaan aktif. | Lihat tagihan & riwayat pembayaran miliknya sendiri; unggah bukti transfer; lihat detail kamar & kontak pemilik |

**Aturan isolasi:** setiap query data harus di-scope ke `organizationId`. Seorang `tenant` hanya boleh membaca baris yang `tenancyId`-nya miliknya. Tidak ada role superadmin di v1.

---

## 3. Core Features (MVP)

### Feature 1: Registrasi Pemilik & Setup Properti

Pemilik mendaftar, otomatis dibuatkan satu organisasi, lalu diarahkan ke onboarding untuk membuat properti pertama dan kamar-kamarnya.

**Acceptance criteria:**
- [ ] Pemilik bisa sign up dengan email + password (Better Auth), dan satu record `organization` otomatis dibuat dengan dia sebagai owner.
- [ ] Pemilik bisa membuat properti (nama, alamat, catatan) — satu organisasi boleh punya lebih dari satu properti.
- [ ] Pemilik bisa menambah kamar satu per satu **dan** lewat bulk-create ("buat kamar 01–20 dengan harga X").
- [ ] Tiap kamar punya: nomor/nama, harga sewa bulanan, status (`vacant` / `occupied` / `maintenance`), catatan opsional.
- [ ] Pemilik dari organisasi A tidak bisa membaca atau memodifikasi properti/kamar organisasi B — dites eksplisit.

### Feature 2: Manajemen Penyewa & Penyewaan (Tenancy)

Menempatkan penyewa ke kamar, dengan tanggal mulai dan siklus tagih.

**Acceptance criteria:**
- [ ] Pemilik bisa membuat penyewa baru (nama, no. HP, email, kontak darurat opsional) dan menempatkannya ke kamar kosong.
- [ ] Penempatan membuat record `tenancy` berisi: kamar, penyewa, tanggal mulai, harga sewa saat itu (disalin dari kamar, agar perubahan harga kamar tidak mengubah kontrak berjalan), tanggal jatuh tempo bulanan (hari ke-N), deposit opsional.
- [ ] Kamar yang sudah `occupied` tidak bisa diisi tenancy aktif kedua.
- [ ] Pemilik bisa mengakhiri tenancy (checkout) dengan tanggal keluar; kamar otomatis kembali `vacant`.
- [ ] Riwayat tenancy per kamar tetap tersimpan setelah checkout (tidak dihapus).

### Feature 3: Undangan & Akun Penyewa

Penyewa mendapat akses ke portalnya sendiri.

**Acceptance criteria:**
- [ ] Pemilik bisa mengirim undangan ke email penyewa; sistem membuat token undangan berbatas waktu.
- [ ] Penyewa membuka link undangan, mengeset password, dan akunnya otomatis tertaut ke `tenancy` yang benar.
- [ ] Penyewa yang login hanya melihat data penyewaannya sendiri — mencoba mengakses tagihan penyewa lain menghasilkan 404/403.
- [ ] Penyewa tanpa undangan tidak bisa mendaftar sendiri lewat halaman sign-up publik (sign-up publik hanya untuk `owner`).
- [ ] Pemilik bisa mencabut/mengirim ulang undangan.

> Catatan: pengiriman email undangan butuh transactional email. Lihat §10 Open Questions.

### Feature 4: Tagihan Sewa Bulanan Otomatis

Inti produknya — pemilik tidak perlu mengingat siapa jatuh tempo kapan.

**Acceptance criteria:**
- [ ] Sistem menerbitkan `invoice` bulanan untuk setiap tenancy aktif, berisi: periode, jumlah sewa, tanggal jatuh tempo, status (`unpaid` / `partial` / `paid` / `overdue`).
- [ ] Penerbitan dijalankan oleh scheduled job harian yang memeriksa tenancy mana yang perlu tagihan periode berikutnya (idempoten — dijalankan dua kali tidak menggandakan tagihan).
- [ ] Pemilik bisa menerbitkan tagihan manual di luar siklus (mis. denda telat, biaya perbaikan) sebagai baris tambahan pada tagihan berjalan atau tagihan terpisah.
- [ ] Tagihan yang lewat jatuh tempo dan belum lunas otomatis berstatus `overdue`.
- [ ] Perubahan harga sewa kamar tidak mengubah tagihan yang sudah terbit.

### Feature 5: Pencatatan Pembayaran & Bukti Transfer

**Acceptance criteria:**
- [ ] Penyewa bisa mengunggah bukti transfer (gambar/PDF) ke satu tagihan, dengan nominal dan tanggal bayar yang dia klaim.
- [ ] Tagihan yang punya bukti belum terkonfirmasi tampil sebagai "menunggu konfirmasi" di dashboard pemilik.
- [ ] Pemilik bisa mengonfirmasi (tandai lunas / lunas sebagian) atau menolak bukti dengan alasan.
- [ ] Pemilik juga bisa mencatat pembayaran langsung tanpa bukti dari penyewa (mis. bayar tunai).
- [ ] Satu tagihan bisa punya beberapa pembayaran; status `paid` hanya saat total pembayaran terkonfirmasi ≥ jumlah tagihan.
- [ ] Semua perubahan status pembayaran tercatat (siapa, kapan) dan tidak bisa dihapus diam-diam.

### Feature 6: Dashboard Pemilik

**Acceptance criteria:**
- [ ] Ringkasan atas: jumlah kamar terisi vs kosong, total tagihan belum lunas bulan berjalan, jumlah bukti menunggu konfirmasi.
- [ ] Daftar tunggakan diurutkan dari yang paling lama telat.
- [ ] Tampilan denah/daftar kamar dengan indikator status (kosong / terisi lunas / terisi menunggak).
- [ ] Filter per properti kalau pemilik punya lebih dari satu.

### Feature 7: Draft Pesan Penagihan (WhatsApp)

Pengganti notifikasi otomatis di v1 — nol biaya, nol risiko nomor terblokir.

**Acceptance criteria:**
- [ ] Dari baris tagihan mana pun, pemilik bisa menekan "Tagih via WA" untuk membuka `wa.me/<nomor penyewa>` dengan teks tagihan yang sudah terisi (nama, kamar, periode, jumlah, jatuh tempo, instruksi transfer).
- [ ] Template pesan bisa diedit pemilik di pengaturan, dengan placeholder yang tervalidasi (mis. `{nama}`, `{kamar}`, `{periode}`, `{jumlah}`, `{jatuh_tempo}`).
- [ ] Tersedia aksi massal: pemilik memilih beberapa tagihan menunggak dan mendapat daftar link WA satu per satu (bukan pengiriman otomatis).
- [ ] Sistem mencatat kapan terakhir sebuah tagihan "ditagih", agar pemilik tahu mana yang sudah dihubungi.

### Feature 8: Landing Page Publik

Halaman marketing di root domain — pintu masuk sebelum sign-up. Dibangun di repo yang sama (route group `(marketing)`), bukan situs terpisah, supaya CTA langsung menyambung ke alur sign-up dan tidak ada dua codebase yang harus dijaga.

**Arah desain — sudah divalidasi lewat mockup, jangan diganti jadi template SaaS generik:**
Estetika buku besar / papan kunci: hairline rule sebagai pemisah (bukan kartu bertumpuk dan bayangan), angka pakai `--font-mono` rata kanan, satu warna aksen dengan makna (merah = menunggak), sudut tidak membulat kecuali pada kartu harga. Headline berupa pertanyaan yang benar-benar diucapkan pemilik kos, bukan klaim fitur.

**Struktur halaman (urut):**
1. Header tipis — wordmark, anchor ke Fitur & Harga, tombol Masuk.
2. Hero — eyebrow segmen ("untuk pemilik kos 10–30 kamar"), headline pertanyaan, subheadline satu kalimat, CTA utama + penegas "tanpa kartu kredit".
3. Perbandingan cara lama vs papan digital — dua kolom dipisah garis vertikal; kiri catatan berantakan, kanan grid kamar berwarna status.
4. Daftar fitur — 4 item, tiap item bergaris atas, ikon garis, judul, satu kalimat penjelas. Bukan kartu ikon bulat.
5. Harga — 3 tier, satu ditandai "paling pas".
6. Footer — kontak, kebijakan privasi, syarat layanan.

**Acceptance criteria:**
- [ ] Landing berada di route group `(marketing)` pada root path `/`, dirender sebagai Server Component statis (tanpa query DB).
- [ ] CTA utama mengarah ke `/sign-up`; tombol Masuk ke `/sign-in`.
- [ ] Grid kamar di bagian perbandingan memakai token status yang **sama persis** dengan dashboard pemilik, sehingga apa yang dijanjikan di landing identik dengan yang dilihat setelah masuk.
- [ ] Copy seluruhnya bahasa Indonesia, sentence case, tanpa istilah korporat ("solusi terintegrasi", "revolusi", "seamless").
- [ ] Responsif; dua kolom perbandingan menumpuk vertikal di mobile.
- [ ] Lolos Lighthouse dasar: teks punya kontras memadai, gambar/ikon dekoratif `aria-hidden`, ada satu `h1`.
- [ ] Halaman ini `index`-able; seluruh area `(owner)` dan `(tenant)` tetap `noindex`.
- [ ] **Bagian harga di-render dari satu konstanta terpusat** (`lib/marketing/pricing.ts`), bukan angka yang ditempel di JSX — supaya sekali ubah saat harga final.

**⚠️ Blocked sebagian:** angka harga dan nama tier **belum diputuskan** (lihat §10 Open Question #5). Bangun seluruh struktur dan copy-nya sekarang; isi konstanta harga dengan nilai bertanda placeholder yang jelas dan **jangan pernah** meng-deploy halaman ini ke publik sebelum Yudha menetapkan angka final. Coding agent tidak boleh mengarang angka harga sendiri.

**Non-goal halaman ini:** blog, halaman studi kasus, testimoni (belum ada pengguna — testimoni karangan adalah kebohongan, bukan placeholder), dan komparasi dengan kompetitor.

---

## 4. Tech Stack

> **Vorca canonical stack — WAJIB.** Sumber: `docs/vorca-default-stack.md`. AI agent: gunakan persis ini kecuali di-override eksplisit.

| Layer | Technology | Notes |
|---|---|---|
| Framework | Next.js (latest, App Router, Server Components default) | |
| Language | TypeScript (strict) | |
| Styling | Tailwind CSS + shadcn/ui | themed via CSS variables |
| ORM | **Drizzle ORM** | |
| Database | PostgreSQL — local dev: local Postgres · prod: **Neon** | swap `DATABASE_URL` per env |
| Auth | **Better Auth** | email+password; organization/multi-tenant scoping di layer aplikasi |
| Validation / Forms | Zod + React Hook Form (`@hookform/resolvers`) | |
| Server actions | next-safe-action | semua mutation lewat sini, dengan auth middleware yang meng-inject `organizationId` |
| Env validation | `@t3-oss/env-nextjs` | |
| Lint + format | Biome | |
| Icons | Lucide | |
| Package manager | pnpm | |
| Deployment | Vercel | |
| Payments | **Tidak ada di v1** (pencatatan manual). Kalau nanti dibuka: **Midtrans/Xendit**, bukan Stripe | |
| File upload (bukti transfer) | **Open decision** — UploadThing vs Cloudflare R2 | lihat §10 |
| Transactional email (undangan) | **Open decision** — Resend + React Email kandidat utama | lihat §10 |
| Scheduled job (terbit tagihan) | **Open decision** — Vercel Cron kandidat utama | lihat §10 |

---

## 5. Data Models

```typescript
// Semua tabel (kecuali user & organization) wajib punya organizationId untuk scoping.

type Organization = {
  id: string;              // UUID
  name: string;            // nama usaha kos milik owner
  ownerUserId: string;     // FK → user (Better Auth)
  waTemplate: string | null; // template pesan penagihan
  paymentInstructions: string | null; // teks rekening tujuan transfer
  createdAt: Date;
  updatedAt: Date;
};

type Property = {
  id: string;
  organizationId: string;  // FK
  name: string;
  address: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type Room = {
  id: string;
  organizationId: string;
  propertyId: string;      // FK
  label: string;           // "A-01"
  monthlyRent: number;     // simpan sebagai integer rupiah (hindari float)
  status: "vacant" | "occupied" | "maintenance";
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type Tenant = {
  id: string;
  organizationId: string;
  userId: string | null;   // FK → user, null sampai undangan diterima
  fullName: string;
  phone: string;           // format E.164 untuk link wa.me
  email: string | null;
  emergencyContact: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type Tenancy = {
  id: string;
  organizationId: string;
  roomId: string;
  tenantId: string;
  startDate: Date;
  endDate: Date | null;    // null = masih aktif
  monthlyRent: number;     // di-snapshot dari room saat dibuat
  dueDayOfMonth: number;   // 1–28 (hindari 29–31 agar aman tiap bulan)
  deposit: number | null;
  status: "active" | "ended";
  createdAt: Date;
  updatedAt: Date;
};

type Invoice = {
  id: string;
  organizationId: string;
  tenancyId: string;
  periodStart: Date;
  periodEnd: Date;
  dueDate: Date;
  totalAmount: number;     // = jumlah semua invoiceItem
  status: "unpaid" | "partial" | "paid" | "overdue";
  lastRemindedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

type InvoiceItem = {
  id: string;
  organizationId: string;
  invoiceId: string;
  description: string;     // "Sewa Agustus 2026", "Denda telat"
  amount: number;
  createdAt: Date;
};

type Payment = {
  id: string;
  organizationId: string;
  invoiceId: string;
  amount: number;
  paidAt: Date;            // tanggal bayar yang diklaim/dicatat
  method: "transfer" | "cash" | "other";
  proofFileUrl: string | null;
  status: "pending" | "confirmed" | "rejected";
  rejectionReason: string | null;
  recordedByUserId: string; // owner atau tenant yang meng-input
  confirmedByUserId: string | null;
  confirmedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

type Invitation = {
  id: string;
  organizationId: string;
  tenantId: string;
  email: string;
  token: string;           // hashed
  expiresAt: Date;
  acceptedAt: Date | null;
  createdAt: Date;
};
```

**Catatan implementasi:**
- Semua nominal uang disimpan sebagai **integer rupiah** (bukan float/decimal desimal), karena Rupiah tidak punya pecahan praktis.
- Index wajib: `(organizationId)` di semua tabel, `(tenancyId, periodStart)` unik di `invoice` untuk menjamin idempotensi penerbitan tagihan.

---

## 6. API / Server Actions

Semua mutation lewat **next-safe-action** dengan middleware auth yang meng-inject `organizationId` dari sesi. Tidak ada action yang menerima `organizationId` dari input klien.

| Action / Route | Method | Deskripsi | Auth |
|---|---|---|---|
| `createProperty` | server action | Buat properti baru | owner |
| `createRoom` / `bulkCreateRooms` | server action | Tambah kamar satuan / massal | owner |
| `updateRoom` | server action | Ubah label, harga, status, catatan | owner |
| `createTenant` | server action | Daftarkan penyewa baru | owner |
| `createTenancy` | server action | Tempatkan penyewa ke kamar kosong | owner |
| `endTenancy` | server action | Checkout, kamar kembali vacant | owner |
| `inviteTenant` | server action | Kirim undangan akun ke email penyewa | owner |
| `revokeInvitation` / `resendInvitation` | server action | Kelola undangan | owner |
| `/api/invitations/accept` | route handler (POST) | Terima undangan + set password | public (token) |
| `createManualInvoice` | server action | Terbitkan tagihan di luar siklus | owner |
| `addInvoiceItem` | server action | Tambah baris biaya ke tagihan | owner |
| `recordPayment` | server action | Catat pembayaran (tunai/transfer) | owner |
| `submitPaymentProof` | server action | Unggah bukti transfer | tenant |
| `confirmPayment` / `rejectPayment` | server action | Konfirmasi atau tolak bukti | owner |
| `markInvoiceReminded` | server action | Catat bahwa tagihan sudah ditagih | owner |
| `updateWaTemplate` | server action | Ubah template pesan penagihan | owner |
| `/api/cron/generate-invoices` | route handler (GET/POST) | Job harian penerbitan tagihan; idempoten; dilindungi secret header | system |

---

## 7. Project Structure

```text
src/
  app/
    (marketing)/
      page.tsx     # landing page, statis
      privasi/
      syarat/
    (auth)/
      sign-in/
      sign-up/
      invitation/[token]/
    (owner)/
      dashboard/
      properties/
      rooms/
      tenants/
      invoices/
      settings/
    (tenant)/
      portal/
        invoices/
    api/
      cron/generate-invoices/
      invitations/accept/
  components/
    ui/            # shadcn/ui primitives
  lib/
    db/
      index.ts
      schema.ts
    auth.ts        # Better Auth config
    actions/       # next-safe-action clients + middleware
    invoicing/     # logika periode, jatuh tempo, idempotensi
    wa/            # builder template pesan + link wa.me
    marketing/
      pricing.ts   # satu-satunya sumber angka & nama tier
drizzle/
  migrations/
```

---

## 8. Environment Variables

```env
# Database (Drizzle → local Postgres dev, Neon prod)
DATABASE_URL=

# Auth (Better Auth)
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=

# App
NEXT_PUBLIC_APP_URL=

# Cron protection (Vercel Cron / pemanggil eksternal)
CRON_SECRET=

# Transactional email — isi setelah Open Question §10 diputuskan
RESEND_API_KEY=

# File upload (bukti transfer) — isi setelah Open Question §10 diputuskan
UPLOADTHING_TOKEN=
```

---

## 9. Success Metrics

Belum ada baseline nyata — produk belum punya pengguna. Metrik di bawah harus difinalkan bersama pemilik kos pertama yang jadi pilot, bukan diasumsikan sekarang.

Kandidat metrik yang perlu diangkakan setelah pilot berjalan:
- Berapa persen tagihan bulan berjalan yang statusnya akurat tanpa koreksi manual pemilik.
- Berapa persen penyewa yang benar-benar mengaktifkan akun portalnya.
- Apakah pemilik masih membuka catatan manual/spreadsheet setelah 1 bulan pakai (indikator utama: kalau ya, produk gagal).

**Open:** target angka untuk tiap metrik di atas — butuh input Yudha setelah pilot ditentukan.

---

## 10. Open Questions

1. **Scheduled job untuk penerbitan tagihan.** Vercel Cron kandidat paling sederhana (sudah di stack Vercel), tapi batas frekuensi tergantung plan. Alternatif: cron eksternal memanggil route handler yang dilindungi `CRON_SECRET`. **Perlu keputusan sebelum Phase 3.**
2. **File storage untuk bukti transfer.** UploadThing (cepat dipasang, sudah disebut di stack sebagai opsional) vs Cloudflare R2 (lebih murah di volume besar, kamu sudah punya akses Cloudflare). **Perlu keputusan sebelum Feature 5.**
3. **Transactional email untuk undangan penyewa.** Resend + React Email kandidat utama dan sudah ada di daftar opsional stack. Butuh domain terverifikasi — pakai subdomain `vorcastudio.com` atau domain produk sendiri?
4. **Nama produk & domain** masih placeholder ("Kos Manager"). Perlu diputuskan sebelum ada UI berlabel nama.
5. **Model harga produk** — belum ditentukan, dan tidak boleh diasumsikan di dalam PRD ini. Perlu riset kesediaan bayar pemilik kos. Dua sumbu yang harus diputuskan: (a) satuan tagih — per properti, per kamar, atau per kamar terisi; (b) angkanya. **Ini sekarang memblokir peluncuran Feature 8 (landing page)** — strukturnya boleh dibangun, tapi halaman tidak boleh publik sebelum angka final. Isi `lib/marketing/pricing.ts` dengan placeholder bertanda sampai diputuskan.
6. **Timezone.** Semua tanggal jatuh tempo dan penerbitan tagihan diasumsikan **Asia/Jakarta (WIB)**; penyimpanan di DB UTC. Konfirmasi kalau ada rencana lintas zona waktu (kemungkinan besar tidak).
7. **Penanganan pindah kamar** (penyewa yang sama pindah ke kamar lain di tengah bulan) — v1 diasumsikan: akhiri tenancy lama, buat tenancy baru, proration ditangani manual lewat baris tagihan tambahan. Konfirmasi apakah ini cukup.
