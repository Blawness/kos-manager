import type { Metadata } from "next";
import { InvoiceStatusBadge } from "@/components/invoice-status-badge";
import { PaymentStatusBadge } from "@/components/payment-status-badge";
import { SignOutButton } from "@/components/sign-out-button";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  getActivePlacementForTenant,
  getOrganizationById,
  listInvoicesForTenant,
  listPaymentsForInvoiceForTenant,
} from "@/lib/db/queries";
import type { Payment } from "@/lib/db/schema";
import {
  computeInvoiceOutstanding,
  dueTone,
  formatTenantDueLabel,
} from "@/lib/invoices/outstanding";
import type { InvoiceStatus } from "@/lib/invoices/status";
import { formatRupiah } from "@/lib/money";
import { paymentMethodLabel } from "@/lib/payments/labels";
import { requireTenantContext } from "@/lib/tenant-context";
import { formatDateIdShort, todayInJakarta } from "@/lib/time";
import { cn } from "@/lib/utils";
import { UploadProofButton } from "./payment-upload";

export const metadata: Metadata = {
  title: "Portal penyewa — Kos Manager",
};

/** Warna label jatuh tempo, memakai token status yang sama dengan dashboard. */
const DUE_TONE_CLASS = {
  late: "text-status-occupied-overdue",
  today: "text-status-maintenance",
  upcoming: "text-muted-foreground",
} as const;

