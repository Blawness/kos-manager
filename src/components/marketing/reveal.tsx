"use client";

import type { CSSProperties, ElementType, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type RevealProps = {
  children: ReactNode;
  /** Jeda mulai animasi (ms) — dipakai untuk efek berurutan (stagger). */
  delay?: number;
  /** Jarak geser awal. `none` = fade saja (mis. untuk teks besar). */
  from?: "up" | "down" | "none";
  /** Skala awal, untuk kartu yang "tumbuh" saat masuk layar. */
  scale?: number;
  /** Elemen pembungkus; default `div`. */
  as?: ElementType;
  className?: string;
};

const OFFSET_Y: Record<NonNullable<RevealProps["from"]>, string> = {
  up: "1.25rem",
  down: "-1.25rem",
  none: "0rem",
};

/**
 * Membuka elemen saat pertama kali masuk viewport, sekali saja.
 *
 * Keadaan tersembunyi hidup di CSS (`.reveal`), bukan di React, supaya tidak
 * ada flash saat hydration. Tanpa JavaScript, `<noscript>` di marketing layout
 * memaksa semuanya terlihat, dan `prefers-reduced-motion` mematikan animasinya.
 */
export function Reveal({
  children,
  delay = 0,
  from = "up",
  scale = 1,
  as: Tag = "div",
  className,
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node || visible) return;

    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.05 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <Tag
      ref={ref}
      className={cn("reveal", className)}
      data-visible={visible ? "true" : undefined}
      style={
        {
          "--reveal-delay": `${delay}ms`,
          "--reveal-y": OFFSET_Y[from],
          "--reveal-scale": scale,
        } as CSSProperties
      }
    >
      {children}
    </Tag>
  );
}
