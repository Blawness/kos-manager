import { describe, expect, it } from "vitest";
import {
  generateRoomLabels,
  MAX_BULK_ROOMS,
  planBulkRoomLabels,
} from "@/lib/rooms/labels";

describe("generateRoomLabels", () => {
  it("pads the numeric suffix to two digits by default", () => {
    expect(generateRoomLabels("A-", 1, 3)).toEqual(["A-01", "A-02", "A-03"]);
  });

  it("produces the full inclusive range (1..20)", () => {
    const labels = generateRoomLabels("A-", 1, 20);
    expect(labels).toHaveLength(20);
    expect(labels[0]).toBe("A-01");
    expect(labels.at(-1)).toBe("A-20");
  });

  it("does not truncate numbers wider than the padding", () => {
    expect(generateRoomLabels("K", 9, 11)).toEqual(["K09", "K10", "K11"]);
  });

  it("respects a custom padding width", () => {
    expect(generateRoomLabels("A-", 1, 1, 3)).toEqual(["A-001"]);
  });

  it("supports a single-element range", () => {
    expect(generateRoomLabels("A-", 5, 5)).toEqual(["A-05"]);
  });

  it("rejects rangeEnd < rangeStart", () => {
    expect(() => generateRoomLabels("A-", 5, 1)).toThrow(RangeError);
  });

  it("rejects non-integer bounds", () => {
    expect(() => generateRoomLabels("A-", 1.5, 3)).toThrow(RangeError);
  });

  it("rejects negative bounds", () => {
    expect(() => generateRoomLabels("A-", -1, 3)).toThrow(RangeError);
  });

  it("rejects a range larger than the max", () => {
    expect(() => generateRoomLabels("A-", 1, MAX_BULK_ROOMS + 1)).toThrow(
      RangeError,
    );
  });

  it("allows exactly the max number of rooms", () => {
    expect(generateRoomLabels("A-", 1, MAX_BULK_ROOMS)).toHaveLength(
      MAX_BULK_ROOMS,
    );
  });
});

describe("planBulkRoomLabels", () => {
  it("creates all labels when none exist", () => {
    const plan = planBulkRoomLabels(
      { prefix: "A-", rangeStart: 1, rangeEnd: 3 },
      [],
    );
    expect(plan.toCreate).toEqual(["A-01", "A-02", "A-03"]);
    expect(plan.skipped).toEqual([]);
  });

  it("skips labels that already exist for the property", () => {
    const plan = planBulkRoomLabels(
      { prefix: "A-", rangeStart: 1, rangeEnd: 4 },
      ["A-02", "A-04"],
    );
    expect(plan.toCreate).toEqual(["A-01", "A-03"]);
    expect(plan.skipped).toEqual(["A-02", "A-04"]);
  });

  it("skips everything when the whole range already exists", () => {
    const plan = planBulkRoomLabels(
      { prefix: "A-", rangeStart: 1, rangeEnd: 2 },
      ["A-01", "A-02", "unrelated"],
    );
    expect(plan.toCreate).toEqual([]);
    expect(plan.skipped).toEqual(["A-01", "A-02"]);
  });

  it("propagates range validation errors", () => {
    expect(() =>
      planBulkRoomLabels({ prefix: "A-", rangeStart: 3, rangeEnd: 1 }, []),
    ).toThrow(RangeError);
  });
});
