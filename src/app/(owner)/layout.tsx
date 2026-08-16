import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { OwnerMobileNav } from "@/components/owner-mobile-nav";
import { OwnerNav } from "@/components/owner-nav";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Toaster } from "@/components/ui/sonner";
import { auth } from "@/lib/auth";

/**
 * Owner route group guard + app shell.
 *
 * Requires a valid session with role "owner"; otherwise redirects (tenants go
 * to their portal). Establishes the shared owner chrome — a hairline sidebar
 * on desktop, a fixed bottom-tab bar on mobile — that every owner feature
 * phase renders inside.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function OwnerLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/sign-in");
  }
  if (session.user.role !== "owner") {
    redirect("/portal");
  }

  const name = session.user.name ?? "Pemilik";

  return (
    <div className="flex min-h-svh">
      <aside className="hidden w-56 shrink-0 flex-col border-r bg-sidebar md:flex">
        <div className="flex h-14 items-center border-b px-4">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 text-sm font-semibold tracking-tight"
          >
            <span
              aria-hidden="true"
              className="grid size-7 place-items-center rounded-lg bg-primary font-mono text-[11px] text-primary-foreground"
            >
              KM
            </span>
            Kos Manager
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          <OwnerNav />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b bg-background/85 px-4 backdrop-blur-md md:px-6">
          <span className="flex items-center gap-2 text-sm font-semibold md:hidden">
            <span
              aria-hidden="true"
              className="grid size-7 place-items-center rounded-lg bg-primary font-mono text-[11px] text-primary-foreground"
            >
              KM
            </span>
            Kos Manager
          </span>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {name}
            </span>
            <ThemeToggle />
            <SignOutButton />
          </div>
        </header>
        {/* Bottom padding leaves room for the mobile bottom-nav. */}
        <main className="flex-1 p-4 pb-24 md:p-6 md:pb-6">{children}</main>
      </div>
      <OwnerMobileNav />
      <Toaster />
    </div>
  );
}
