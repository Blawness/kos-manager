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

/**
 * Mobile bottom-tab navigation for the owner app. Mirrors `OwnerNav` but
 * rendered as a fixed bottom bar — the only way to reach the main sections
 * from a phone, since the desktop sidebar is `hidden md:flex`. Hidden on
 * `md+` where the sidebar takes over.
 *
 * Visual rules follow the rest of the design system: hairline border at the
 * top (no shadow), one accent weight on the active item, mono icons sized to
 * match the sidebar.
 */

type MobileNavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
};

const MOBILE_NAV_ITEMS: MobileNavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/properties", label: "Properti", icon: Building2 },
  { href: "/tenants", label: "Penyewa", icon: Users },
  { href: "/invoices", label: "Tagihan", icon: Receipt },
  { href: "/settings", label: "Atur", icon: Settings },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") {
    return pathname === "/dashboard";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function OwnerMobileNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background md:hidden"
      aria-label="Navigasi utama (mobile)"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-between">
        {MOBILE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 py-2 text-[0.7rem] transition-colors",
                  active
                    ? "font-medium text-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-0.5 w-8 rounded-full transition-colors",
                    active ? "bg-primary" : "bg-transparent",
                  )}
                />
                <Icon className="size-4" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
      {/* Respect the iOS home-indicator safe area without affecting Android. */}
      <div className="pb-[env(safe-area-inset-bottom)]" />
    </nav>
  );
}
