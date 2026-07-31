import type { RoomStatus } from "@/lib/rooms/status-tokens";

/**
 * Guarded room status transitions for the MANUAL `updateRoom` action.
 *
 * Invariant we protect: an `occupied` room reflects a live (active) tenancy.
 * Tenancy lifecycle (Phase 3.2) is the ONLY thing that may set/clear
 * `occupied`; the owner must never manually contradict it. Concretely:
 *
 *  - `occupied` cannot be set manually (it is derived from an active tenancy).
 *  - `vacant` / `maintenance` cannot be set while an active tenancy exists
 *    (end the tenancy first).
 *  - A no-op (next === current) is always allowed.
 */

export type StatusTransitionResult =
  | { ok: true }
  | { ok: false; reason: string };

export function canSetRoomStatus(params: {
  current: RoomStatus;
  next: RoomStatus;
  hasActiveTenancy: boolean;
}): StatusTransitionResult {
  const { current, next, hasActiveTenancy } = params;

  if (current === next) {
    return { ok: true };
  }

  if (next === "occupied") {
    return {
      ok: false,
      reason:
        'Status "terisi" dikelola otomatis oleh penyewaan aktif dan tidak bisa diatur manual.',
    };
  }

  // next is "vacant" or "maintenance"
  if (hasActiveTenancy) {
    return {
      ok: false,
      reason:
        "Kamar masih memiliki penyewaan aktif. Akhiri penyewaan terlebih dahulu sebelum mengubah status kamar.",
    };
  }

  return { ok: true };
}
