import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InvoiceStatusBadge } from "@/components/invoice-status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getInvoiceDetailForOrg,
  listInvoiceItemsForOrg,
} from "@/lib/db/queries";
import { formatRupiah } from "@/lib/money";
import { requireOwnerContext } from "@/lib/owner-context";
import { formatDateId, formatMonthYearId, parseDateOnly } from "@/lib/time";
import { AddItemButton } from "../invoice-dialogs";

export const metadata: Metadata = {
  title: "Detail tagihan — Kos Manager",
};

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ invoiceId: string }>;
}) {
  const { invoiceId } = await params;
  const { organizationId } = await requireOwnerContext();

  const detail = await getInvoiceDetailForOrg(organizationId, invoiceId);
  if (!detail) {
    notFound();
  }

  const items = await listInvoiceItemsForOrg(organizationId, invoiceId);
  const { invoice } = detail;
  const { year, month } = parseDateOnly(invoice.periodStart);

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href="/invoices"
        className="text-sm text-muted-foreground hover:underline"
      >
        ← Kembali ke tagihan
      </Link>

      <div className="mt-3 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Tagihan {formatMonthYearId(year, month)}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {detail.tenantFullName} · {detail.roomLabel} ({detail.propertyName})
          </p>
        </div>
        <InvoiceStatusBadge status={invoice.status} />
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 border p-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">Periode</dt>
          <dd className="mt-0.5 tabular-nums">
            {formatDateId(invoice.periodStart)} –{" "}
            {formatDateId(invoice.periodEnd)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Jatuh tempo</dt>
          <dd className="mt-0.5 tabular-nums">
            {formatDateId(invoice.dueDate)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Total</dt>
          <dd className="mt-0.5 font-mono tabular-nums">
            {formatRupiah(invoice.totalAmount)}
          </dd>
        </div>
      </dl>

      <div className="mt-8 flex items-center justify-between gap-4">
        <h2 className="text-lg font-medium">Rincian item</h2>
        <AddItemButton invoiceId={invoice.id} />
      </div>

      <div className="mt-3 border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Deskripsi</TableHead>
              <TableHead className="text-right">Jumlah</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.description}</TableCell>
                <TableCell className="text-right font-mono tabular-nums">
                  {formatRupiah(item.amount)}
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell className="font-medium">Total</TableCell>
              <TableCell className="text-right font-mono font-medium tabular-nums">
                {formatRupiah(invoice.totalAmount)}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <p className="mt-6 border border-dashed p-4 text-sm text-muted-foreground">
        Pencatatan pembayaran dan konfirmasi bukti transfer akan tersedia pada
        tahap berikutnya.
      </p>
    </div>
  );
}
