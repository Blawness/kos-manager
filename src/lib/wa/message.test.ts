import { describe, expect, it } from "vitest";
import {
  buildInvoiceMessage,
  buildInvoiceWaLink,
  buildWaLink,
} from "./message";
import { DEFAULT_WA_TEMPLATE } from "./template";

const INVOICE = {
  tenantFullName: "Budi Santoso",
  roomLabel: "Kamar A1",
  periodStart: "2026-08-01",
  dueDate: "2026-08-05",
  totalAmount: 1_500_000,
};

describe("buildInvoiceMessage", () => {
  it("renders id-ID period (Bulan Tahun), rupiah and long date", () => {
    const text = buildInvoiceMessage(INVOICE, {
      waTemplate: null,
      paymentInstructions: null,
    });
    expect(text).toContain("Agustus 2026"); // periode id-ID
    expect(text).toContain("Rp1.500.000"); // jumlah id-ID
    expect(text).toContain("5 Agustus 2026"); // jatuh tempo id-ID
    expect(text).toContain("Budi Santoso");
    expect(text).toContain("Kamar A1");
    // No literal placeholders left over.
    expect(text).not.toMatch(/\{[a-z_]+\}/);
  });

  it("falls back to the default template when org has none", () => {
    const text = buildInvoiceMessage(INVOICE, {
      waTemplate: null,
      paymentInstructions: null,
    });
    expect(text.startsWith("Halo Budi Santoso")).toBe(true);
    // Same shape as the default template rendered.
    expect(DEFAULT_WA_TEMPLATE.startsWith("Halo {nama}")).toBe(true);
  });

  it("uses a custom template", () => {
    const text = buildInvoiceMessage(INVOICE, {
      waTemplate: "Tagihan {kamar}: {jumlah}.",
      paymentInstructions: null,
    });
    expect(text).toBe("Tagihan Kamar A1: Rp1.500.000.");
  });

  it("appends payment instructions after a blank line when present", () => {
    const text = buildInvoiceMessage(INVOICE, {
      waTemplate: "Bayar {jumlah}.",
      paymentInstructions: "Transfer ke BCA 123.",
    });
    expect(text).toBe("Bayar Rp1.500.000.\n\nTransfer ke BCA 123.");
  });
});

describe("buildWaLink", () => {
  it("builds a wa.me link (number without +) with URL-encoded text", () => {
    const link = buildWaLink("+6281234567890", "Halo, bayar Rp1.500.000?");
    expect(link).toBe(
      "https://wa.me/6281234567890?text=" +
        encodeURIComponent("Halo, bayar Rp1.500.000?"),
    );
    // Spaces encoded as %20, not "+"; the "?" inside text is escaped.
    expect(link).toContain("%20");
    expect(link).toContain("Rp1.500.000%3F");
    // Only the wa.me query "?text=" is a real "?"; none survive from the body.
    expect(link.split("?").length).toBe(2);
  });
});

describe("buildInvoiceWaLink", () => {
  it("normalizes an ID phone and encodes the built message", () => {
    const link = buildInvoiceWaLink(
      { ...INVOICE, tenantPhone: "081234567890" },
      { waTemplate: "Bayar {jumlah}.", paymentInstructions: null },
    );
    expect(link).toBe(
      "https://wa.me/6281234567890?text=" +
        encodeURIComponent("Bayar Rp1.500.000."),
    );
  });

  it("returns null when the tenant phone is invalid", () => {
    const link = buildInvoiceWaLink(
      { ...INVOICE, tenantPhone: "not-a-phone" },
      { waTemplate: null, paymentInstructions: null },
    );
    expect(link).toBeNull();
  });
});
