import type { Metadata } from "next";
import { InvoiceStatusBadge } from "@/components/invoice-status-badge";
import { SignOutButton } from "@/components/sign-out-button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  getActivePlacementForTenant,
  getOrganizationById,
  listInvoicesForTenant,
} from "@/lib/db/queries";
import type { InvoiceStatus } from "@/lib/invoices/status";
import { formatRupiah } from "@/lib/money";
import { requireTenantContext } from "@/lib/tenant-context";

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
          <div className="mt-3 border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Periode</TableHead>
                  <TableHead>Jatuh tempo</TableHead>
                  <TableHead className="text-right">Jumlah</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-0" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell>
                      {formatDateId(inv.periodStart)} –{" "}
                      {formatDateId(inv.periodEnd)}
                    </TableCell>
                    <TableCell>{formatDateId(inv.dueDate)}</TableCell>
                    <TableCell className="text-right font-mono tabular-nums">
                      {formatRupiah(inv.totalAmount)}
                    </TableCell>
                    <TableCell>
                      <InvoiceStatusBadge
                        status={inv.status as InvoiceStatus}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      {/* Upload bukti transfer = Phase 3.5. */}
                      <span
                        className="text-xs text-muted-foreground"
                        title="Tersedia pada pembaruan berikutnya"
                      >
                        Unggah bukti (segera)
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>
    </main>
  );
}
