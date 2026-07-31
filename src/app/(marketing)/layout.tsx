import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Public marketing shell. This route group is the only indexable part of the
 * app — the (owner) and (tenant) groups set `robots: noindex`.
 */
export const metadata: Metadata = {
  title: "Kos Manager — kelola tagihan kos tanpa buku tulis",
  description:
    "Aplikasi untuk pemilik kos: data kamar, tagihan otomatis tiap bulan, dan daftar tunggakan yang selalu terlihat.",
  robots: { index: true, follow: true },
  openGraph: {
    title: "Kos Manager — kelola tagihan kos tanpa buku tulis",
    description:
      "Aplikasi untuk pemilik kos: data kamar, tagihan otomatis tiap bulan, dan daftar tunggakan yang selalu terlihat.",
    type: "website",
    locale: "id_ID",
  },
};

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4 md:px-6">
          <Link href="/" className="text-sm font-semibold tracking-tight">
            Kos Manager
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link
              href="/#fitur"
              className="hidden text-muted-foreground hover:text-foreground sm:inline"
            >
              Fitur
            </Link>
            <Link
              href="/#harga"
              className="hidden text-muted-foreground hover:text-foreground sm:inline"
            >
              Harga
            </Link>
            <Link
              href="/sign-in"
              className="border border-foreground px-3 py-1 font-medium hover:bg-muted"
            >
              Masuk
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between md:px-6">
          <div>
            <p className="font-semibold text-foreground">Kos Manager</p>
            <p className="mt-1">
              Kontak: [email belum ditetapkan] · [nomor belum ditetapkan]
            </p>
          </div>
          <nav className="flex gap-4">
            <Link href="/privasi" className="hover:text-foreground">
              Kebijakan privasi
            </Link>
            <Link href="/syarat" className="hover:text-foreground">
              Syarat layanan
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
