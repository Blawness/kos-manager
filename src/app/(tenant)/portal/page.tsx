import type { Metadata } from "next";
import { InvoiceStatusBadge } from "@/components/invoice-status-badge";
import { PaymentStatusBadge } from "@/components/payment-status-badge";
import { SignOutButton } from "@/components/sign-out-button";
import {
  getActivePlacementForTenant,
  getOrganizationById,
  listInvoicesForTenant,
  listPaymentsForInvoiceForTenant,
} from "@/lib/db/queries";
import type { Payment } from "@/lib/db/schema";
import type { InvoiceStatus } from "@/lib/invoices/status";
import { formatRupiah } from "@/lib/money";
import { paymentMethodLabel } from "@/lib/payments/labels";
import { requireTenantContext } from "@/lib/tenant-context";
import { UploadProofButton } from "./payment-upload";

export const metadata: Metadata = {
  title: "Portal penyewa — Kos Manager",
};

const MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

/** Formats an ISO date string ("2025-01-05") as "5 Jan 2025". */
function formatDateId(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${MONTHS_ID[m - 1]} ${y}`;
}

export default async function PortalPage() {
  const { tenantId, organizationId, userName } = await requireTenantContext();

  const [placement, organization, invoices] = await Promise.all([
    getActivePlacementForTenant(organizationId, tenantId),
    getOrganizationById(organizationId),
    listInvoicesForTenant(organizationId, tenantId),
  ]);

  const paymentsByInvoice = new Map<string, Payment[]>(
    await Promise.all(
      invoices.map(
        async (inv) =>
          [
            inv.id,
            await listPaymentsForInvoiceForTenant(
              organizationId,
              tenantId,
              inv.id,
            ),
          ] as const,
      ),
    ),
  );

  return (
    <main className="mx-auto max-w-3xl p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Portal penyewa
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Selamat datang, {userName}.
          </p>
        </div>
        <SignOutButton />
      </div>

      {/* Room + owner contact */}
      <section className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="border p-4">
          <h2 className="text-sm font-medium">Kamar Anda</h2>
          {placement ? (
            <dl className="mt-3 grid gap-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Kamar</dt>
                <dd className="font-medium">{placement.room.label}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Properti</dt>
                <dd className="text-right">{placement.property.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Sewa bulanan</dt>
                <dd className="font-mono tabular-nums">
                  {formatRupiah(placement.tenancy.monthlyRent)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Jatuh tempo tiap</dt>
                <dd>Tanggal {placement.tenancy.dueDayOfMonth}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              Anda belum ditempatkan ke kamar mana pun. Hubungi pemilik kos.
            </p>
          )}
        </div>

        <div className="border p-4">
          <h2 className="text-sm font-medium">Kontak pemilik</h2>
          {organization ? (
            <dl className="mt-3 grid gap-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Kos</dt>
                <dd className="text-right font-medium">{organization.name}</dd>
              </div>
              {organization.paymentInstructions ? (
                <div className="mt-1">
                  <dt className="text-muted-foreground">
                    Instruksi pembayaran
                  </dt>
                  <dd className="mt-1 whitespace-pre-line">
                    {organization.paymentInstructions}
                  </dd>
                </div>
              ) : (
                <p className="text-muted-foreground">
                  Instruksi pembayaran belum tersedia.
                </p>
              )}
            </dl>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">
              Informasi pemilik tidak tersedia.
            </p>
          )}
        </div>
      </section>

      {/* Invoices */}
      <section className="mt-8">
        <h2 className="text-sm font-medium">Tagihan Anda</h2>
        {invoices.length === 0 ? (
          <div className="mt-3 border border-dashed p-10 text-center">
            <p className="text-sm font-medium">Belum ada tagihan</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Tagihan akan muncul di sini begitu pemilik menerbitkannya.
            </p>
          </div>
        ) : (
          <div className="mt-3 grid gap-4">
            {invoices.map((inv) => {
              const payments = paymentsByInvoice.get(inv.id) ?? [];
              return (
                <div key={inv.id} className="border p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-medium">
                        {formatDateId(inv.periodStart)} –{" "}
                        {formatDateId(inv.periodEnd)}
                      </p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        Jatuh tempo {formatDateId(inv.dueDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono tabular-nums">
                        {formatRupiah(inv.totalAmount)}
                      </p>
                      <InvoiceStatusBadge
                        status={inv.status as InvoiceStatus}
                        className="mt-1"
                      />
                    </div>
                  </div>

                  {payments.length > 0 ? (
                    <ul className="mt-3 grid gap-2 border-t pt-3">
                      {payments.map((p) => (
                        <li
                          key={p.id}
                          className="flex flex-wrap items-center justify-between gap-2 text-sm"
                        >
                          <span className="flex items-center gap-2">
                            <span className="font-mono tabular-nums">
                              {formatRupiah(p.amount)}
                            </span>
                            <span className="text-muted-foreground">
                              {formatDateId(p.paidAt)} ·{" "}
                              {paymentMethodLabel(p.method)}
                            </span>
                          </span>
                          <span className="flex flex-col items-end gap-0.5">
                            <PaymentStatusBadge status={p.status} />
                            {p.status === "rejected" && p.rejectionReason ? (
                              <span className="text-xs text-muted-foreground">
                                {p.rejectionReason}
                              </span>
                            ) : null}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  {inv.status !== "paid" ? (
                    <div className="mt-3 flex justify-end">
                      <UploadProofButton invoiceId={inv.id} />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