export default async function PortalPage() {
  const { tenantId, organizationId, userName } = await requireTenantContext();
  const asOf = todayInJakarta();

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

  // Setiap tagihan dilengkapi sisa yang sebenarnya. `listInvoicesForTenant`
  // mengurutkan periode terbaru lebih dulu — itu urutan yang benar untuk
  // riwayat, tapi yang paling mendesak justru yang jatuh temponya paling tua.
  const rows = invoices.map((inv) => ({
    invoice: inv,
    payments: paymentsByInvoice.get(inv.id) ?? [],
    ...computeInvoiceOutstanding({
      totalAmount: inv.totalAmount,
      payments: paymentsByInvoice.get(inv.id) ?? [],
    }),
  }));

  const unsettled = rows.filter((row) => row.outstanding > 0);
  const featured = unsettled.reduce<(typeof unsettled)[number] | undefined>(
    (oldest, row) =>
      !oldest || row.invoice.dueDate < oldest.invoice.dueDate ? row : oldest,
    undefined,
  );
  const otherUnsettled = unsettled.filter((row) => row !== featured);
  const otherUnsettledTotal = otherUnsettled.reduce(
    (sum, row) => sum + row.outstanding,
    0,
  );

  const paymentInstructions = organization?.paymentInstructions ?? null;

  return (
    <main className="mx-auto max-w-3xl p-4 pb-16 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">
            {placement ? `Kamar ${placement.room.label}` : "Portal penyewa"}
          </h1>
          <p className="mt-1 truncate text-sm text-muted-foreground">
            {organization ? `${organization.name} · ` : ""}
            {userName}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <SignOutButton />
        </div>
      </div>

      {/*
        Blok penjawab. Penyewa membuka portal ini untuk satu pertanyaan —
        "berapa yang harus saya bayar dan kapan?" — jadi jawabannya berada di
        atas segalanya, lengkap dengan instruksi transfer dan tombol unggah
        bukti di tempat yang sama.
      */}
      <section className="mt-6 rounded-xl border">
        {featured ? (
          <>
            <div className="p-5 sm:p-6">
              <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Yang harus dibayar
              </h2>
              <p className="mt-2 font-mono text-3xl font-semibold tabular-nums sm:text-4xl">
                {formatRupiah(featured.outstanding)}
              </p>

              <p
                className={cn(
                  "mt-2 text-sm font-medium",
                  DUE_TONE_CLASS[dueTone(featured.invoice.dueDate, asOf)],
                )}
              >
                {formatTenantDueLabel(featured.invoice.dueDate, asOf)}
                <span className="font-normal text-muted-foreground">
                  {" · "}
                  {formatDateIdShort(featured.invoice.dueDate)}
                </span>
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                Periode {formatDateIdShort(featured.invoice.periodStart)} –{" "}
                {formatDateIdShort(featured.invoice.periodEnd)}
              </p>

              {/* Sudah bayar sebagian: tunjukkan angkanya, jangan biarkan
                  penyewa menghitung sendiri total dikurangi yang sudah masuk. */}
              {featured.confirmedSum > 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  Sudah dibayar{" "}
                  <span className="font-mono tabular-nums text-foreground">
                    {formatRupiah(featured.confirmedSum)}
                  </span>{" "}
                  dari{" "}
                  <span className="font-mono tabular-nums">
                    {formatRupiah(featured.invoice.totalAmount)}
                  </span>
                  .
                </p>
              ) : null}

              {/* Uang pending tidak pernah mengurangi sisa di atas — jelaskan
                  supaya penyewa tidak mengira buktinya diabaikan. */}
              {featured.hasPending ? (
                <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full bg-status-maintenance"
                  />
                  <span className="font-mono tabular-nums text-foreground">
                    {formatRupiah(featured.pendingSum)}
                  </span>
                  menunggu konfirmasi pemilik.
                </p>
              ) : null}

              <div className="mt-5">
                <UploadProofButton
                  invoiceId={featured.invoice.id}
                  paymentInstructions={paymentInstructions}
                  size="lg"
                />
              </div>

              {otherUnsettled.length > 0 ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  Ada {otherUnsettled.length} tagihan lain yang belum lunas,
                  total{" "}
                  <span className="font-mono tabular-nums">
                    {formatRupiah(otherUnsettledTotal)}
                  </span>
                  . Lihat daftar di bawah.
                </p>
              ) : null}
            </div>

            {/* Instruksi transfer menempel pada blok pembayaran: penyewa
                membacanya tepat saat berpindah ke aplikasi bank. */}
            {paymentInstructions ? (
              <div className="border-t bg-muted/30 p-5 sm:p-6">
                <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Cara membayar
                </h3>
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-line">
                  {paymentInstructions}
                </p>
              </div>
            ) : null}
          </>
        ) : (
          <div className="p-6 text-center sm:p-10">
            <span
              aria-hidden="true"
              className="inline-block size-2.5 rounded-full bg-status-occupied-paid"
            />
            <p className="mt-3 font-medium">
              {rows.length === 0 ? "Belum ada tagihan" : "Semua tagihan lunas"}
            </p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              {rows.length === 0
                ? "Tagihan akan muncul di sini begitu pemilik menerbitkannya."
                : "Tidak ada yang perlu dibayar sekarang. Tagihan berikutnya terbit awal bulan depan."}
            </p>
          </div>
        )}
      </section>

      {/* Riwayat: daftar, bukan tumpukan kartu. Yang lunas dikalemkan. */}
      {rows.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-sm font-medium">Riwayat tagihan</h2>
          <ul className="mt-3 divide-y rounded-xl border">
            {rows.map((row) => {
              const isSettled = row.outstanding === 0;
              return (
                <li key={row.invoice.id} className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "font-medium",
                          isSettled && "text-muted-foreground",
                        )}
                      >
                        {formatDateIdShort(row.invoice.periodStart)} –{" "}
                        {formatDateIdShort(row.invoice.periodEnd)}
                      </p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        Jatuh tempo {formatDateIdShort(row.invoice.dueDate)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <p
                        className={cn(
                          "font-mono tabular-nums",
                          isSettled && "text-muted-foreground",
                        )}
                      >
                        {formatRupiah(row.invoice.totalAmount)}
                      </p>
                      <InvoiceStatusBadge
                        status={row.invoice.status as InvoiceStatus}
                      />
                    </div>
                  </div>

                  {row.payments.length > 0 ? (
                    <ul className="mt-3 grid gap-2 border-t pt-3">
                      {row.payments.map((p) => (
                        <li
                          key={p.id}
                          className="flex flex-wrap items-center justify-between gap-2 text-sm"
                        >
                          <span className="flex items-center gap-2">
                            <span className="font-mono tabular-nums">
                              {formatRupiah(p.amount)}
                            </span>
                            <span className="text-muted-foreground">
                              {formatDateIdShort(p.paidAt)} ·{" "}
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

                  {/* Tagihan unggulan sudah punya tombolnya sendiri di atas. */}
                  {!isSettled && row !== featured ? (
                    <div className="mt-3 flex justify-end">
                      <UploadProofButton
                        invoiceId={row.invoice.id}
                        paymentInstructions={paymentInstructions}
                      />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {/* Data yang nyaris tidak pernah berubah — sengaja di paling bawah agar
          tidak memakan layar pertama di ponsel. */}
      <section className="mt-10">
        <h2 className="text-sm font-medium">Detail kamar</h2>
        <dl className="mt-3 grid gap-x-8 gap-y-3 rounded-xl border p-4 text-sm sm:grid-cols-2">
          {placement ? (
            <>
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
            </>
          ) : (
            <p className="text-muted-foreground sm:col-span-2">
              Anda belum ditempatkan ke kamar mana pun. Hubungi pemilik kos.
            </p>
          )}
          {organization ? (
            <div className="flex justify-between gap-4 sm:col-span-2">
              <dt className="text-muted-foreground">Pemilik kos</dt>
              <dd className="text-right font-medium">{organization.name}</dd>
            </div>
          ) : null}
        </dl>
      </section>
    </main>
  );
}
