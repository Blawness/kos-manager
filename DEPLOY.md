# Deploy runbook

Live URL: **https://kos-manager-xi.vercel.app**

## Status saat commit terakhir

- ✅ Build sukses, deployed ke production
- ✅ 4 env var ter-set: `BETTER_AUTH_SECRET`, `CRON_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`
- ✅ Halaman publik (`/`, `/sign-up`, `/sign-in`, `/robots.txt`, `/sitemap.xml`) render normal
- ❌ **`DATABASE_URL` belum diset** — submit form apapun akan crash
- ⚠️ `RESEND_API_KEY` + `EMAIL_FROM` belum diset — invitation email gak terkirim real
- ⚠️ `UPLOADTHING_TOKEN` belum diset — upload bukti transfer akan hilang (local FS di Vercel = ephemeral)

## Yang harus lo lakuin

### 1. Setup Neon Postgres (5 menit)

1. Buka https://neon.tech, bikin project baru
2. Copy connection string dari dashboard (pilih branch `main`, role `neondb_owner`)
3. Set di Vercel:
   ```sh
   vercel env add DATABASE_URL production
   # paste connection string saat prompt
   ```
4. Trigger migrate ke prod database:
   ```sh
   # Dari local, dengan DATABASE_URL prod di env
   DATABASE_URL='<neon-conn-string>' pnpm db:migrate
   ```
   Atau pakai Neon SQL editor untuk run `drizzle/*.sql` manual.
5. Redeploy:
   ```sh
   vercel deploy --prod --yes
   ```

### 2. (Opsional tapi recommended) Resend + UploadThing

```sh
# Resend — daftar di resend.com, verifikasi domain, buat API key
vercel env add RESEND_API_KEY production
vercel env add EMAIL_FROM production
# value: "Kos Manager <noreply@domain-lo.id>"

# UploadThing — daftar di uploadthing.com, bikin app, copy token
vercel env add UPLOADTHING_TOKEN production

vercel deploy --prod --yes
```

Tanpa ini app jalan tapi: (a) undangan cetak di server log (cuma useful untuk debug), (b) bukti transfer upload hilang tiap cold start.

### 3. Verifikasi

- Buka https://kos-manager-xi.vercel.app/sign-up
- Daftar akun owner pertama
- Cek inbox (kalau Resend aktif) — gak ada email karena owner sign-up gak butuh invitation
- Login → harusnya redirect ke `/dashboard`
- Cek Vercel dashboard tab "Crons" — `0 17 * * *` harus muncul

### 4. Smoke test E2E

Sesuai `tasks.md` Phase 6:
- Sign up owner
- Buat 1 property, 1 kamar
- Tambah 1 tenant → undang via email (kalau Resend aktif)
- Tenant set password → portal terbuka
- Klik "Generate now" di tagihan (atau tunggu cron tengah malam)
- Tenant upload bukti → owner konfirmasi → status `paid`

## Vercel CLI cheat sheet

```sh
vercel ls                              # list deployments
vercel env ls                          # list env (values di-mask)
vercel env rm DATABASE_URL production  # hapus env
vercel logs <deployment-url>           # tail logs
vercel rollback                        # balik ke deploy sebelumnya kalau ada masalah
```

## Rollback plan

Kalau deploy ngerusak apa-apa:
```sh
vercel rollback
```
Itu balikin production ke deployment sebelumnya (instant, no rebuild).
