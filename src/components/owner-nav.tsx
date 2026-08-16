"use client";

import {
  Building2,
  LayoutDashboard,
  Receipt,
  Settings,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  /** Not yet implemented — rendered disabled as a placeholder. */
  disabled?: boolean;
};

/**
 * Owner navigation model. Later phases flip `disabled` off as their routes
 * land. "Kamar" is intentionally absent as a top-level item — rooms live inside
 * a property's detail page.
 */
export const OWNER_NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/properties", label: "Properti", icon: Building2 },
  { href: "/tenants", label: "Penyewa", icon: Users },
  { href: "/invoices", label: "Tagihan", icon: Receipt },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function OwnerNav() {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-0.5 px-2" aria-label="Navigasi utama">
      {OWNER_NAV_ITEMS.map((item) => {
        const Icon = item.icon;

        if (item.disabled) {
          return (
            <span
              key={item.href}
              aria-disabled="true"
              className="flex cursor-not-allowed items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground/50"
              title="Segera hadir"
            >
              <Icon className="size-4" />
              {item.label}
            </span>
          );
        }

        const active = isActive(pathname, item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
              // Aktif memakai warna merek, bukan abu netral: ini satu-satunya
              // penanda posisi di aplikasi, dan `accent` sudah berpasangan
              // dengan `accent-foreground` di kedua tema.
              active
                ? "bg-accent font-medium text-accent-foreground"
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
            )}
          >
            <Icon
              className={cn("size-4", active ? "text-primary" : undefined)}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
