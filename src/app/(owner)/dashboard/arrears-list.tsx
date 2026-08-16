"use client";

import { MessageCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { WaReminderButton } from "@/components/wa-reminder-button";
import { formatRupiah } from "@/lib/money";
import { formatDateId } from "@/lib/time";
import { cn } from "@/lib/utils";

/** One arrears row with its prebuilt WA draft link + display strings. */
export type ArrearsRowView = {
  invoiceId: string;
  tenantFullName: string;
  roomLabel: string;
  propertyName: string;
  totalAmount: number;
  dueDate: string;
  daysLate: number;
  /** Prefilled `wa.me` link, or null when the tenant phone is invalid. */
  waLink: string | null;
  /** "Terakhir ditagih …" label, or null when never reminded. */
  remindedLabel: string | null;
};

function lateLabel(daysLate: number): string {
  if (daysLate > 0) {
    return `Telat ${daysLate} hari`;
  }
  if (daysLate === 0) {
    return "Jatuh tempo hari ini";
  }
  return "Belum jatuh tempo";
}

/**
 * Owner arrears table with WhatsApp reminders. Each row has a "Tagih via WA"
 * button; checking rows enables a bulk action that lists the selected drafts as
 * individual `wa.me` links (v1 never auto-sends — the owner opens each one).
 */
export function ArrearsList({ rows }: { rows: ArrearsRowView[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);

  if (rows.length === 0) {
    return (
      <div className="mt-4 rounded-xl border border-dashed p-10 text-center">
        <p className="text-sm font-medium">Tidak ada tunggakan</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
          Semua tagihan sudah lunas. Kerja bagus!
        </p>
      </div>
    );
  }

  const allChecked = selected.size === rows.length;

  function toggle(invoiceId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(invoiceId)) {
        next.delete(invoiceId);
      } else {
        next.add(invoiceId);
      }
      return next;
    });
  }

  function toggleAll() {
    setSelected((prev) =>
      prev.size === rows.length
        ? new Set()
        : new Set(rows.map((r) => r.invoiceId)),
    );
  }

  const selectedRows = rows.filter((r) => selected.has(r.invoiceId));

  return (
    <>
      <div className="mt-4 flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {selected.size > 0
            ? `${selected.size} tagihan dipilih`
            : "Pilih beberapa tagihan untuk menagih sekaligus."}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={selected.size === 0}
          onClick={() => setBulkOpen(true)}
        >
          <MessageCircle /> Tagih massal ({selected.size})
        </Button>
      </div>

      <div className="mt-3 overflow-hidden rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-0">
                <input
                  type="checkbox"
                  checked={allChecked}
                  onChange={toggleAll}
                  aria-label="Pilih semua tunggakan"
                  className="size-4 align-middle accent-foreground"
                />
              </TableHead>
              <TableHead>Penyewa &amp; kamar</TableHead>
              <TableHead>Jatuh tempo</TableHead>
              <TableHead>Keterlambatan</TableHead>
              <TableHead className="text-right">Jumlah</TableHead>
              <TableHead className="text-right">Tagih</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.invoiceId}>
                <TableCell>
                  <input
                    type="checkbox"
                    checked={selected.has(row.invoiceId)}
                    onChange={() => toggle(row.invoiceId)}
                    aria-label={`Pilih tagihan ${row.tenantFullName}`}
                    className="size-4 align-middle accent-foreground"
                  />
                </TableCell>
                <TableCell>
                  <a
                    href={`/invoices/${row.invoiceId}`}
                    className="font-medium hover:underline"
                  >
                    {row.tenantFullName}
                  </a>
                  <span className="block text-xs text-muted-foreground">
                    {row.roomLabel} · {row.propertyName}
                  </span>
                </TableCell>
                <TableCell className="text-sm tabular-nums">
                  {formatDateId(row.dueDate)}
                </TableCell>
                <TableCell className="text-sm">
                  <span
                    className={cn(
                      row.daysLate > 0
                        ? "text-status-occupied-overdue"
                        : "text-muted-foreground",
                    )}
                  >
                    {lateLabel(row.daysLate)}
                  </span>
                </TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  {formatRupiah(row.totalAmount)}
                </TableCell>
                <TableCell className="text-right">
                  <WaReminderButton
                    invoiceId={row.invoiceId}
                    waLink={row.waLink}
                    remindedLabel={row.remindedLabel}
                    align="end"
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="rounded-none">
          <DialogHeader>
            <DialogTitle>
              Tagih via WA — {selectedRows.length} tagihan
            </DialogTitle>
            <DialogDescription>
              Buka setiap draf WhatsApp satu per satu. Pesan tidak terkirim
              otomatis — Anda menekan kirim di dalam WhatsApp.
            </DialogDescription>
          </DialogHeader>

          <ul className="divide-y border">
            {selectedRows.map((row) => (
              <li
                key={row.invoiceId}
                className="flex items-center justify-between gap-3 px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {row.tenantFullName}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {row.roomLabel} · {formatRupiah(row.totalAmount)}
                  </p>
                </div>
                <WaReminderButton
                  invoiceId={row.invoiceId}
                  waLink={row.waLink}
                  remindedLabel={row.remindedLabel}
                  align="end"
                />
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
