import { and, count, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/lib/db";
import {
  type Invitation,
  type Invoice,
  type InvoiceItem,
  invitation,
  invoice,
  invoiceItem,
  type Organization,
  organization,
  type Payment,
  type Property,
  payment,
  property,
  type Room,
  room,
  type Tenancy,
  type Tenant,
  tenancy,
  tenant,
  user,
} from "@/lib/db/schema";
import {
  type RoomStatus,
  type RoomStatusToken,
  roomStatusToken,
} from "@/lib/rooms/status-tokens";
import {
  daysBetween,
  daysInMonth,
  formatDateOnly,
  parseDateOnly,
} from "@/lib/time";

/** A Drizzle executor: the base `db` handle or an open transaction. */
type DbExecutor =
  | typeof db
  | Parameters<Parameters<typeof db.transaction>[0]>[0];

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

// ---------------------------------------------------------------------------
// Tenant / tenancy reads (scoped to an organization)
// ---------------------------------------------------------------------------

/** All tenants in the org, newest first. */
export function listTenantsForOrg(organizationId: string): Promise<Tenant[]> {
  return db
    .select()
    .from(tenant)
    .where(eq(tenant.organizationId, organizationId))
    .orderBy(desc(tenant.createdAt));
}

/**
 * Returns a single tenant only if it belongs to the given organization.
 * Returns null otherwise (caller maps null → 404/403). Ownership guard.
 */
export async function getTenantByIdForOrg(
  organizationId: string,
  tenantId: string,
): Promise<Tenant | null> {
  const rows = await db
    .select()
    .from(tenant)
    .where(
      and(eq(tenant.id, tenantId), eq(tenant.organizationId, organizationId)),
    )
    .limit(1);
  return rows[0] ?? null;
}

export type VacantRoomOption = {
  id: string;
  label: string;
  monthlyRent: number;
  propertyId: string;
  propertyName: string;
};

/** Vacant rooms across the org, with their property name — for placement UI. */
export function listVacantRoomsForOrg(
  organizationId: string,
): Promise<VacantRoomOption[]> {
  return db
    .select({
      id: room.id,
      label: room.label,
      monthlyRent: room.monthlyRent,
      propertyId: property.id,
      propertyName: property.name,
    })
    .from(room)
    .innerJoin(property, eq(room.propertyId, property.id))
    .where(
      and(eq(room.organizationId, organizationId), eq(room.status, "vacant")),
    )
    .orderBy(property.name, room.label);
}

export type TenancyWithRelations = {
  tenancy: Tenancy;
  room: Room;
  tenant: Tenant;
  property: Property;
};

/** All tenancies (active + ended) in the org, joined with room + tenant + property. */
export async function listTenanciesForOrg(
  organizationId: string,
): Promise<TenancyWithRelations[]> {
  return db
    .select({ tenancy, room, tenant, property })
    .from(tenancy)
    .innerJoin(room, eq(tenancy.roomId, room.id))
    .innerJoin(tenant, eq(tenancy.tenantId, tenant.id))
    .innerJoin(property, eq(room.propertyId, property.id))
    .where(eq(tenancy.organizationId, organizationId))
    .orderBy(desc(tenancy.startDate));
}

/**
 * The single active tenancy for a room within the org, or null. Enforces the
 * "one active tenancy per room" invariant at the read layer.
 */
export async function getActiveTenancyForRoom(
  organizationId: string,
  roomId: string,
): Promise<Tenancy | null> {
  const rows = await db
    .select()
    .from(tenancy)
    .where(
      and(
        eq(tenancy.organizationId, organizationId),
        eq(tenancy.roomId, roomId),
        eq(tenancy.status, "active"),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Returns a single tenancy only if it belongs to the given organization.
 * Returns null otherwise (caller maps null → 404/403). Ownership guard.
 */
export async function getTenancyByIdForOrg(
  organizationId: string,
  tenancyId: string,
): Promise<Tenancy | null> {
  const rows = await db
    .select()
    .from(tenancy)
    .where(
      and(
        eq(tenancy.id, tenancyId),
        eq(tenancy.organizationId, organizationId),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

export type ActiveTenancyForRoom = {
  roomId: string;
  tenancyId: string;
  tenantId: string;
  tenantFullName: string;
};

/**
 * Active tenancies for every room of a property (org-scoped), carrying the
 * active tenant's name — used to label occupied rooms in the detail grid.
 */
export function getActiveTenanciesForProperty(
  organizationId: string,
  propertyId: string,
): Promise<ActiveTenancyForRoom[]> {
  return db
    .select({
      roomId: tenancy.roomId,
      tenancyId: tenancy.id,
      tenantId: tenant.id,
      tenantFullName: tenant.fullName,
    })
    .from(tenancy)
    .innerJoin(room, eq(tenancy.roomId, room.id))
    .innerJoin(tenant, eq(tenancy.tenantId, tenant.id))
    .where(
      and(
        eq(tenancy.organizationId, organizationId),
        eq(tenancy.status, "active"),
        eq(room.propertyId, propertyId),
      ),
    );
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

export type InvoiceWithRelations = {
  invoice: Invoice;
  tenantId: string;
  tenantFullName: string;
  /** Tenant phone (E.164) — used to build the WA reminder `wa.me` link. */
  tenantPhone: string;
  roomLabel: string;
  propertyName: string;
};

/**
 * All invoices in the org, joined with the tenancy's tenant + room + property,
 * newest billing period first — the owner invoices list.
 */
export function listInvoicesForOrg(
  organizationId: string,
): Promise<InvoiceWithRelations[]> {
  return db
    .select({
      invoice,
      tenantId: tenant.id,
      tenantFullName: tenant.fullName,
      tenantPhone: tenant.phone,
      roomLabel: room.label,
      propertyName: property.name,
    })
    .from(invoice)
    .innerJoin(tenancy, eq(invoice.tenancyId, tenancy.id))
    .innerJoin(tenant, eq(tenancy.tenantId, tenant.id))
    .innerJoin(room, eq(tenancy.roomId, room.id))
    .innerJoin(property, eq(room.propertyId, property.id))
    .where(eq(invoice.organizationId, organizationId))
    .orderBy(desc(invoice.periodStart), desc(invoice.createdAt));
}

/**
 * A single invoice with its tenant + room + property, only if it belongs to the
 * given organization. Returns null otherwise (caller maps null → 404/403).
 */
export async function getInvoiceDetailForOrg(
  organizationId: string,
  invoiceId: string,
): Promise<InvoiceWithRelations | null> {
  const rows = await db
    .select({
      invoice,
      tenantId: tenant.id,
      tenantFullName: tenant.fullName,
      tenantPhone: tenant.phone,
      roomLabel: room.label,
      propertyName: property.name,
    })
    .from(invoice)
    .innerJoin(tenancy, eq(invoice.tenancyId, tenancy.id))
    .innerJoin(tenant, eq(tenancy.tenantId, tenant.id))
    .innerJoin(room, eq(tenancy.roomId, room.id))
    .innerJoin(property, eq(room.propertyId, property.id))
    .where(
      and(
        eq(invoice.id, invoiceId),
        eq(invoice.organizationId, organizationId),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

/** Line items of an invoice within the given organization, oldest first. */
export function listInvoiceItemsForOrg(
  organizationId: string,
  invoiceId: string,
): Promise<InvoiceItem[]> {
  return db
    .select()
    .from(invoiceItem)
    .where(
      and(
        eq(invoiceItem.organizationId, organizationId),
        eq(invoiceItem.invoiceId, invoiceId),
      ),
    )
    .orderBy(invoiceItem.createdAt);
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

/**
 * Lists all invoices belonging to a tenant within an organization, newest
 * period first. Same isolation guarantee as {@link getInvoicesForTenant}
 * (invoice → tenancy join scoped to the tenant), used by the tenant portal.
 */
export async function listInvoicesForTenant(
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
    )
    .orderBy(desc(invoice.periodStart));
  return rows.map((r) => r.invoice);
}

export type TenantPlacement = {
  tenancy: Tenancy;
  room: Room;
  property: Property;
};

/**
 * The tenant's currently active placement (tenancy + room + property) within
 * their organization, or null when they have no active tenancy. Scoped to the
 * session tenant so no cross-tenant data can leak.
 */
export async function getActivePlacementForTenant(
  organizationId: string,
  tenantId: string,
): Promise<TenantPlacement | null> {
  const rows = await db
    .select({ tenancy, room, property })
    .from(tenancy)
    .innerJoin(room, eq(tenancy.roomId, room.id))
    .innerJoin(property, eq(room.propertyId, property.id))
    .where(
      and(
        eq(tenancy.organizationId, organizationId),
        eq(tenancy.tenantId, tenantId),
        eq(tenancy.status, "active"),
      ),
    )
    .orderBy(desc(tenancy.startDate))
    .limit(1);
  return rows[0] ?? null;
}

/** The organization row by id, or null. Used to show owner/contact info. */
export async function getOrganizationById(
  organizationId: string,
): Promise<Organization | null> {
  const rows = await db
    .select()
    .from(organization)
    .where(eq(organization.id, organizationId))
    .limit(1);
  return rows[0] ?? null;
}

// ---------------------------------------------------------------------------
// Invitation reads
// ---------------------------------------------------------------------------

/** All invitations for an org, newest first. Used to derive per-tenant status. */
export function listInvitationsForOrg(
  organizationId: string,
): Promise<Invitation[]> {
  return db
    .select()
    .from(invitation)
    .where(eq(invitation.organizationId, organizationId))
    .orderBy(desc(invitation.createdAt));
}

/**
 * A tenant's most recent invitation within the org, or null. Used to guard
 * revoke/resend against a specific tenant.
 */
export async function getLatestInvitationForTenant(
  organizationId: string,
  tenantId: string,
): Promise<Invitation | null> {
  const rows = await db
    .select()
    .from(invitation)
    .where(
      and(
        eq(invitation.organizationId, organizationId),
        eq(invitation.tenantId, tenantId),
      ),
    )
    .orderBy(desc(invitation.createdAt))
    .limit(1);
  return rows[0] ?? null;
}

// ---------------------------------------------------------------------------
// Payment reads (audit trail; scoped to an organization or a tenant)
// ---------------------------------------------------------------------------

export type PaymentWithActors = {
  payment: Payment;
  /** Name of the user who recorded the payment (owner or tenant). */
  recordedByName: string | null;
  /** Name of the owner who confirmed/rejected it, or null when still pending. */
  confirmedByName: string | null;
};

/**
 * All payments for an invoice within the org, newest first, with the names of
 * the users who recorded and confirmed each one — the owner's audit view.
 * Scoped by BOTH invoiceId and organizationId so it can never read another
 * org's payments.
 */
export function listPaymentsForInvoiceForOrg(
  organizationId: string,
  invoiceId: string,
): Promise<PaymentWithActors[]> {
  const recordedBy = alias(user, "recorded_by");
  const confirmedBy = alias(user, "confirmed_by");
  return db
    .select({
      payment,
      recordedByName: recordedBy.name,
      confirmedByName: confirmedBy.name,
    })
    .from(payment)
    .leftJoin(recordedBy, eq(payment.recordedByUserId, recordedBy.id))
    .leftJoin(confirmedBy, eq(payment.confirmedByUserId, confirmedBy.id))
    .where(
      and(
        eq(payment.organizationId, organizationId),
        eq(payment.invoiceId, invoiceId),
      ),
    )
    .orderBy(desc(payment.createdAt));
}

/**
 * All payments for an invoice that belongs to the given tenant, newest first.
 * Joins invoice → tenancy so a tenant can only ever see payments on their OWN
 * invoices, even within their own org. Returns `[]` when the invoice is not
 * theirs.
 */
export async function listPaymentsForInvoiceForTenant(
  organizationId: string,
  tenantId: string,
  invoiceId: string,
): Promise<Payment[]> {
  const rows = await db
    .select({ payment })
    .from(payment)
    .innerJoin(invoice, eq(payment.invoiceId, invoice.id))
    .innerJoin(tenancy, eq(invoice.tenancyId, tenancy.id))
    .where(
      and(
        eq(payment.invoiceId, invoiceId),
        eq(payment.organizationId, organizationId),
        eq(tenancy.tenantId, tenantId),
      ),
    )
    .orderBy(desc(payment.createdAt));
  return rows.map((r) => r.payment);
}

/**
 * A single payment only if it belongs to the given organization. Returns null
 * otherwise (caller maps null → 404/403). Ownership guard for confirm/reject.
 */
export async function getPaymentByIdForOrg(
  organizationId: string,
  paymentId: string,
): Promise<Payment | null> {
  const rows = await db
    .select()
    .from(payment)
    .where(
      and(
        eq(payment.id, paymentId),
        eq(payment.organizationId, organizationId),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

/**
 * SUM of an invoice's CONFIRMED payments (integer rupiah). Pass an executor to
 * read inside a transaction. This is the only amount that counts toward `paid`.
 */
export async function sumConfirmedPaymentsForInvoice(
  invoiceId: string,
  exec: DbExecutor = db,
): Promise<number> {
  const [{ total }] = await exec
    .select({
      total: sql<number>`coalesce(sum(${payment.amount}), 0)::int`,
    })
    .from(payment)
    .where(
      and(eq(payment.invoiceId, invoiceId), eq(payment.status, "confirmed")),
    );
  return total;
}

export type PendingProof = {
  payment: Payment;
  tenantFullName: string;
  roomLabel: string;
  propertyName: string;
  invoicePeriodStart: string;
};

/**
 * All `pending` payment proofs across the org, oldest first (so the owner works
 * through the queue in order) — feeds the "menunggu konfirmasi" dashboard.
 */
export function listPendingProofsForOrg(
  organizationId: string,
): Promise<PendingProof[]> {
  return db
    .select({
      payment,
      tenantFullName: tenant.fullName,
      roomLabel: room.label,
      propertyName: property.name,
      invoicePeriodStart: invoice.periodStart,
    })
    .from(payment)
    .innerJoin(invoice, eq(payment.invoiceId, invoice.id))
    .innerJoin(tenancy, eq(invoice.tenancyId, tenancy.id))
    .innerJoin(tenant, eq(tenancy.tenantId, tenant.id))
    .innerJoin(room, eq(tenancy.roomId, room.id))
    .innerJoin(property, eq(room.propertyId, property.id))
    .where(
      and(
        eq(payment.organizationId, organizationId),
        eq(payment.status, "pending"),
      ),
    )
    .orderBy(payment.createdAt);
}

// ---------------------------------------------------------------------------
// Invitation reads
// ---------------------------------------------------------------------------

export type InvitationForAcceptance = {
  invitation: Invitation;
  organizationName: string;
  tenantFullName: string;
  roomLabel: string | null;
  propertyName: string | null;
};

/**
 * Looks up an invitation by its (hashed) token for the PUBLIC acceptance page,
 * joined with the org name, tenant name, and the tenant's active room/property
 * (if any). The token hash is the authorization key here — there is no session.
 * Returns null when no invitation matches the hash.
 */
export async function getInvitationForAcceptanceByTokenHash(
  tokenHash: string,
): Promise<InvitationForAcceptance | null> {
  const rows = await db
    .select({ invitation, organizationName: organization.name, tenant })
    .from(invitation)
    .innerJoin(organization, eq(invitation.organizationId, organization.id))
    .innerJoin(tenant, eq(invitation.tenantId, tenant.id))
    .where(eq(invitation.token, tokenHash))
    .limit(1);

  const row = rows[0];
  if (!row) {
    return null;
  }

  const placement = await getActivePlacementForTenant(
    row.invitation.organizationId,
    row.invitation.tenantId,
  );

  return {
    invitation: row.invitation,
    organizationName: row.organizationName,
    tenantFullName: row.tenant.fullName,
    roomLabel: placement?.room.label ?? null,
    propertyName: placement?.property.name ?? null,
  };
}

// ---------------------------------------------------------------------------
// Dashboard aggregations (Phase 3.6) — scoped to an organization
//
// These favor SQL aggregation (count / sum / group by) over loading every row
// into JS, and never fan out per-room/per-tenancy queries (no N+1).
// ---------------------------------------------------------------------------

/**
 * Invoice statuses that count as "belum lunas" (outstanding) — everything
 * except `paid`. Shared by the summary total, the arrears list, and the room
 * grid's occupied-arrears detection so all three agree.
 */
const OUTSTANDING_INVOICE_STATUSES = ["unpaid", "partial", "overdue"] as const;

export type DashboardSummary = {
  rooms: {
    total: number;
    occupied: number;
    vacant: number;
    maintenance: number;
  };
  /**
   * Sum of `totalAmount` (integer rupiah) of every outstanding invoice
   * (unpaid/partial/overdue) whose `periodStart` falls in the current month —
   * the month of `asOf`, in Asia/Jakarta.
   */
  currentMonthUnpaidTotal: number;
  /** Number of payment proofs still awaiting the owner's confirmation. */
  pendingProofCount: number;
};

/**
 * Top-of-dashboard summary for one organization as of `asOf` (`YYYY-MM-DD`,
 * Asia/Jakarta). Three cheap aggregate queries — room counts grouped by status,
 * the current-month outstanding total, and the pending-proof count — never a
 * per-row fan-out.
 */
export async function getDashboardSummaryForOrg(
  organizationId: string,
  asOf: string,
): Promise<DashboardSummary> {
  const { year, month } = parseDateOnly(asOf);
  const monthStart = formatDateOnly(year, month, 1);
  const monthEnd = formatDateOnly(year, month, daysInMonth(year, month));

  const [roomRows, unpaidRows, pendingRows] = await Promise.all([
    db
      .select({ status: room.status, value: count() })
      .from(room)
      .where(eq(room.organizationId, organizationId))
      .groupBy(room.status),
    db
      .select({
        total: sql<number>`coalesce(sum(${invoice.totalAmount}), 0)::int`,
      })
      .from(invoice)
      .where(
        and(
          eq(invoice.organizationId, organizationId),
          inArray(invoice.status, [...OUTSTANDING_INVOICE_STATUSES]),
          gte(invoice.periodStart, monthStart),
          lte(invoice.periodStart, monthEnd),
        ),
      ),
    db
      .select({ value: count() })
      .from(payment)
      .where(
        and(
          eq(payment.organizationId, organizationId),
          eq(payment.status, "pending"),
        ),
      ),
  ]);

  const rooms = { total: 0, occupied: 0, vacant: 0, maintenance: 0 };
  for (const r of roomRows) {
    rooms.total += r.value;
    rooms[r.status] += r.value;
  }

  return {
    rooms,
    currentMonthUnpaidTotal: unpaidRows[0]?.total ?? 0,
    pendingProofCount: pendingRows[0]?.value ?? 0,
  };
}

export type ArrearsRow = {
  invoiceId: string;
  status: Invoice["status"];
  tenantFullName: string;
  /** Tenant phone (E.164) — used to build the WA reminder `wa.me` link. */
  tenantPhone: string;
  roomLabel: string;
  propertyName: string;
  totalAmount: number;
  /** `YYYY-MM-DD` — billing period start, for the reminder's "periode". */
  periodStart: string;
  dueDate: string;
  /** When this invoice was last reminded via WA, or null. */
  lastRemindedAt: Date | null;
  /** Whole days past due as of `asOf` (`asOf - dueDate`); ≤ 0 = not yet due. */
  daysLate: number;
};

/**
 * All outstanding invoices (unpaid/partial/overdue) in the org, joined to their
 * tenant + room + property, ordered oldest-due-date first so the most overdue
 * arrears sit at the top. `daysLate` is derived from `asOf` (Asia/Jakarta).
 */
export async function listArrearsForOrg(
  organizationId: string,
  asOf: string,
): Promise<ArrearsRow[]> {
  const rows = await db
    .select({
      invoiceId: invoice.id,
      status: invoice.status,
      tenantFullName: tenant.fullName,
      tenantPhone: tenant.phone,
      roomLabel: room.label,
      propertyName: property.name,
      totalAmount: invoice.totalAmount,
      periodStart: invoice.periodStart,
      dueDate: invoice.dueDate,
      lastRemindedAt: invoice.lastRemindedAt,
    })
    .from(invoice)
    .innerJoin(tenancy, eq(invoice.tenancyId, tenancy.id))
    .innerJoin(tenant, eq(tenancy.tenantId, tenant.id))
    .innerJoin(room, eq(tenancy.roomId, room.id))
    .innerJoin(property, eq(room.propertyId, property.id))
    .where(
      and(
        eq(invoice.organizationId, organizationId),
        inArray(invoice.status, [...OUTSTANDING_INVOICE_STATUSES]),
      ),
    )
    // Oldest due date first === most days late first; tie-break by tenant.
    .orderBy(invoice.dueDate, tenant.fullName);

  return rows.map((r) => ({
    ...r,
    daysLate: daysBetween(r.dueDate, asOf),
  }));
}

export type RoomGridCell = {
  id: string;
  label: string;
  propertyId: string;
  propertyName: string;
  status: RoomStatus;
  /** Effective display token for the grid indicator (shared status token). */
  token: RoomStatusToken;
};

/**
 * Rooms of an organization (optionally narrowed to one property) mapped to a
 * shared display token for the dashboard grid. Occupied rooms whose ACTIVE
 * tenancy carries an outstanding invoice resolve to `occupied-overdue`, all
 * other occupied rooms to `occupied-paid`. The arrears set is fetched in a
 * single grouped query, so the mapping is O(rooms) with no per-room fan-out.
 */
export async function getRoomGridForOrg(
  organizationId: string,
  propertyId?: string,
): Promise<RoomGridCell[]> {
  const roomFilter = propertyId
    ? and(
        eq(room.organizationId, organizationId),
        eq(room.propertyId, propertyId),
      )
    : eq(room.organizationId, organizationId);

  const [rooms, arrearsRoomRows] = await Promise.all([
    db
      .select({
        id: room.id,
        label: room.label,
        propertyId: room.propertyId,
        propertyName: property.name,
        status: room.status,
      })
      .from(room)
      .innerJoin(property, eq(room.propertyId, property.id))
      .where(roomFilter)
      .orderBy(property.name, room.label),
    // Distinct rooms whose active tenancy has an outstanding invoice.
    db
      .selectDistinct({ roomId: tenancy.roomId })
      .from(tenancy)
      .innerJoin(invoice, eq(invoice.tenancyId, tenancy.id))
      .where(
        and(
          eq(tenancy.organizationId, organizationId),
          eq(tenancy.status, "active"),
          inArray(invoice.status, [...OUTSTANDING_INVOICE_STATUSES]),
        ),
      ),
  ]);

  const arrearsRoomIds = new Set(arrearsRoomRows.map((r) => r.roomId));

  return rooms.map((r) => ({
    ...r,
    token: roomStatusToken(r.status, {
      overdue: arrearsRoomIds.has(r.id),
    }),
  }));
}
