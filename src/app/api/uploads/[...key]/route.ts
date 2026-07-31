import { eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  getInvoiceByIdForOrg,
  getInvoiceByIdForTenant,
} from "@/lib/db/queries";
import { organization, tenant } from "@/lib/db/schema";
import { storage } from "@/lib/storage";

/**
 * GET /api/uploads/[...key] — authorized serving of payment-proof files.
 *
 * Proof keys are `<organizationId>/<invoiceId>/<file>`. Access is granted ONLY
 * to:
 *   - the OWNER of the invoice's organization, or
 *   - the TENANT who owns the invoice.
 * Everyone else (unauthenticated, wrong org, wrong tenant) gets 404 — we never
 * confirm a file's existence to an unauthorized caller. The storage adapter
 * additionally refuses any key that escapes the uploads root (path traversal).
 */

/** Not found / not authorized. Same 404 for both to avoid leaking existence. */
function notFound(): NextResponse {
  return NextResponse.json({ error: "Tidak ditemukan." }, { status: 404 });
}

export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/api/uploads/[...key]">,
): Promise<NextResponse> {
  const { key: segments } = await ctx.params;
  const key = segments.map((s) => decodeURIComponent(s)).join("/");

  // Key layout: <organizationId>/<invoiceId>/<file>. Anything else is invalid.
  if (segments.length < 3) {
    return notFound();
  }
  const [keyOrgId, keyInvoiceId] = segments;

  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) {
    return notFound();
  }

  const { user } = session;
  let authorized = false;

  if (user.role === "owner") {
    const [org] = await db
      .select({ id: organization.id })
      .from(organization)
      .where(eq(organization.ownerUserId, user.id))
      .limit(1);
    if (org && org.id === keyOrgId) {
      const invoice = await getInvoiceByIdForOrg(org.id, keyInvoiceId);
      authorized = invoice !== null;
    }
  } else if (user.role === "tenant") {
    const [row] = await db
      .select({
        tenantId: tenant.id,
        organizationId: tenant.organizationId,
      })
      .from(tenant)
      .where(eq(tenant.userId, user.id))
      .limit(1);
    if (row && row.organizationId === keyOrgId) {
      const invoice = await getInvoiceByIdForTenant(
        row.organizationId,
        row.tenantId,
        keyInvoiceId,
      );
      authorized = invoice !== null;
    }
  }

  if (!authorized) {
    return notFound();
  }

  // External-storage adapters (UploadThing, R2, S3) host the bytes on a CDN
  // and return a redirect URL after the auth check. We 302 instead of proxying
  // the bytes so UploadThing's edge cache can serve the file.
  const redirectUrl = storage.getProofRedirectUrl?.(key);
  if (redirectUrl) {
    return NextResponse.redirect(redirectUrl, { status: 302 });
  }

  const proof = await storage.getProof(key);
  if (!proof) {
    return notFound();
  }

  return new NextResponse(new Uint8Array(proof.data), {
    status: 200,
    headers: {
      "Content-Type": proof.contentType,
      "Content-Length": String(proof.data.length),
      // Proofs are private; never let a shared cache retain them.
      "Cache-Control": "private, no-store",
    },
  });
}
