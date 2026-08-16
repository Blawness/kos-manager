"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ReactNode } from "react";

/**
 * Pembungkus `next-themes` untuk seluruh aplikasi.
 *
 * Palet gelap sudah didefinisikan penuh di `globals.css` lewat kelas `.dark`,
 * jadi provider dipasang dengan `attribute="class"`. Tanpa provider ini semua
 * utility `dark:` di landing page maupun token `.dark` tidak pernah aktif.
 *
 * `defaultTheme="system"` membuat pilihan awal mengikuti setelan perangkat —
 * pemilik kos yang membuka aplikasi malam hari langsung dapat tampilan gelap
 * tanpa harus menyentuh tombol apa pun.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      // Transisi warna saat tema berganti membuat seluruh halaman "berkedip"
      // karena setiap elemen menganimasikan `background-color` sekaligus.
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
