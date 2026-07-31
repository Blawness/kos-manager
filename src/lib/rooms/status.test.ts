import { describe, expect, it } from "vitest";
import { canSetRoomStatus } from "@/lib/rooms/status";

describe("canSetRoomStatus", () => {
  it("allows a no-op transition regardless of tenancy", () => {
    expect(
      canSetRoomStatus({
        current: "occupied",
        next: "occupied",
        hasActiveTenancy: true,
      }),
    ).toEqual({ ok: true });
    expect(
      canSetRoomStatus({
        current: "vacant",
        next: "vacant",
        hasActiveTenancy: false,
      }),
    ).toEqual({ ok: true });
  });

  it("rejects manually setting a room to occupied", () => {
    const res = canSetRoomStatus({
      current: "vacant",
      next: "occupied",
      hasActiveTenancy: false,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toMatch(/dikelola otomatis/i);
    }
  });

  it("rejects occupied even when an active tenancy exists (still not manual)", () => {
    // Guards against 'maintenance' -> 'occupied' shortcuts; occupied is derived.
    const res = canSetRoomStatus({
      current: "maintenance",
      next: "occupied",
      hasActiveTenancy: true,
    });
    expect(res.ok).toBe(false);
  });

  it("rejects vacant while an active tenancy exists", () => {
    const res = canSetRoomStatus({
      current: "occupied",
      next: "vacant",
      hasActiveTenancy: true,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toMatch(/penyewaan aktif/i);
    }
  });

  it("rejects maintenance while an active tenancy exists", () => {
    const res = canSetRoomStatus({
      current: "occupied",
      next: "maintenance",
      hasActiveTenancy: true,
    });
    expect(res.ok).toBe(false);
  });

  it("allows vacant/maintenance when there is no active tenancy", () => {
    expect(
      canSetRoomStatus({
        current: "occupied",
        next: "vacant",
        hasActiveTenancy: false,
      }),
    ).toEqual({ ok: true });
    expect(
      canSetRoomStatus({
        current: "vacant",
        next: "maintenance",
        hasActiveTenancy: false,
      }),
    ).toEqual({ ok: true });
    expect(
      canSetRoomStatus({
        current: "maintenance",
        next: "vacant",
        hasActiveTenancy: false,
      }),
    ).toEqual({ ok: true });
  });
});
