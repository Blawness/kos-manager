import { describe, expect, it } from "vitest";
import {
  isTierPriceResolvedOrPlaceholder,
  PRICING_PLACEHOLDER_LABEL,
  PRICING_TIERS,
} from "./pricing";

describe("PRICING_TIERS", () => {
  it("has exactly three tiers", () => {
    expect(PRICING_TIERS).toHaveLength(3);
  });

  it("uses stable, unique ids", () => {
    const ids = PRICING_TIERS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("marks exactly one tier as highlighted", () => {
    expect(PRICING_TIERS.filter((t) => t.highlighted)).toHaveLength(1);
  });

  // Guard for PRD Open Question #5: while prices are undecided every tier MUST
  // stay flagged as a placeholder. If someone later flips a tier to final they
  // are forced (by the next test) to provide a real number.
  it("keeps every tier flagged as a placeholder until prices are decided", () => {
    for (const tier of PRICING_TIERS) {
      expect(tier.isPlaceholder).toBe(true);
    }
  });

  it("shows the placeholder label (never a fabricated number) while placeholder", () => {
    for (const tier of PRICING_TIERS) {
      if (tier.isPlaceholder) {
        expect(tier.priceMonthly).toBeNull();
        expect(tier.priceLabel).toBe(PRICING_PLACEHOLDER_LABEL);
      }
    }
  });

  // Fails if a tier is set final (isPlaceholder: false) but has no valid price:
  // no half-finished tier can slip through without a real number.
  it("never has a final tier without a valid numeric price", () => {
    for (const tier of PRICING_TIERS) {
      expect(isTierPriceResolvedOrPlaceholder(tier)).toBe(true);
    }
  });

  it("guard rejects a final tier that is missing a price", () => {
    expect(
      isTierPriceResolvedOrPlaceholder({
        id: "broken",
        name: "Broken",
        description: "",
        isPlaceholder: false,
        priceMonthly: null,
        priceLabel: "",
        highlighted: false,
        features: [],
        ctaLabel: "",
        ctaHref: "/sign-up",
      }),
    ).toBe(false);
  });
});
