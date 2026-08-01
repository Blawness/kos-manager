"use client";

import { useEffect, useState } from "react";
import {
  ROOM_STATUS_TOKENS,
  type RoomStatusToken,
} from "@/lib/rooms/status-tokens";
import { cn } from "@/lib/utils";

/**
 * Papan kamar demo yang hidup: status kamar berganti pelan-pelan agar terlihat
 * seperti dashboard yang sedang dipakai.
 *
 * Warna TIDAK PERNAH ditulis di sini — semuanya lewat `ROOM_STATUS_TOKENS`,
 * sumber tunggal yang sama dengan dashboard pemilik.
 */

const ROOM_LABELS = [
  "01",
  "02",
  "03",
  "04",
  "05",
  "06",
  "07",
  "08",
  "09",
  "10",
  "11",
  "12",
];

/** Urutan tetap (bukan acak) supaya render server & klien selalu sama. */
const FRAMES: RoomStatusToken[][] = [
  [
    "occupied-paid",
    "occupied-paid",
    "occupied-overdue",
    "vacant",
    "occupied-paid",
    "maintenance",
    "occupied-overdue",
    "occupied-paid",
    "occupied-paid",
    "vacant",
    "occupied-paid",
    "occupied-overdue",
  ],
  [
    "occupied-paid",
    "occupied-paid",
    "occupied-paid",
    "vacant",
    "occupied-paid",
    "maintenance",
    "occupied-overdue",
    "occupied-paid",
    "occupied-paid",
    "occupied-paid",
    "occupied-paid",
    "occupied-overdue",
  ],
  [
    "occupied-paid",
    "occupied-paid",
    "occupied-paid",
    "occupied-paid",
    "occupied-paid",
    "occupied-paid",
    "occupied-paid",
    "occupied-paid",
    "occupied-paid",
    "occupied-paid",
    "occupied-paid",
    "occupied-overdue",
  ],
];

export const BOARD_LEGEND: RoomStatusToken[] = [
  "occupied-paid",
  "occupied-overdue",
  "vacant",
  "maintenance",
];

type RoomBoardProps = {
  /** Jumlah kamar yang ditampilkan (dipotong dari awal daftar). */
  count?: number;
  /** Jeda antar frame (ms). */
  interval?: number;
  /** Tampilkan ringkasan angka yang ikut berubah mengikuti papan. */
  showSummary?: boolean;
  className?: string;
  cellClassName?: string;
};

export function RoomBoard({
  count = 12,
  interval = 2600,
  showSummary = false,
  className,
  cellClassName,
}: RoomBoardProps) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const id = window.setInterval(() => {
      setFrame((current) => (current + 1) % FRAMES.length);
    }, interval);

    return () => window.clearInterval(id);
  }, [interval]);

  const statuses = FRAMES[frame].slice(0, count);
  const summary: { label: string; value: number }[] = [
    {
      label: "Terisi",
      value: statuses.filter((token) => token === "occupied-paid").length,
    },
    {
      label: "Menunggak",
      value: statuses.filter((token) => token === "occupied-overdue").length,
    },
    {
      label: "Kosong",
      value: statuses.filter((token) => token === "vacant").length,
    },
  ];

  return (
    <>
      <div
        className={cn(
          "grid grid-cols-3 gap-1.5 sm:grid-cols-4 sm:gap-2",
          className,
        )}
      >
        {ROOM_LABELS.slice(0, count).map((label, index) => {
          const token = statuses[index];
          const meta = ROOM_STATUS_TOKENS[token];
          const overdue = token === "occupied-overdue";

          return (
            <div
              key={label}
              data-status={token}
              title={`Kamar ${label} · ${meta.label}`}
              className={cn(
                "group relative flex items-center justify-between overflow-hidden rounded-md border border-l-2 bg-card px-2.5 py-2 transition-[border-color,transform,box-shadow,background-color] duration-500 ease-out hover:-translate-y-0.5 hover:shadow-sm",
                meta.borderClassName,
                cellClassName,
              )}
            >
              <span className="truncate font-mono text-xs font-medium tabular-nums sm:text-sm">
                {label}
              </span>
              <span className="relative flex size-2 shrink-0 items-center justify-center">
                {overdue ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute inset-0 animate-ping-soft rounded-full",
                      meta.dotClassName,
                    )}
                  />
                ) : null}
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2 rounded-full transition-colors duration-500",
                    meta.dotClassName,
                  )}
                />
              </span>
              <span className="sr-only">{meta.label}</span>
            </div>
          );
        })}
      </div>

      {showSummary ? (
        <>
          <BoardLegend className="mt-4" />
          <dl className="mt-4 grid grid-cols-3 gap-3 border-t pt-4">
            {summary.map((item) => (
              <div key={item.label}>
                <dt className="text-[11px] text-muted-foreground">
                  {item.label}
                </dt>
                <dd className="font-mono text-xl font-semibold tabular-nums">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </>
      ) : null}
    </>
  );
}

/** Keterangan warna papan kamar. */
export function BoardLegend({ className }: { className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1.5", className)}>
      {BOARD_LEGEND.map((token) => (
        <li
          key={token}
          className="flex items-center gap-1.5 text-xs text-muted-foreground"
        >
          <span
            aria-hidden="true"
            className={cn(
              "size-2 shrink-0 rounded-full",
              ROOM_STATUS_TOKENS[token].dotClassName,
            )}
          />
          {ROOM_STATUS_TOKENS[token].label}
        </li>
      ))}
    </ul>
  );
}
