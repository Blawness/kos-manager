/**
 * Pure helpers for bulk room label generation (`bulkCreateRooms`).
 *
 * Kept free of any DB access so they are trivially unit-testable: given a
 * prefix, a numeric range and the labels that already exist, produce the
 * padded labels to create while skipping duplicates (idempotent-ish).
 */

/** Upper bound on how many rooms one bulk operation may create. */
export const MAX_BULK_ROOMS = 100;

/** Padding width for the numeric suffix (e.g. 2 → "01").*/
export const DEFAULT_LABEL_PADDING = 2;

/**
 * Generates the full, ordered list of labels for a range, e.g.
 * `generateRoomLabels("A-", 1, 3)` → `["A-01", "A-02", "A-03"]`.
 *
 * @throws {RangeError} for non-integer bounds, `rangeEnd < rangeStart`,
 *   negative bounds, or a range larger than {@link MAX_BULK_ROOMS}.
 */
export function generateRoomLabels(
  prefix: string,
  rangeStart: number,
  rangeEnd: number,
  padding: number = DEFAULT_LABEL_PADDING,
): string[] {
  if (!Number.isInteger(rangeStart) || !Number.isInteger(rangeEnd)) {
    throw new RangeError("Rentang harus berupa bilangan bulat.");
  }
  if (rangeStart < 0 || rangeEnd < 0) {
    throw new RangeError("Rentang tidak boleh negatif.");
  }
  if (rangeEnd < rangeStart) {
    throw new RangeError(
      "Akhir rentang tidak boleh lebih kecil dari awal rentang.",
    );
  }
  const count = rangeEnd - rangeStart + 1;
  if (count > MAX_BULK_ROOMS) {
    throw new RangeError(`Maksimal ${MAX_BULK_ROOMS} kamar per proses.`);
  }

  const labels: string[] = [];
  for (let n = rangeStart; n <= rangeEnd; n++) {
    labels.push(`${prefix}${String(n).padStart(padding, "0")}`);
  }
  return labels;
}

export type BulkRoomLabelPlan = {
  /** Labels that do not yet exist and should be inserted, in order. */
  toCreate: string[];
  /** Labels skipped because they already exist for the property. */
  skipped: string[];
};

/**
 * Builds an insert plan for a bulk range, skipping any label that already
 * exists for the property so re-running the same range is safe.
 */
export function planBulkRoomLabels(
  params: {
    prefix: string;
    rangeStart: number;
    rangeEnd: number;
    padding?: number;
  },
  existingLabels: readonly string[],
): BulkRoomLabelPlan {
  const all = generateRoomLabels(
    params.prefix,
    params.rangeStart,
    params.rangeEnd,
    params.padding ?? DEFAULT_LABEL_PADDING,
  );
  const existing = new Set(existingLabels);

  const toCreate: string[] = [];
  const skipped: string[] = [];
  for (const label of all) {
    if (existing.has(label)) {
      skipped.push(label);
    } else {
      toCreate.push(label);
    }
  }
  return { toCreate, skipped };
}
