"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Tombol ganti tema terang/gelap.
 *
 * Tema awal mengikuti setelan perangkat (`system`); begitu tombol ditekan
 * pilihan pengguna disimpan `next-themes` dan menang atas setelan perangkat.
 *
 * Tema sebenarnya baru diketahui di klien, jadi sebelum `mounted` tombol
 * dirender sebagai kotak kosong dengan ukuran yang sama. Ini mencegah
 * hydration mismatch sekaligus menjaga tata letak header tidak bergeser.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const isDark = resolvedTheme === "dark";

  const baseClassName = cn(
    "inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
    className,
  );

  if (!mounted) {
    return <div aria-hidden="true" className={baseClassName} />;
  }

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Beralih ke tema terang" : "Beralih ke tema gelap"}
      title={isDark ? "Tema terang" : "Tema gelap"}
      className={baseClassName}
    >
      {isDark ? (
        <SunIcon aria-hidden className="size-[1.15rem]" />
      ) : (
        <MoonIcon aria-hidden className="size-[1.15rem]" />
      )}
    </button>
  );
}
