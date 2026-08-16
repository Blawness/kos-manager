import { describe, expect, it } from "vitest";
import {
  computeInvoiceOutstanding,
  dueTone,
  formatTenantDueLabel,
} from "./outstanding";

/** Pembayaran minimal — hanya field yang dibaca oleh helper. */
function pay(amount: number, status: "pending" | "confirmed" | "rejected") {
  return { amount, status };
}

describe("computeInvoiceOutstanding", () => {
  it("menganggap tagihan tanpa pembayaran terutang penuh", () => {
    expect(
      computeInvoiceOutstanding({ totalAmount: 900_000, payments: [] }),
    ).toEqual({
      confirmedSum: 0,
      pendingSum: 0,
      outstanding: 900_000,
      hasPending: false,
    });
  });

  it("mengurangi sisa hanya dengan pembayaran terkonfirmasi", () => {
    const result = computeInvoiceOutstanding({
      totalAmount: 900_000,
      payments: [pay(400_000, "confirmed")],
    });
    expect(result.confirmedSum).toBe(400_000);
    expect(result.outstanding).toBe(500_000);
  });

  // Aturan inti produk: uang yang belum dikonfirmasi pemilik TIDAK PERNAH
  // mengurangi sisa tagihan — sejalan dengan computeInvoiceStatus.
  it("tidak pernah mengurangi sisa dengan pembayaran pending", () => {
    const result = computeInvoiceOutstanding({
      totalAmount: 900_000,
      payments: [pay(900_000, "pending")],
    });
    expect(result.outstanding).toBe(900_000);
    expect(result.pendingSum).toBe(900_000);
    expect(result.hasPending).toBe(true);
  });

  it("mengabaikan pembayaran yang ditolak sepenuhnya", () => {
    const result = computeInvoiceOutstanding({
      totalAmount: 900_000,
      payments: [pay(900_000, "rejected")],
    });
    expect(result).toEqual({
      confirmedSum: 0,
      pendingSum: 0,
      outstanding: 900_000,
      hasPending: false,
    });
  });

  it("menjumlahkan beberapa pembayaran per status", () => {
    const result = computeInvoiceOutstanding({
      totalAmount: 1_000_000,
      payments: [
        pay(300_000, "confirmed"),
        pay(200_000, "confirmed"),
        pay(150_000, "pending"),
        pay(500_000, "rejected"),
      ],
    });
    expect(result).toEqual({
      confirmedSum: 500_000,
      pendingSum: 150_000,
      outstanding: 500_000,
      hasPending: true,
    });
  });

  // Kelebihan bayar tidak boleh menghasilkan sisa negatif: penyewa akan
  // membaca "-Rp50.000" sebagai tagihan, bukan sebagai kelebihan.
  it("menjepit sisa di nol saat pembayaran melebihi total", () => {
    const result = computeInvoiceOutstanding({
      totalAmount: 900_000,
      payments: [pay(950_000, "confirmed")],
    });
    expect(result.outstanding).toBe(0);
    expect(result.confirmedSum).toBe(950_000);
  });

  it("menghasilkan sisa nol saat lunas persis", () => {
    expect(
      computeInvoiceOutstanding({
        totalAmount: 900_000,
        payments: [pay(900_000, "confirmed")],
      }).outstanding,
    ).toBe(0);
  });
});

describe("formatTenantDueLabel", () => {
  it("menyebut jumlah hari keterlambatan saat lewat jatuh tempo", () => {
    expect(formatTenantDueLabel("2026-08-05", "2026-08-16")).toBe(
      "Telat 11 hari",
    );
  });

  it("menandai jatuh tempo hari ini", () => {
    expect(formatTenantDueLabel("2026-08-16", "2026-08-16")).toBe(
      "Jatuh tempo hari ini",
    );
  });

  it("memakai 'besok' alih-alih '1 hari lagi'", () => {
    expect(formatTenantDueLabel("2026-08-17", "2026-08-16")).toBe(
      "Jatuh tempo besok",
    );
  });

  it("menghitung mundur saat belum jatuh tempo", () => {
    expect(formatTenantDueLabel("2026-08-21", "2026-08-16")).toBe(
      "Jatuh tempo 5 hari lagi",
    );
  });

  it("menghitung lintas bulan dengan benar", () => {
    expect(formatTenantDueLabel("2026-09-02", "2026-08-28")).toBe(
      "Jatuh tempo 5 hari lagi",
    );
    expect(formatTenantDueLabel("2026-07-30", "2026-08-02")).toBe(
      "Telat 3 hari",
    );
  });
});

describe("dueTone", () => {
  it("membedakan nada telat, hari ini, dan mendatang", () => {
    expect(dueTone("2026-08-05", "2026-08-16")).toBe("late");
    expect(dueTone("2026-08-16", "2026-08-16")).toBe("today");
    expect(dueTone("2026-08-20", "2026-08-16")).toBe("upcoming");
  });
});
