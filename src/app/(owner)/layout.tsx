import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { OwnerNav } from "@/components/owner-nav";
import { SignOutButton } from "@/components/sign-out-button";
import { Toaster } from "@/components/ui/sonner";
import { auth } from "@/lib/auth";

/**
 * Owner route group guard + app shell.
 *
 * Requires a valid session with role "owner"; otherwise redirects (tenants go
 * to their portal). Establishes the shared owner chrome — a hairline sidebar +
 * topbar — that every owner feature phase renders inside.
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
    <div className="flex min-h-screen">
      <aside className="hidden w-56 shrink-0 flex-col border-r md:flex">
        <div className="flex h-14 items-center border-b px-4">
          <Link
            href="/dashboard"
            className="text-sm font-semibold tracking-tight"
          >
            Kos Manager
          </Link>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          <OwnerNav />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b px-4 md:px-6">
          <span className="text-sm font-semibold md:hidden">Kos Manager</span>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{name}</span>
            <SignOutButton />
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
      <Toaster />
    </div>
  );
}
