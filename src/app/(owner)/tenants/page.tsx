import type { Metadata } from "next";
import { RoomStatusBadge } from "@/components/room-status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  listInvitationsForOrg,
  listTenanciesForOrg,
  listTenantsForOrg,
  listVacantRoomsForOrg,
} from "@/lib/db/queries";
import { requireOwnerContext } from "@/lib/owner-context";
import { waMeLink } from "@/lib/phone";
import { InvitationControl, type InvitationStatus } from "./invitation-dialogs";
import { CreateTenantButton, TenantRowActions } from "./tenant-dialogs";

export const metadata: Metadata = {
  title: "Penyewa — Kos Manager",
};

export default async function TenantsPage() {
  const { organizationId } = await requireOwnerContext();
  const [tenants, tenancies, vacantRooms, invitations] = await Promise.all([
    listTenantsForOrg(organizationId),
    listTenanciesForOrg(organizationId),
    listVacantRoomsForOrg(organizationId),
    listInvitationsForOrg(organizationId),
  ]);

  // Map each tenant → their active tenancy (if any) for placement display.
  const activeByTenant = new Map<
    string,
    { tenancyId: string; roomLabel: string; propertyName: string }
  >();
  for (const row of tenancies) {
    if (row.tenancy.status === "active") {
      activeByTenant.set(row.tenant.id, {
        tenancyId: row.tenancy.id,
        roomLabel: row.room.label,
        propertyName: row.property.name,
      });
    }
  }

  // Map each tenant → their latest outstanding invitation (invitations are
  // ordered newest-first). Combined with tenant.userId this derives the badge.
  const latestInvitationByTenant = new Map<
    string,
    (typeof invitations)[number]
  >();
  for (const inv of invitations) {
    if (!latestInvitationByTenant.has(inv.tenantId)) {
      latestInvitationByTenant.set(inv.tenantId, inv);
    }
  }
  const now = Date.now();
  function invitationStatusFor(
    tenantId: string,
    userId: string | null,
  ): InvitationStatus {
    if (userId) return "accepted";
    const inv = latestInvitationByTenant.get(tenantId);
    if (!inv || inv.acceptedAt) return inv?.acceptedAt ? "accepted" : "none";
    return inv.expiresAt.getTime() <= now ? "expired" : "sent";
  }

  const vacantOptions = vacantRooms.map((r) => ({
    id: r.id,
    label: r.label,
    monthlyRent: r.monthlyRent,
    propertyName: r.propertyName,
  }));

  const sorted = [...tenants].sort((a, b) =>
    a.fullName.localeCompare(b.fullName),
  );

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Penyewa</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola data penyewa dan penempatannya ke kamar.
          </p>
        </div>
        <CreateTenantButton />
      </div>

      {sorted.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed p-10 text-center">
          <p className="text-sm font-medium">Belum ada penyewa</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Tambahkan penyewa terlebih dahulu, lalu tempatkan mereka ke kamar
            yang kosong.
          </p>
          <div className="mt-4 flex justify-center">
            <CreateTenantButton />
          </div>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Nomor HP</TableHead>
                <TableHead>Penempatan</TableHead>
                <TableHead>Akun penyewa</TableHead>
                <TableHead className="w-0" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((t) => {
                const active = activeByTenant.get(t.id);
                return (
                  <TableRow key={t.id}>
                    <TableCell className="font-medium">
                      {t.fullName}
                      {t.email ? (
                        <span className="block text-xs font-normal text-muted-foreground">
                          {t.email}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <a
                        href={waMeLink(t.phone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono tabular-nums hover:underline"
                      >
                        {t.phone}
                      </a>
                    </TableCell>
                    <TableCell>
                      {active ? (
                        <span className="inline-flex items-center gap-2">
                          <RoomStatusBadge status="occupied" />
                          <span className="text-sm">
                            {active.roomLabel}
                            <span className="text-muted-foreground">
                              {" "}
                              · {active.propertyName}
                            </span>
                          </span>
                        </span>
                      ) : (
                        <span className="text-sm text-muted-foreground">
                          Belum ditempatkan
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <InvitationControl
                        tenantId={t.id}
                        tenantName={t.fullName}
                        tenantEmail={t.email}
                        status={invitationStatusFor(t.id, t.userId)}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <TenantRowActions
                        tenant={{
                          id: t.id,
                          fullName: t.fullName,
                          phone: t.phone,
                          email: t.email,
                          emergencyContact: t.emergencyContact,
                        }}
                        activeTenancy={active ?? null}
                        vacantRooms={vacantOptions}
                      />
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
