import type { Metadata } from "next";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getDashboardSummaryForOrg,
  getPropertiesForOrg,
  getRoomGridForOrg,
  listArrearsForOrg,
} from "@/lib/db/queries";
import { formatRupiah } from "@/lib/money";
import { requireOwnerContext } from "@/lib/owner-context";
import {
  ROOM_STATUS_TOKENS,
  type RoomStatusToken,
} from "@/lib/rooms/status-tokens";
import { formatDateId, todayInJakarta } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dashboard — Kos Manager",
};

/** Order legend/token entries display consistently. */
const LEGEND_TOKENS: RoomStatusToken[] = [
  "occupied-paid",
  "occupied-overdue",
  "vacant",
  "maintenance",
];

function lateLabel(daysLate: number): string {
  if (daysLate > 0) {
    return `Telat ${daysLate} hari`;
  }
  if (daysLate === 0) {
    return "Jatuh tempo hari ini";
  }
  return "Belum jatuh tempo";
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ propertyId?: string }>;
}) {
  const { organizationId, userName } = await requireOwnerContext();
  const { propertyId } = await searchParams;
  const asOf = todayInJakarta();

  const properties = await getPropertiesForOrg(organizationId);
  const activePropertyId =
    propertyId && properties.some((p) => p.id === propertyId)
      ? propertyId
      : undefined;

  // Summary + arrears stay org-wide (global); only the room grid follows the
  // per-property filter — see task report for the rationale.
  const [summary, arrears, roomGrid] = await Promise.all([
    getDashboardSummaryForOrg(organizationId, asOf),
    listArrearsForOrg(organizationId, asOf),
    getRoomGridForOrg(organizationId, activePropertyId),
  ]);

  // Empty state: a brand-new owner without any rooms yet.
  if (summary.rooms.total === 0) {
    return (
      <div className="mx-auto max-w-5xl">
        <h1 className="text-2xl font-semibold tracking-tight">
          Dashboard pemilik
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Selamat datang, {userName}.
        </p>
        <div className="mt-6 border border-dashed p-10 text-center">
          <p className="text-sm font-medium">Belum ada kamar</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Mulai dengan membuat properti dan menambahkan kamar. Setelah itu
            ringkasan hunian, tagihan, dan tunggakan akan muncul di sini.
          </p>
          <div className="mt-4 flex justify-center">
            <Link
              href="/properties"
              className="border border-foreground px-3 py-1.5 text-sm font-medium hover:bg-muted"
            >
              Buat properti
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Dashboard pemilik
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Selamat datang, {userName}. Ringkasan per {formatDateId(asOf)}.
        </p>
      </div>

      {/* Summary cards */}
      <div className="mt-6 grid gap-px border bg-border sm:grid-cols-3">
        <section className="bg-background p-4">
          <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Hunian
          </h2>
          <p className="mt-2 font-mono text-2xl tabular-nums">
            {summary.rooms.occupied}
            <span className="text-muted-foreground">
              /{summary.rooms.total}
            </span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {summary.rooms.vacant} kosong
            {summary.rooms.maintenance > 0
              ? ` · ${summary.rooms.maintenance} perbaikan`
              : ""}
          </p>
        </section>

        <section className="bg-background p-4">
          <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Belum lunas bulan ini
          </h2>
          <p className="mt-2 font-mono text-2xl tabular-nums">
            {formatRupiah(summary.currentMonthUnpaidTotal)}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Total tagihan belum lunas periode bulan berjalan.
          </p>
        </section>

        <section className="bg-background p-4">
          <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Bukti menunggu konfirmasi
          </h2>
          <p className="mt-2 font-mono text-2xl tabular-nums">
            {summary.pendingProofCount}
          </p>
          <Link
            href="/invoices"
            className="mt-1 inline-block text-sm text-muted-foreground hover:text-foreground hover:underline"
          >
            Lihat daftar tagihan →
          </Link>
        </section>
      </div>

      {/* Arrears */}
      <section className="mt-10">
        <h2 className="text-lg font-semibold tracking-tight">Tunggakan</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Tagihan belum lunas, diurutkan dari yang paling lama telat.
        </p>

        {arrears.length === 0 ? (
          <div className="mt-4 border border-dashed p-10 text-center">
            <p className="text-sm font-medium">Tidak ada tunggakan</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Semua tagihan sudah lunas. Kerja bagus!
            </p>
          </div>
        ) : (
          <div className="mt-4 border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Penyewa &amp; kamar</TableHead>
                  <TableHead>Jatuh tempo</TableHead>
                  <TableHead>Keterlambatan</TableHead>
                  <TableHead className="text-right">Jumlah</TableHead>
                  {/* Kolom aksi "Tagih via WA" menyusul pada fase berikutnya. */}
                  <TableHead className="w-0" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {arrears.map((row) => (
                  <TableRow key={row.invoiceId}>
                    <TableCell>
                      <Link
                        href={`/invoices/${row.invoiceId}`}
                        className="font-medium hover:underline"
                      >
                        {row.tenantFullName}
                      </Link>
                      <span className="block text-xs text-muted-foreground">
                        {row.roomLabel} · {row.propertyName}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm tabular-nums">
                      {formatDateId(row.dueDate)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {row.daysLate > 0 ? (
                        <span className="text-status-occupied-overdue">
                          {lateLabel(row.daysLate)}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          {lateLabel(row.daysLate)}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {formatRupiah(row.totalAmount)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link
                        href={`/invoices/${row.invoiceId}`}
                        className="text-sm text-muted-foreground hover:text-foreground hover:underline"
                      >
                        Detail
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      {/* Room grid */}
      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Peta kamar</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Status setiap kamar berdasarkan hunian dan tagihan.
            </p>
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {LEGEND_TOKENS.map((token) => (
              <li
                key={token}
                className="flex items-center gap-1.5 text-xs text-muted-foreground"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-2 shrink-0",
                    ROOM_STATUS_TOKENS[token].dotClassName,
                  )}
                />
                {ROOM_STATUS_TOKENS[token].label}
              </li>
            ))}
          </ul>
        </div>

        {properties.length > 1 ? (
          <div className="mt-4 flex flex-wrap gap-1">
            <Link
              href="/dashboard"
              aria-current={activePropertyId ? undefined : "page"}
              className={cn(
                "border px-3 py-1 text-sm transition-colors",
                activePropertyId
                  ? "border-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                  : "border-foreground bg-muted font-medium",
              )}
            >
              Semua properti
            </Link>
            {properties.map((p) => {
              const isActive = activePropertyId === p.id;
              return (
                <Link
                  key={p.id}
                  href={`/dashboard?propertyId=${p.id}`}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "border px-3 py-1 text-sm transition-colors",
                    isActive
                      ? "border-foreground bg-muted font-medium"
                      : "border-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                  )}
                >
                  {p.name}
                </Link>
              );
            })}
          </div>
        ) : null}

        {roomGrid.length === 0 ? (
          <div className="mt-4 border border-dashed p-10 text-center">
            <p className="text-sm font-medium">Belum ada kamar</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Properti ini belum memiliki kamar.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            {roomGrid.map((cell) => {
              const meta = ROOM_STATUS_TOKENS[cell.token];
              return (
                <div
                  key={cell.id}
                  data-status={cell.token}
                  title={`${cell.label} · ${meta.label}`}
                  className={cn(
                    "flex items-center justify-between border-l-2 border-y border-r px-3 py-2",
                    meta.borderClassName,
                  )}
                >
                  <span className="truncate text-sm font-medium">
                    {cell.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn("size-2 shrink-0", meta.dotClassName)}
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
