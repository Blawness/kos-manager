"use client";

import { useEffect, useRef, useState } from "react";

type CountUpProps = {
  /** Angka akhir yang dihitung menuju. */
  to: number;
  /** Durasi animasi (ms). */
  duration?: number;
  /** Teks yang menempel sebelum/sesudah angka (mis. "%", "×", "menit"). */
  prefix?: string;
  suffix?: string;
};

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * Menghitung naik dari 0 ke `to` saat masuk viewport.
 *
 * Render pertama (server & sebelum terlihat) langsung menampilkan angka akhir,
 * sehingga nilai tetap benar tanpa JavaScript dan tidak ada mismatch hydration —
 * animasi baru mengambil alih setelah observer menyala.
 */
export function CountUp({
  to,
  duration = 1400,
  prefix = "",
  suffix = "",
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(to);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduced || typeof IntersectionObserver === "undefined") return;

    let frame = 0;
    let start = 0;

    const step = (now: number) => {
      if (!start) start = now;
      const progress = Math.min((now - start) / duration, 1);
      setValue(Math.round(easeOut(progress) * to));
      if (progress < 1) frame = requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.disconnect();
          setValue(0);
          frame = requestAnimationFrame(step);
        }
      },
      { threshold: 0.4 },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [to, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {value.toLocaleString("id-ID")}
      {suffix}
    </span>
  );
}
