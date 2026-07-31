import { describe, expect, it } from "vitest";

/**
 * Robots policy assertion (mechanism: Next.js Metadata API `robots` field).
 *
 * Each route-group `layout.tsx` exports a static `metadata` object. Next.js
 * merges these down the segment tree and renders the corresponding
 * `<meta name="robots">` tag. Here we read those exports directly:
 *   - the (marketing) group must be indexable,
 *   - the authenticated (owner) and (tenant) groups must be noindex.
 */
import { metadata as marketingMetadata } from "./(marketing)/layout";
import { metadata as ownerMetadata } from "./(owner)/layout";
import { metadata as tenantMetadata } from "./(tenant)/layout";

type RobotsObject = { index?: boolean; follow?: boolean };

describe("route-group robots metadata", () => {
  it("marketing group is indexable", () => {
    const robots = marketingMetadata.robots as RobotsObject;
    expect(robots).toBeTruthy();
    expect(robots.index).toBe(true);
    expect(robots.follow).toBe(true);
  });

  it("owner group is noindex", () => {
    const robots = ownerMetadata.robots as RobotsObject;
    expect(robots).toBeTruthy();
    expect(robots.index).toBe(false);
  });

  it("tenant group is noindex", () => {
    const robots = tenantMetadata.robots as RobotsObject;
    expect(robots).toBeTruthy();
    expect(robots.index).toBe(false);
  });
});
