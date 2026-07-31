/**
 * Single source of truth for room status → color token + Indonesian label.
 *
 * Colors live in CSS variables (see `globals.css`): `--status-vacant`,
 * `--status-occupied-paid`, `--status-occupied-overdue`, `--status-maintenance`.
 * Tailwind exposes them as `bg-status-*` / `text-status-*` / `border-status-*`
 * utilities. NEVER hardcode a color in JSX — always go through this map so the
 * dashboard (3.6) and landing page (3.8) render identical indicators.
 */

/** Raw room status as stored in the DB (`room_status` enum). */
export type RoomStatus = "vacant" | "occupied" | "maintenance";

/**
 * Display token. An `occupied` room is split into paid vs overdue for the
 * dashboard/landing views; that distinction depends on invoice state, which
 * arrives in later phases. Phase 3.1 has no invoices yet, so occupied rooms
 * default to `occupied-paid`.
 */
export type RoomStatusToken =
  | "vacant"
  | "occupied-paid"
  | "occupied-overdue"
  | "maintenance";

type RoomStatusTokenMeta = {
  /** Sentence-case Indonesian label shown to the user. */
  label: string;
  /** Tailwind class for a solid swatch/dot (uses the CSS variable). */
  dotClassName: string;
  /** Tailwind class for the swatch border (uses the CSS variable). */
  borderClassName: string;
};

export const ROOM_STATUS_TOKENS: Record<RoomStatusToken, RoomStatusTokenMeta> =
  {
    vacant: {
      label: "Kosong",
      dotClassName: "bg-status-vacant",
      borderClassName: "border-status-vacant",
    },
    "occupied-paid": {
      label: "Terisi",
      dotClassName: "bg-status-occupied-paid",
      borderClassName: "border-status-occupied-paid",
    },
    "occupied-overdue": {
      label: "Menunggak",
      dotClassName: "bg-status-occupied-overdue",
      borderClassName: "border-status-occupied-overdue",
    },
    maintenance: {
      label: "Perbaikan",
      dotClassName: "bg-status-maintenance",
      borderClassName: "border-status-maintenance",
    },
  };

/**
 * Resolves a raw room status into a display token. Pass `overdue: true` (later
 * phases) to render an occupied room as overdue instead of paid.
 */
export function roomStatusToken(
  status: RoomStatus,
  opts?: { overdue?: boolean },
): RoomStatusToken {
  switch (status) {
    case "vacant":
      return "vacant";
    case "maintenance":
      return "maintenance";
    case "occupied":
      return opts?.overdue ? "occupied-overdue" : "occupied-paid";
  }
}

/** Sentence-case Indonesian label for a raw room status. */
export function roomStatusLabel(status: RoomStatus): string {
  return ROOM_STATUS_TOKENS[roomStatusToken(status)].label;
}
