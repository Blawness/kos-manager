import {
  ROOM_STATUS_TOKENS,
  type RoomStatus,
  type RoomStatusToken,
  roomStatusToken,
} from "@/lib/rooms/status-tokens";
import { cn } from "@/lib/utils";

/**
 * Shared room-status indicator. Maps a room status → CSS-variable color token
 * (never a hardcoded color). Reused by the property detail page and, later, the
 * dashboard (3.6) and public landing page (3.8).
 *
 * Pass a raw `RoomStatus` (with optional `overdue` for occupied rooms) or a
 * fully resolved `RoomStatusToken` directly.
 */

type RoomStatusBadgeProps = {
  className?: string;
} & (
  | { status: RoomStatus; overdue?: boolean; token?: never }
  | { token: RoomStatusToken; status?: never; overdue?: never }
);

export function RoomStatusBadge(props: RoomStatusBadgeProps) {
  const token: RoomStatusToken =
    "token" in props && props.token
      ? props.token
      : roomStatusToken(props.status as RoomStatus, {
          overdue: props.overdue,
        });

  const meta = ROOM_STATUS_TOKENS[token];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 border px-1.5 py-0.5 text-xs whitespace-nowrap",
        props.className,
      )}
      data-status={token}
    >
      <span
        aria-hidden="true"
        className={cn("size-2 shrink-0", meta.dotClassName)}
      />
      {meta.label}
    </span>
  );
}
