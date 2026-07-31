import { describe, expect, it } from "vitest";
import { computeInvoiceStatus } from "@/lib/payments/status";

/**
 * Unit tests for the pure invoice-status rule. The load-bearing correctness
 * point: an invoice is `paid` ONLY when the SUM of CONFIRMED payments reaches
 * the total; pending payments never count.
 */

const NOT_DUE = { dueDate: "2025-01-31", asOf: "2025-01-15" } as const;
const PAST_DUE = { dueDate: "2025-01-05", asOf: "2025-01-15" } as const;

describe("computeInvoiceStatus", () => {
  it("is unpaid when nothing confirmed and not yet due", () => {
    expect(
      computeInvoiceStatus({
        totalAmount: 1_000_000,
        confirmedPaidSum: 0,
        ...NOT_DUE,
      }),
    ).toBe("unpaid");
  });

  it("is overdue when nothing confirmed and past due", () => {
    expect(
      computeInvoiceStatus({
        totalAmount: 1_000_000,
        confirmedPaidSum: 0,
        ...PAST_DUE,
      }),
    ).toBe("overdue");
  });

  it("is partial when 0 < confirmed < total and not yet due", () => {
    expect(
      computeInvoiceStatus({
        totalAmount: 1_000_000,
        confirmedPaidSum: 400_000,
        ...NOT_DUE,
      }),
    ).toBe("partial");
  });

  it("is paid when confirmed sum equals the total", () => {
    expect(
      computeInvoiceStatus({
        totalAmount: 1_000_000,
        confirmedPaidSum: 1_000_000,
        ...NOT_DUE,
      }),
    ).toBe("paid");
  });

  it("is paid when confirmed sum exceeds the total (overpayment)", () => {
    expect(
      computeInvoiceStatus({
        totalAmount: 1_000_000,
        confirmedPaidSum: 1_200_000,
        ...NOT_DUE,
      }),
    ).toBe("paid");
  });

  it("becomes paid once cumulative partials reach the total", () => {
    // Two confirmed partials: 600k + 400k = 1,000,000 → total reached.
    expect(
      computeInvoiceStatus({
        totalAmount: 1_000_000,
        confirmedPaidSum: 600_000 + 400_000,
        ...NOT_DUE,
      }),
    ).toBe("paid");
  });

  it("is paid even when past due, once fully confirmed", () => {
    expect(
      computeInvoiceStatus({
        totalAmount: 1_000_000,
        confirmedPaidSum: 1_000_000,
        ...PAST_DUE,
      }),
    ).toBe("paid");
  });

  it("prefers overdue over partial for a partially-paid, past-due invoice", () => {
    // Consistent with markOverdueInvoices (unpaid + partial past-due → overdue).
    expect(
      computeInvoiceStatus({
        totalAmount: 1_000_000,
        confirmedPaidSum: 400_000,
        ...PAST_DUE,
      }),
    ).toBe("overdue");
  });

  it("does NOT count a pending payment toward paid/partial", () => {
    // hasPending must never change the outcome: with 0 confirmed it stays
    // unpaid regardless of a pending proof awaiting confirmation.
    const withPending = computeInvoiceStatus({
      totalAmount: 1_000_000,
      confirmedPaidSum: 0,
      hasPending: true,
      ...NOT_DUE,
    });
    const withoutPending = computeInvoiceStatus({
      totalAmount: 1_000_000,
      confirmedPaidSum: 0,
      hasPending: false,
      ...NOT_DUE,
    });
    expect(withPending).toBe("unpaid");
    expect(withoutPending).toBe("unpaid");
  });

  it("does NOT reach paid on a pending-only invoice with a full-amount proof", () => {
    // A pending proof for the full amount contributes 0 to the confirmed sum.
    expect(
      computeInvoiceStatus({
        totalAmount: 1_000_000,
        confirmedPaidSum: 0,
        hasPending: true,
        ...NOT_DUE,
      }),
    ).toBe("unpaid");
  });
});
