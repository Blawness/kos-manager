import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { env } from "@/env";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Basis untuk semua URL relatif di metadata (og:image, canonical, …).
  // Tanpa ini Next merender og:image sebagai path relatif, dan WhatsApp
  // maupun crawler lain tidak bisa mengambilnya.
  metadataBase: new URL(env.NEXT_PUBLIC_APP_URL),
  title: "Kos Manager",
  description:
    "Aplikasi pengelola kos: data kamar, tagihan otomatis, dan tunggakan yang selalu terlihat.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // `suppressHydrationWarning`: next-themes menulis kelas tema ke <html>
    // sebelum React hydrate, jadi markup server dan klien memang berbeda di
    // elemen ini. Peringatannya hanya berlaku satu tingkat, bukan ke isi.
    <html
      lang="id"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
