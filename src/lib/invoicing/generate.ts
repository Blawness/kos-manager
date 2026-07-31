/**
 * Invoice generation core. Pure of request/session concerns — every function
 * takes an explicit `asOf` date string (Asia/Jakarta, `YYYY-MM-DD`) and, where
 * scoped, an `organizationId`. The server action and the cron route are thin
 * wrappers over these functions.
 *
 * Idempotency is enforced by the database, not by racy check-then-insert: the
 * invoice insert uses `onConflictDoNothing` against UNIQUE(tenancyId,
 * periodStart), so running generation twice in a row creates zero duplicates.
 */

import { and, eq, inArray, lt } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  invoice,
  invoiceItem,
  type Tenancy,
  tenancy as tenancyTable,
} from "@/lib/db/schema";
import { formatMonthYearId, parseDateOnly } from "@/lib/time";
import { type BillingPeriod, computeNextPeriod } from "./periods";

/** A Drizzle executor: the base `db` handle or an open transaction. */
type DbExecutor =
  | typeof db
  | Parameters<Parameters<typeof db.transaction>[0]>[0];

export type GenerateSummary = {
  /** Invoices newly inserted this run. */
  created: number;
  /** Tenancies whose current-month invoice already existed (idempotency hits). */
  skipped: number;
};

/**
 * Inserts the invoice + its rent line item for one tenancy/period using the
 * given executor. Returns `true` when a new invoice was created, `false` when
 * the UNIQUE(tenancyId, periodStart) guard skipped an existing one. The rent
 * item is only inserted when the invoice was actually created, so a conflict
 * never leaves an orphan item.
 */
async function issueInvoice(
  exec: DbExecutor,
  tenancy: Tenancy,
  period: BillingPeriod,
): Promise<boolean> {
  const inserted = await exec
    .insert(invoice)
    .values({
      organizationId: tenancy.organizationId,
      tenancyId: tenancy.id,
      periodStart: period.periodStart,
      periodEnd: period.periodEnd,
      dueDate: period.dueDate,
      // Price snapshot: use the tenancy's rent, NOT the (mutable) room rent.
      totalAmount: tenancy.monthlyRent,
      status: "unpaid",
    })
    .onConflictDoNothing({
      target: [invoice.tenancyId, invoice.periodStart],
    })
    .returning({ id: invoice.id });

  if (inserted.length === 0) {
    return false; // an invoice for this period already exists — idempotent skip
  }

  const { year, month } = parseDateOnly(period.periodEnd);
  await exec.insert(invoiceItem).values({
    organizationId: tenancy.organizationId,
    invoiceId: inserted[0].id,
    description: `Sewa ${formatMonthYearId(year, month)}`,
    amount: tenancy.monthlyRent,
  });

  return true;
}

/** Runs generation over a concrete list of tenancies. */
async function generateForTenancies(
  tenancies: Tenancy[],
  asOf: string,
  tx?: DbExecutor,
): Promise<GenerateSummary> {
  let created = 0;
  let skipped = 0;

  for (const tenancy of tenancies) {
    const period = computeNextPeriod(tenancy, asOf);
    if (!period) {
      continue; // not billable this month (not started / ended)
    }

    // Invoice + item must be atomic. When the caller passes a transaction we
    // reuse it; otherwise each invoice gets its own transaction so one failure
    // never blocks the rest of the run.
    const didCreate = tx
      ? await issueInvoice(tx, tenancy, period)
      : await db.transaction((inner) => issueInvoice(inner, tenancy, period));

    if (didCreate) {
      created += 1;
    } else {
      skipped += 1;
    }
  }

  return { created, skipped };
}

/**
 * Generates the current-month invoice for every ACTIVE tenancy in one
 * organization. Idempotent. Pass `tx` to run inside an existing transaction.
 */
export async function generateInvoicesForOrg(
  organizationId: string,
  asOf: string,
  tx?: DbExecutor,
): Promise<GenerateSummary> {
  const exec = tx ?? db;
  const tenancies = await exec
    .select()
    .from(tenancyTable)
    .where(
      and(
        eq(tenancyTable.organizationId, organizationId),
        eq(tenancyTable.status, "active"),
      ),
    );
  return generateForTenancies(tenancies, asOf, tx);
}

/**
 * System-level generation across ALL organizations — used by the cron route,
 * which has no session. Idempotent.
 */
export async function generateInvoicesForAllOrgs(
  asOf: string,
): Promise<GenerateSummary> {
  const tenancies = await db
    .select()
    .from(tenancyTable)
    .where(eq(tenancyTable.status, "active"));
  return generateForTenancies(tenancies, asOf);
}

export type OverdueSummary = { updated: number };

/**
 * Flips every not-yet-settled invoice (`unpaid` or `partial`) whose due date is
 * in the past into `overdue`. Never touches `paid` invoices. System-level and
 * idempotent — re-running only affects rows that are still past-due & unsettled.
 */
export async function markOverdueInvoices(
  asOf: string,
  tx?: DbExecutor,
): Promise<OverdueSummary> {
  const exec = tx ?? db;
  const updated = await exec
    .update(invoice)
    .set({ status: "overdue" })
    .where(
      and(
        inArray(invoice.status, ["unpaid", "partial"]),
        lt(invoice.dueDate, asOf),
      ),
    )
    .returning({ id: invoice.id });
  return { updated: updated.length };
}
