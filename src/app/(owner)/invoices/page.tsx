import type { Metadata } from "next";
import Link from "next/link";
import { InvoiceStatusBadge } from "@/components/invoice-status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { WaReminderButton } from "@/components/wa-reminder-button";
import {
  getOrganizationById,
  listInvoicesForOrg,
  listTenanciesForOrg,
} from "@/lib/db/queries";
import type { InvoiceStatus } from "@/lib/invoices/status";
import { formatRupiah } from "@/lib/money";
import { requireOwnerContext } from "@/lib/owner-context";
import {
  formatDateId,
  formatMonthYearId,
  formatRemindedAgo,
  parseDateOnly,
  todayInJakarta,
} from "@/lib/time";
import { cn } from "@/lib/utils";
import { buildInvoiceWaLink } from "@/lib/wa/message";
import {
  type ActiveTenancyOption,
  GenerateNowButton,
  ManualInvoiceButton,
} from "./invoice-dialogs";

export const metadata: Metadata = {
  title: "Tagihan — Kos Manager",
};

const STATUS_FILTERS: { value: InvoiceStatus | "all"; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "unpaid", label: "Belum dibayar" },
  { value: "overdue", label: "Terlambat" },
  { value: "partial", label: "Dibayar sebagian" },
  { value: "paid", label: "Lunas" },
];

function periodLabel(periodStart: string): string {
  const { year, month } = parseDateOnly(periodStart);
  return formatMonthYearId(year, month);
}

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { organizationId } = await requireOwnerContext();
  const { status } = await searchParams;
  const activeFilter = STATUS_FILTERS.some((f) => f.value === status)
    ? (status as InvoiceStatus | "all")
    : "all";

  const asOf = todayInJakarta();
  const [allInvoices, tenancies, org] = await Promise.all([
    listInvoicesForOrg(organizationId),
    listTenanciesForOrg(organizationId),
    getOrganizationById(organizationId),
  ]);

  const orgSettings = {
    waTemplate: org?.waTemplate ?? null,
    paymentInstructions: org?.paymentInstructions ?? null,
  };

  const invoices =
    activeFilter === "all"
      ? allInvoices
      : allInvoices.filter((row) => row.invoice.status === activeFilter);

  const activeTenancyOptions: ActiveTenancyOption[] = tenancies
    .filter((row) => row.tenancy.status === "active")
    .map((row) => ({
      tenancyId: row.tenancy.id,
      tenantFullName: row.tenant.fullName,
      roomLabel: row.room.label,
      propertyName: row.property.name,
    }));

  return (
    <div className="mx-auto max-w-5xl">
      {/* `flex-wrap` + `min-w-0`: dua tombol aksi ini bersama-sama lebih lebar
          dari layar ponsel, dan tanpa pembungkusan mereka mendorong seluruh
          halaman menggulir horizontal. */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">Tagihan</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola tagihan sewa bulanan dan biaya lainnya untuk penyewa Anda.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <GenerateNowButton />
          <ManualInvoiceButton tenancies={activeTenancyOptions} />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-1">
        {STATUS_FILTERS.map((filter) => {
          const href =
            filter.value === "all"
              ? "/invoices"
              : `/invoices?status=${filter.value}`;
          const isActive = activeFilter === filter.value;
          return (
            <Link
              key={filter.value}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "rounded-full border px-3 py-1 text-sm transition-colors",
                isActive
                  ? "border-primary/40 bg-accent font-medium text-accent-foreground"
                  : "border-transparent text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              )}
            >
              {filter.label}
            </Link>
          );
        })}
      </div>

      {invoices.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed p-10 text-center">
          <p className="text-sm font-medium">Belum ada tagihan</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Terbitkan tagihan sewa bulan ini untuk seluruh penyewa aktif, atau
            buat tagihan manual.
          </p>
          <div className="mt-4 flex justify-center">
            <GenerateNowButton />
          </div>
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Periode</TableHead>
                <TableHead>Penyewa &amp; kamar</TableHead>
                <TableHead>Jatuh tempo</TableHead>
                <TableHead className="text-right">Jumlah</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Tagih</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.map((row) => {
                const waLink =
                  row.invoice.status === "paid"
                    ? null
                    : buildInvoiceWaLink(
                        {
                          tenantFullName: row.tenantFullName,
                          tenantPhone: row.tenantPhone,
                          roomLabel: row.roomLabel,
                          periodStart: row.invoice.periodStart,
                          dueDate: row.invoice.dueDate,
                          totalAmount: row.invoice.totalAmount,
                        },
                        orgSettings,
                      );
                return (
                  <TableRow key={row.invoice.id}>
                    <TableCell>
                      <Link
                        href={`/invoices/${row.invoice.id}`}
                        className="font-medium hover:underline"
                      >
                        {periodLabel(row.invoice.periodStart)}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {row.tenantFullName}
                      <span className="block text-xs text-muted-foreground">
                        {row.roomLabel} · {row.propertyName}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm tabular-nums">
                      {formatDateId(row.invoice.dueDate)}
                    </TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {formatRupiah(row.invoice.totalAmount)}
                    </TableCell>
                    <TableCell>
                      <InvoiceStatusBadge status={row.invoice.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      {row.invoice.status === "paid" ? (
                        <span className="text-sm text-muted-foreground">—</span>
                      ) : (
                        <WaReminderButton
                          invoiceId={row.invoice.id}
                          waLink={waLink}
                          remindedLabel={
                            row.invoice.lastRemindedAt
                              ? formatRemindedAgo(
                                  row.invoice.lastRemindedAt,
                                  asOf,
                                )
                              : null
                          }
                          align="end"
                        />
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
