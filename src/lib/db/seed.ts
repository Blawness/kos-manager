/**
 * Seed script for the kos-manager dev database.
 *
 * Run with: pnpm db:seed  (tsx --env-file=.env src/lib/db/seed.ts)
 *
 * Practically idempotent: deletes all rows from the tables below before
 * inserting, so it can be re-run at any time.
 *
 * Dates are computed relative to "today" in Asia/Jakarta (UTC+7, no DST).
 */

import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import {
  account,
  invitation,
  invoice,
  invoiceItem,
  organization,
  payment,
  property,
  room,
  tenancy,
  tenant,
  user,
} from "./schema";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  throw new Error("DATABASE_URL is not set");
}

const pool = new Pool({ connectionString: DATABASE_URL });
const db = drizzle(pool, { schema });

// Dev owner credentials (Better Auth). Use these to sign in locally.
const DEV_OWNER_EMAIL = "owner@dev.local";
const DEV_OWNER_PASSWORD = "password123";
const DEV_OWNER_NAME = "Ibu Sari Berkah";

// ---------------------------------------------------------------------------
// Date helpers (Asia/Jakarta = UTC+7, no DST)
// ---------------------------------------------------------------------------

const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Returns { year, month (1-12), day } for "now" in Asia/Jakarta. */
function jakartaToday(): { year: number; month: number; day: number } {
  const shifted = new Date(Date.now() + JAKARTA_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function isoDate(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/** Shift an ISO date string by a number of days (calendar-safe via UTC). */
function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return isoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/** Last day of a given month. */
function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Shift a { year, month } pair by a number of months. */
function shiftMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const idx = year * 12 + (month - 1) + delta;
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
}

const MONTH_NAMES_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

// ---------------------------------------------------------------------------
// Seed
// ---------------------------------------------------------------------------

async function seed() {
  const today = jakartaToday();
  const todayIso = isoDate(today.year, today.month, today.day);
  const periodStart = isoDate(today.year, today.month, 1);
  const periodEnd = isoDate(
    today.year,
    today.month,
    daysInMonth(today.year, today.month),
  );
  const monthLabel = `${MONTH_NAMES_ID[today.month - 1]} ${today.year}`;

  console.log(`Seeding kos_manager_dev (today in Asia/Jakarta: ${todayIso})`);

  const ownerPasswordHash = await hashPassword(DEV_OWNER_PASSWORD);

  const ownerUserId = await db.transaction(async (tx) => {
    // Clear existing seed data (children first, FK-safe order).
    await tx.delete(payment);
    await tx.delete(invoiceItem);
    await tx.delete(invoice);
    await tx.delete(invitation);
    await tx.delete(tenancy);
    await tx.delete(tenant);
    await tx.delete(room);
    await tx.delete(property);
    await tx.delete(organization);

    // Recreate the Better Auth dev owner (cascade removes its account/session).
    await tx.delete(user).where(eq(user.email, DEV_OWNER_EMAIL));
    const newOwnerId = randomUUID();
    await tx.insert(user).values({
      id: newOwnerId,
      name: DEV_OWNER_NAME,
      email: DEV_OWNER_EMAIL,
      emailVerified: true,
      role: "owner",
    });
    await tx.insert(account).values({
      id: randomUUID(),
      userId: newOwnerId,
      accountId: newOwnerId,
      providerId: "credential",
      password: ownerPasswordHash,
    });

    // 1 organization
    const [org] = await tx
      .insert(organization)
      .values({
        name: "Kos Berkah Jaya",
        ownerUserId: newOwnerId,
        waTemplate:
          "Halo {nama}, tagihan sewa kamar {kamar} untuk periode {periode} sebesar {jumlah} jatuh tempo pada {jatuh_tempo}. Mohon segera melakukan pembayaran. Terima kasih.",
        paymentInstructions:
          "Transfer ke BCA 1234567890 a.n. Ibu Sari Berkah. Kirim bukti transfer melalui aplikasi.",
      })
      .returning();

    // 1 property
    const [prop] = await tx
      .insert(property)
      .values({
        organizationId: org.id,
        name: "Kos Berkah Jaya Blok A",
        address: "Jl. Kenanga No. 12, Tebet, Jakarta Selatan",
        notes: "Gedung 2 lantai, 12 kamar, dekat stasiun Tebet.",
      })
      .returning();

    // 12 rooms A-01..A-12, rent 800k-1.5jt. Rooms 1-8 occupied,
    // 9-11 vacant, 12 maintenance.
    const rents = [
      800_000, 850_000, 900_000, 950_000, 1_000_000, 1_100_000, 1_200_000,
      1_250_000, 1_300_000, 1_350_000, 1_400_000, 1_500_000,
    ];
    const rooms = await tx
      .insert(room)
      .values(
        rents.map((monthlyRent, i) => ({
          organizationId: org.id,
          propertyId: prop.id,
          label: `A-${pad2(i + 1)}`,
          monthlyRent,
          status:
            i < 8
              ? ("occupied" as const)
              : i === 11
                ? ("maintenance" as const)
                : ("vacant" as const),
          notes: i === 11 ? "Perbaikan atap bocor" : null,
        })),
      )
      .returning();

    // 8 tenants
    const tenantData = [
      { fullName: "Andi Pratama", phone: "+6281234567001" },
      { fullName: "Budi Santoso", phone: "+6281234567002" },
      { fullName: "Citra Lestari", phone: "+6281234567003" },
      { fullName: "Dewi Anggraini", phone: "+6281234567004" },
      { fullName: "Eko Wibowo", phone: "+6281234567005" },
      { fullName: "Fitri Handayani", phone: "+6281234567006" },
      { fullName: "Gilang Ramadhan", phone: "+6281234567007" },
      { fullName: "Hana Puspita", phone: "+6281234567008" },
    ];
    const tenants = await tx
      .insert(tenant)
      .values(
        tenantData.map((t, i) => ({
          organizationId: org.id,
          fullName: t.fullName,
          phone: t.phone,
          email: `${t.fullName.split(" ")[0].toLowerCase()}${i + 1}@example.com`,
          emergencyContact: i % 2 === 0 ? `+628999000${pad2(i + 1)}` : null,
        })),
      )
      .returning();

    // 8 active tenancies in the first 8 rooms.
    const dueDays = [5, 10, 15, 1, 20, 25, 7, 28];
    const startMonthsAgo = [6, 5, 4, 8, 3, 12, 2, 7];
    const tenancies = await tx
      .insert(tenancy)
      .values(
        tenants.map((t, i) => {
          const start = shiftMonth(today.year, today.month, -startMonthsAgo[i]);
          return {
            organizationId: org.id,
            roomId: rooms[i].id,
            tenantId: t.id,
            startDate: isoDate(start.year, start.month, dueDays[i]),
            monthlyRent: rooms[i].monthlyRent,
            dueDayOfMonth: dueDays[i],
            deposit: i % 3 === 0 ? 500_000 : null,
            status: "active" as const,
          };
        }),
      )
      .returning();

    // Current-month invoices for the 8 tenancies — mixed statuses:
    //  0: paid      (confirmed full payment)
    //  1: paid      (rent + late fee item, confirmed full payment)
    //  2: paid      (confirmed full payment)
    //  3: unpaid    (due in the future)
    //  4: unpaid    (pending payment awaiting confirmation)
    //  5: overdue   (due date passed, no payment)
    //  6: overdue   (due date passed, no payment)
    //  7: partial   (confirmed payment < total)
    const LATE_FEE = 50_000;
    for (let i = 0; i < tenancies.length; i++) {
      const t = tenancies[i];
      const rent = t.monthlyRent;
      const hasLateFee = i === 1;
      const total = hasLateFee ? rent + LATE_FEE : rent;

      // Guarantee past due dates for overdue rows and future for unpaid
      // regardless of the day the seed runs.
      const dueDate =
        i === 5 || i === 6
          ? addDays(todayIso, -(5 + i)) // in the past → overdue
          : i === 3 || i === 4
            ? addDays(todayIso, 5 + i) // in the future → unpaid
            : isoDate(
                today.year,
                today.month,
                Math.min(t.dueDayOfMonth, daysInMonth(today.year, today.month)),
              );

      const status =
        i <= 2
          ? ("paid" as const)
          : i === 7
            ? ("partial" as const)
            : i >= 5
              ? ("overdue" as const)
              : ("unpaid" as const);

      const [inv] = await tx
        .insert(invoice)
        .values({
          organizationId: org.id,
          tenancyId: t.id,
          periodStart,
          periodEnd,
          dueDate,
          totalAmount: total,
          status,
        })
        .returning();

      const items = [
        {
          organizationId: org.id,
          invoiceId: inv.id,
          description: `Sewa ${monthLabel}`,
          amount: rent,
        },
      ];
      if (hasLateFee) {
        items.push({
          organizationId: org.id,
          invoiceId: inv.id,
          description: "Denda keterlambatan",
          amount: LATE_FEE,
        });
      }
      await tx.insert(invoiceItem).values(items);

      // Payments
      if (i <= 2) {
        // Fully paid, confirmed.
        await tx.insert(payment).values({
          organizationId: org.id,
          invoiceId: inv.id,
          amount: total,
          paidAt: addDays(todayIso, -3),
          method: i === 2 ? ("cash" as const) : ("transfer" as const),
          proofFileUrl:
            i === 2
              ? null
              : `https://files.example.com/proof-seed-${i + 1}.jpg`,
          status: "confirmed" as const,
          recordedByUserId: newOwnerId,
          confirmedByUserId: newOwnerId,
          confirmedAt: new Date(),
        });
      } else if (i === 4) {
        // Payment submitted, awaiting confirmation (pending).
        await tx.insert(payment).values({
          organizationId: org.id,
          invoiceId: inv.id,
          amount: total,
          paidAt: todayIso,
          method: "transfer" as const,
          proofFileUrl: "https://files.example.com/proof-seed-pending.jpg",
          status: "pending" as const,
          recordedByUserId: newOwnerId,
        });
      } else if (i === 7) {
        // Partial: confirmed payment of half the total.
        await tx.insert(payment).values({
          organizationId: org.id,
          invoiceId: inv.id,
          amount: Math.floor(total / 2),
          paidAt: addDays(todayIso, -2),
          method: "transfer" as const,
          proofFileUrl: "https://files.example.com/proof-seed-partial.jpg",
          status: "confirmed" as const,
          recordedByUserId: newOwnerId,
          confirmedByUserId: newOwnerId,
          confirmedAt: new Date(),
        });
      }
    }

    return newOwnerId;
  });

  console.log("Seed complete:");
  console.log(
    `  1 owner user (${DEV_OWNER_EMAIL} / ${DEV_OWNER_PASSWORD}) id=${ownerUserId}`,
  );
  console.log(
    "  1 organization, 1 property, 12 rooms (8 occupied / 3 vacant / 1 maintenance)",
  );
  console.log("  8 tenants, 8 active tenancies");
  console.log(
    "  8 invoices: 3 paid, 2 unpaid (1 with pending payment), 2 overdue, 1 partial",
  );
}

seed()
  .then(async () => {
    await pool.end();
  })
  .catch(async (err) => {
    console.error(err);
    await pool.end();
    process.exit(1);
  });
