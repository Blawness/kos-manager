import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { auth } from "@/lib/auth";

/**
 * Owner route group guard. Requires a valid session with role "owner";
 * otherwise redirects. Tenants are sent to their own portal.
 */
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

  return <>{children}</>;
}
