import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InvoiceStatusBadge } from "@/components/invoice-status-badge";
import { PaymentStatusBadge } from "@/components/payment-status-badge";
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
  getInvoiceDetailForOrg,
  getOrganizationById,
  listInvoiceItemsForOrg,
  listPaymentsForInvoiceForOrg,
  sumConfirmedPaymentsForInvoice,
} from "@/lib/db/queries";
import { formatRupiah } from "@/lib/money";
import { requireOwnerContext } from "@/lib/owner-context";
import { paymentMethodLabel } from "@/lib/payments/labels";
import {
  formatDateId,
  formatMonthYearId,
  formatRemindedAgo,
  parseDateOnly,
  todayInJakarta,
} from "@/lib/time";
import { buildInvoiceWaLink } from "@/lib/wa/message";
import { AddItemButton } from "../invoice-dialogs";
import {
  ConfirmPaymentButton,
  RecordPaymentButton,
  RejectPaymentButton,
} from "./payment-dialogs";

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
  const [payments, confirmedPaidSum, org] = await Promise.all([
    listPaymentsForInvoiceForOrg(organizationId, invoiceId),
    sumConfirmedPaymentsForInvoice(invoiceId),
    getOrganizationById(organizationId),
  ]);
  const { invoice } = detail;
  const { year, month } = parseDateOnly(invoice.periodStart);
  const outstanding = Math.max(invoice.totalAmount - confirmedPaidSum, 0);
  const hasPending = payments.some((p) => p.payment.status === "pending");

  const waLink =
    invoice.status === "paid"
      ? null
      : buildInvoiceWaLink(
          {
            tenantFullName: detail.tenantFullName,
            tenantPhone: detail.tenantPhone,
            roomLabel: detail.roomLabel,
            periodStart: invoice.periodStart,
            dueDate: invoice.dueDate,
            totalAmount: invoice.totalAmount,
          },
          {
            waTemplate: org?.waTemplate ?? null,
            paymentInstructions: org?.paymentInstructions ?? null,
          },
        );
  const remindedLabel = invoice.lastRemindedAt
    ? formatRemindedAgo(invoice.lastRemindedAt, todayInJakarta())
    : null;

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
        <div className="flex flex-col items-end gap-1.5">
          <InvoiceStatusBadge status={invoice.status} />
          {hasPending ? (
            <span className="text-xs text-status-maintenance">
              Ada bukti menunggu konfirmasi
            </span>
          ) : null}
          {invoice.status === "paid" ? null : (
            <WaReminderButton
              invoiceId={invoice.id}
              waLink={waLink}
              remindedLabel={remindedLabel}
              align="end"
            />
          )}
        </div>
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

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg font-medium">Rincian item</h2>
        <AddItemButton invoiceId={invoice.id} />
      </div>

      <div className="mt-3 overflow-hidden rounded-xl border">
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

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-medium">Pembayaran</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Terkonfirmasi{" "}
            <span className="font-mono tabular-nums">
              {formatRupiah(confirmedPaidSum)}
            </span>{" "}
            dari {formatRupiah(invoice.totalAmount)}
            {outstanding > 0 ? (
              <>
                {" · sisa "}
                <span className="font-mono tabular-nums">
                  {formatRupiah(outstanding)}
                </span>
              </>
            ) : null}
          </p>
        </div>
        <RecordPaymentButton invoiceId={invoice.id} />
      </div>

      {payments.length === 0 ? (
        <div className="mt-3 rounded-xl border border-dashed p-10 text-center">
          <p className="text-sm font-medium">Belum ada pembayaran</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Catat pembayaran langsung, atau tunggu penyewa mengunggah bukti
            transfer.
          </p>
        </div>
      ) : (
        <div className="mt-3 overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-right">Jumlah</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Metode</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Bukti</TableHead>
                <TableHead>Dicatat / dikonfirmasi</TableHead>
                <TableHead className="w-0" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {payments.map(({ payment, recordedByName, confirmedByName }) => (
                <TableRow key={payment.id}>
                  <TableCell className="text-right font-mono tabular-nums">
                    {formatRupiah(payment.amount)}
                  </TableCell>
                  <TableCell>{formatDateId(payment.paidAt)}</TableCell>
                  <TableCell>{paymentMethodLabel(payment.method)}</TableCell>
                  <TableCell>
                    <PaymentStatusBadge status={payment.status} />
                    {payment.status === "rejected" &&
                    payment.rejectionReason ? (
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {payment.rejectionReason}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    {payment.proofFileUrl ? (
                      <a
                        href={payment.proofFileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm underline"
                      >
                        Lihat bukti
                      </a>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {recordedByName ?? "—"}
                    {confirmedByName ? ` · ${confirmedByName}` : ""}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {payment.status === "pending" ? (
                      <div className="flex justify-end gap-1">
                        <ConfirmPaymentButton paymentId={payment.id} />
                        <RejectPaymentButton paymentId={payment.id} />
                      </div>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
