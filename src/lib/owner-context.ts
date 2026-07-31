import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { organization } from "@/lib/db/schema";

/**
 * Server-component counterpart to `ownerActionClient`: resolves the current
 * owner session and their organization from the DB. Redirects unauthenticated
 * users to sign-in and non-owners to the tenant portal. Use this in owner
 * pages to obtain a trusted `organizationId` for the scoped query helpers —
 * never take the org id from the URL or client input.
 */
export async function requireOwnerContext() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/sign-in");
  }
  if (session.user.role !== "owner") {
    redirect("/portal");
  }

  const [org] = await db
    .select({ id: organization.id, name: organization.name })
    .from(organization)
    .where(eq(organization.ownerUserId, session.user.id))
    .limit(1);

  if (!org) {
    redirect("/sign-in");
  }

  return {
    userId: session.user.id,
    organizationId: org.id,
    organizationName: org.name,
    userName: session.user.name ?? "Pemilik",
  };
}
