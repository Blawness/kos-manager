import { and, count, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  type Invoice,
  invoice,
  type Property,
  property,
  type Room,
  room,
  tenancy,
} from "@/lib/db/schema";

/**
 * Tenant-isolation data layer.
 *
 * Every helper here REQUIRES an `organizationId` argument and always filters
 * by it. Actions must obtain that id from the authenticated session (see
 * `ownerActionClient` / `tenantActionClient` in
 * `src/lib/actions/safe-action.ts`) — never from client input. These helpers
 * are the single place where org-scoping is enforced, and they are covered by
 * the explicit isolation tests in `src/lib/db/queries.test.ts`.
 */

// ---------------------------------------------------------------------------
// Owner-scoped reads (scoped to an organization)
// ---------------------------------------------------------------------------

export function getPropertiesForOrg(
  organizationId: string,
): Promise<Property[]> {
  return db
    .select()
    .from(property)
    .where(eq(property.organizationId, organizationId));
}

export function getRoomsForOrg(organizationId: string): Promise<Room[]> {
  return db.select().from(room).where(eq(room.organizationId, organizationId));
}

/**
 * Returns a single property only if it belongs to the given organization.
 * Returns null otherwise (caller maps null → 404/403). Ownership guard for the
 * property mutations in Phase 3.1.
 */
export async function getPropertyByIdForOrg(
  organizationId: string,
  propertyId: string,
): Promise<Property | null> {
  const rows = await db
    .select()
    .from(property)
    .where(
      and(
        eq(property.id, propertyId),
        eq(property.organizationId, organizationId),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

/** Number of rooms attached to a property within the given organization. */
export async function countRoomsForProperty(
  organizationId: string,
  propertyId: string,
): Promise<number> {
  const [row] = await db
    .select({ value: count() })
    .from(room)
    .where(
      and(
        eq(room.organizationId, organizationId),
        eq(room.propertyId, propertyId),
      ),
    );
  return row?.value ?? 0;
}

/** Rooms of a property within the given organization, ordered by label. */
export function getRoomsForProperty(
  organizationId: string,
  propertyId: string,
): Promise<Room[]> {
  return db
    .select()
    .from(room)
    .where(
      and(
        eq(room.organizationId, organizationId),
        eq(room.propertyId, propertyId),
      ),
    )
    .orderBy(room.label);
}

/** Existing room labels for a property — used to skip duplicates in bulk create. */
export async function getRoomLabelsForProperty(
  organizationId: string,
  propertyId: string,
): Promise<string[]> {
  const rows = await db
    .select({ label: room.label })
    .from(room)
    .where(
      and(
        eq(room.organizationId, organizationId),
        eq(room.propertyId, propertyId),
      ),
    );
  return rows.map((r) => r.label);
}

/**
 * Returns a single room only if it belongs to the given organization.
 * Returns null otherwise (caller maps null → 404/403).
 */
export async function getRoomByIdForOrg(
  organizationId: string,
  roomId: string,
): Promise<Room | null> {
  const rows = await db
    .select()
    .from(room)
    .where(and(eq(room.id, roomId), eq(room.organizationId, organizationId)))
    .limit(1);
  return rows[0] ?? null;
}

/** Total tenancies (active or ended) attached to a room within the org. */
export async function countTenanciesForRoom(
  organizationId: string,
  roomId: string,
): Promise<number> {
  const [row] = await db
    .select({ value: count() })
    .from(tenancy)
    .where(
      and(
        eq(tenancy.organizationId, organizationId),
        eq(tenancy.roomId, roomId),
      ),
    );
  return row?.value ?? 0;
}

/** Active tenancies attached to a room within the org. */
export async function countActiveTenanciesForRoom(
  organizationId: string,
  roomId: string,
): Promise<number> {
  const [row] = await db
    .select({ value: count() })
    .from(tenancy)
    .where(
      and(
        eq(tenancy.organizationId, organizationId),
        eq(tenancy.roomId, roomId),
        eq(tenancy.status, "active"),
      ),
    );
  return row?.value ?? 0;
}

export function getInvoicesForOrg(organizationId: string): Promise<Invoice[]> {
  return db
    .select()
    .from(invoice)
    .where(eq(invoice.organizationId, organizationId));
}

/**
 * Returns a single invoice only if it belongs to the given organization.
 * Returns null otherwise (caller maps null → 404/403).
 */
export async function getInvoiceByIdForOrg(
  organizationId: string,
  invoiceId: string,
): Promise<Invoice | null> {
  const rows = await db
    .select()
    .from(invoice)
    .where(
      and(
        eq(invoice.id, invoiceId),
        eq(invoice.organizationId, organizationId),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

// ---------------------------------------------------------------------------
// Tenant-scoped reads (scoped to an organization AND a tenant)
// ---------------------------------------------------------------------------

/**
 * Returns invoices that belong to the given tenant within the given
 * organization. Joins invoice → tenancy so a tenant can only ever see their
 * own invoices, even inside their own organization.
 */
export async function getInvoicesForTenant(
  organizationId: string,
  tenantId: string,
): Promise<Invoice[]> {
  const rows = await db
    .select()
    .from(invoice)
    .innerJoin(tenancy, eq(invoice.tenancyId, tenancy.id))
    .where(
      and(
        eq(invoice.organizationId, organizationId),
        eq(tenancy.tenantId, tenantId),
      ),
    );
  return rows.map((r) => r.invoice);
}

/**
 * Returns a single invoice only if it belongs to BOTH the given organization
 * and the given tenant. Returns null otherwise — this is the tenant access
 * guard the brief requires (null → 403/404 at the action boundary).
 */
export async function getInvoiceByIdForTenant(
  organizationId: string,
  tenantId: string,
  invoiceId: string,
): Promise<Invoice | null> {
  const rows = await db
    .select()
    .from(invoice)
    .innerJoin(tenancy, eq(invoice.tenancyId, tenancy.id))
    .where(
      and(
        eq(invoice.id, invoiceId),
        eq(invoice.organizationId, organizationId),
        eq(tenancy.tenantId, tenantId),
      ),
    )
    .limit(1);
  return rows[0]?.invoice ?? null;
}
