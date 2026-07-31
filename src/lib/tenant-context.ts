import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { tenant } from "@/lib/db/schema";

/**
 * Server-component counterpart to `tenantActionClient`: resolves the current
 * tenant session and their tenant/organization ids from the DB. Redirects
 * unauthenticated users to sign-in and non-tenants to the owner dashboard.
 * Use this in tenant portal pages to obtain a trusted `tenantId` +
 * `organizationId` for the scoped query helpers — never from the URL/client.
 */
export async function requireTenantContext() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/sign-in");
  }
  if (session.user.role !== "tenant") {
    redirect("/dashboard");
  }

  const [row] = await db
    .select({
      tenantId: tenant.id,
      organizationId: tenant.organizationId,
      fullName: tenant.fullName,
    })
    .from(tenant)
    .where(eq(tenant.userId, session.user.id))
    .limit(1);

  if (!row) {
    // Authenticated tenant with no linked tenant record — nothing to show.
    redirect("/sign-in");
  }

  return {
    userId: session.user.id,
    tenantId: row.tenantId,
    organizationId: row.organizationId,
    tenantName: row.fullName,
    userName: session.user.name ?? row.fullName,
  };
}
