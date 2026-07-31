import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { auth } from "@/lib/auth";

/**
 * Tenant route group guard. Requires a valid session with role "tenant";
 * otherwise redirects. Owners are sent to their dashboard.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function TenantLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect("/sign-in");
  }
  if (session.user.role !== "tenant") {
    redirect("/dashboard");
  }

  return <>{children}</>;
}
