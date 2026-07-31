import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import {
  createSafeActionClient,
  DEFAULT_SERVER_ERROR_MESSAGE,
} from "next-safe-action";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { organization, tenant } from "@/lib/db/schema";

/**
 * Expected, user-facing action errors. The message is forwarded to the client
 * as `serverError`; anything else is masked with a generic message so we never
 * leak internals.
 */
export class ActionError extends Error {}

/**
 * Base client. Unexpected errors are masked; ActionError messages pass through.
 */
export const actionClient = createSafeActionClient({
  handleServerError(e) {
    if (e instanceof ActionError) {
      return e.message;
    }
    console.error("Action error:", e);
    return DEFAULT_SERVER_ERROR_MESSAGE;
  },
});

/**
 * Resolves the current Better Auth session from request headers. Returns null
 * when unauthenticated.
 */
async function getCurrentSession() {
  return auth.api.getSession({ headers: await headers() });
}

/**
 * Owner-only action client.
 *
 * Enforces: valid session AND role === "owner". Injects `userId` and
 * `organizationId` resolved FROM THE DATABASE using the session's user id —
 * never from client input.
 */
export const ownerActionClient = actionClient.use(async ({ next }) => {
  const sessionData = await getCurrentSession();
  if (!sessionData) {
    throw new ActionError("Anda harus masuk terlebih dahulu.");
  }

  const { user } = sessionData;
  if (user.role !== "owner") {
    throw new ActionError("Akses ditolak. Halaman ini hanya untuk pemilik.");
  }

  const [org] = await db
    .select({ id: organization.id, name: organization.name })
    .from(organization)
    .where(eq(organization.ownerUserId, user.id))
    .limit(1);

  if (!org) {
    throw new ActionError("Organisasi tidak ditemukan untuk akun ini.");
  }

  return next({
    ctx: {
      userId: user.id,
      organizationId: org.id,
      organizationName: org.name,
    },
  });
});

/**
 * Tenant-only action client.
 *
 * Enforces: valid session AND role === "tenant". Injects `userId`, `tenantId`,
 * and `organizationId` resolved FROM THE DATABASE using the session's user id.
 */
export const tenantActionClient = actionClient.use(async ({ next }) => {
  const sessionData = await getCurrentSession();
  if (!sessionData) {
    throw new ActionError("Anda harus masuk terlebih dahulu.");
  }

  const { user } = sessionData;
  if (user.role !== "tenant") {
    throw new ActionError("Akses ditolak. Halaman ini hanya untuk penyewa.");
  }

  const [row] = await db
    .select({
      tenantId: tenant.id,
      organizationId: tenant.organizationId,
    })
    .from(tenant)
    .where(eq(tenant.userId, user.id))
    .limit(1);

  if (!row) {
    throw new ActionError("Data penyewa tidak ditemukan untuk akun ini.");
  }

  return next({
    ctx: {
      userId: user.id,
      tenantId: row.tenantId,
      organizationId: row.organizationId,
    },
  });
});
