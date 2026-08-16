"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/#fitur", label: "Fitur" },
  { href: "/#cara-kerja", label: "Cara kerja" },
  { href: "/#harga", label: "Harga" },
  { href: "/#tanya", label: "Tanya jawab" },
];

/**
 * Header marketing: menempel di atas, mengeras saat halaman digulir, dan
 * menampilkan progres baca tipis di tepi bawahnya. Menu ponsel dibuka/tutup
 * dengan animasi dan bisa ditutup dengan Escape.
 */
export function MarketingHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const max =
        document.documentElement.scrollHeight - window.innerHeight || 1;
      const ratio = Math.min(Math.max(window.scrollY / max, 0), 1);
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${ratio})`;
      }
      setScrolled(window.scrollY > 8);
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = useCallback(() => setOpen(false), []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-[background-color,border-color,backdrop-filter,box-shadow] duration-300",
        scrolled || open
          ? "border-b bg-background/80 shadow-[0_1px_0_0_color-mix(in_oklch,var(--color-mint-600)_12%,transparent)] backdrop-blur-xl"
          : "border-b border-transparent bg-background/0",
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 md:px-6">
        <Link
          href="/"
          onClick={close}
          className="group flex items-center gap-2 text-sm font-semibold tracking-tight"
        >
          <span
            aria-hidden="true"
            className="relative grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105"
          >
            <span className="font-mono text-[11px] leading-none">KM</span>
          </span>
          Kos Manager
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="relative rounded-md px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground after:absolute after:inset-x-3 after:bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 hover:after:scale-x-100"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/sign-in"
            className="hidden rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:inline-flex"
          >
            Masuk
          </Link>
          <Link
            href="/sign-up"
            className="sheen relative inline-flex items-center overflow-hidden rounded-lg bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground transition-all duration-300 hover:shadow-[0_6px_20px_-6px_var(--color-mint-500)] hover:brightness-110 active:translate-y-px"
          >
            Coba gratis
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="menu-marketing"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:hidden"
          >
            {open ? (
              <X aria-hidden className="size-5" />
            ) : (
              <Menu aria-hidden className="size-5" />
            )}
          </button>
        </div>
      </div>

      <div
        id="menu-marketing"
        hidden={!open}
        className="overflow-hidden border-t md:hidden"
      >
        <nav className="mx-auto flex w-full max-w-6xl flex-col px-4 py-2 md:px-6">
          {NAV_LINKS.map((link, index) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={close}
              style={{ "--reveal-delay": `${index * 45}ms` } as CSSProperties}
              className="reveal rounded-md px-2 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              data-visible={open ? "true" : undefined}
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/sign-in"
            onClick={close}
            className="rounded-md px-2 py-2.5 text-sm font-medium sm:hidden"
          >
            Masuk
          </Link>
        </nav>
      </div>

      <div
        aria-hidden="true"
        ref={progressRef}
        className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-gradient-to-r from-mint-600 via-mint-400 to-mint-600"
      />
    </header>
  );
}
