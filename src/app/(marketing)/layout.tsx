import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { MarketingHeader } from "@/components/marketing/marketing-header";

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
    siteName: "Kos Manager",
  },
  // Gambarnya sendiri datang dari berkas `opengraph-image.tsx` dan
  // `twitter-image.tsx` di segmen ini — Next yang menyisipkan tag-nya.
  twitter: {
    card: "summary_large_image",
    title: "Kos Manager — kelola tagihan kos tanpa buku tulis",
    description:
      "Aplikasi untuk pemilik kos: data kamar, tagihan otomatis tiap bulan, dan daftar tunggakan yang selalu terlihat.",
  },
};

const FOOTER_LINKS: {
  title: string;
  links: { href: string; label: string }[];
}[] = [
  {
    title: "Produk",
    links: [
      { href: "/#fitur", label: "Fitur" },
      { href: "/#cara-kerja", label: "Cara kerja" },
      { href: "/#harga", label: "Harga" },
      { href: "/#tanya", label: "Tanya jawab" },
    ],
  },
  {
    title: "Akun",
    links: [
      { href: "/sign-up", label: "Daftar" },
      { href: "/sign-in", label: "Masuk" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privasi", label: "Kebijakan privasi" },
      { href: "/syarat", label: "Syarat layanan" },
    ],
  },
];

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col">
      {/*
        Tanpa JavaScript, elemen ber-`.reveal` tidak akan pernah dibuka oleh
        IntersectionObserver — jadi paksa terlihat. Halaman tetap terbaca utuh.
      */}
      <noscript>
        <style>{".reveal{opacity:1!important;transform:none!important}"}</style>
      </noscript>

      <MarketingHeader />

      <main className="flex-1">{children}</main>

      <footer className="relative mt-24 border-t bg-muted/30">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-mint-500/60 to-transparent"
        />
        <div className="mx-auto w-full max-w-6xl px-4 py-12 md:px-6">
          <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold tracking-tight">
                <span
                  aria-hidden="true"
                  className="grid size-7 place-items-center rounded-lg bg-primary font-mono text-[11px] text-primary-foreground"
                >
                  KM
                </span>
                Kos Manager
              </p>
              <p className="mt-3 max-w-xs text-sm text-muted-foreground">
                Papan kendali sederhana untuk pemilik kos: kamar, tagihan, dan
                tunggakan dalam satu layar.
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                Kontak: [email belum ditetapkan] · [nomor belum ditetapkan]
              </p>
            </div>

            {FOOTER_LINKS.map((group) => (
              <nav key={group.title} aria-label={group.title}>
                <p className="text-xs font-medium tracking-wide text-foreground uppercase">
                  {group.title}
                </p>
                <ul className="mt-3 space-y-2">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="text-sm text-muted-foreground transition-colors hover:text-primary"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>

          <p className="mt-10 border-t pt-6 text-xs text-muted-foreground">
            © {new Date().getFullYear()} Kos Manager. Dibuat untuk pemilik kos
            di Indonesia.
          </p>
        </div>
      </footer>
    </div>
  );
}
