import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { env } from "@/env";
import {
  generateInvoicesForAllOrgs,
  markOverdueInvoices,
} from "@/lib/invoicing/generate";
import { todayInJakarta } from "@/lib/time";

/**
 * System-level cron endpoint: generate the current-month rent invoices for
 * every organization and mark past-due invoices overdue. Both operations are
 * idempotent, so re-running (or a Vercel Cron retry) is safe.
 *
 * There is NO session here — this is authorized purely by the `CRON_SECRET`,
 * accepted either as `Authorization: Bearer <secret>` or an `x-cron-secret`
 * header, compared in constant time. A wrong or missing secret returns 401.
 *
 * Wire it to a scheduler later (e.g. Vercel Cron in `vercel.json`) — no
 * `vercel.json` is created here per the task brief.
 */

/** Constant-time secret comparison that also resists length leakage. */
function secretMatches(provided: string | null): boolean {
  if (!provided) {
    return false;
  }
  const a = Buffer.from(provided);
  const b = Buffer.from(env.CRON_SECRET);
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

function extractSecret(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice("Bearer ".length);
  }
  return request.headers.get("x-cron-secret");
}

async function handle(request: NextRequest): Promise<NextResponse> {
  if (!secretMatches(extractSecret(request))) {
    return NextResponse.json(
      { ok: false, error: "Tidak diizinkan." },
      { status: 401 },
    );
  }

  const asOf = todayInJakarta();
  const generated = await generateInvoicesForAllOrgs(asOf);
  const overdue = await markOverdueInvoices(asOf);

  return NextResponse.json({ ok: true, asOf, generated, overdue });
}

export function POST(request: NextRequest): Promise<NextResponse> {
  return handle(request);
}

export function GET(request: NextRequest): Promise<NextResponse> {
  return handle(request);
}
