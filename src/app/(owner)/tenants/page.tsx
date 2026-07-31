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
  listTenanciesForOrg,
  listTenantsForOrg,
  listVacantRoomsForOrg,
} from "@/lib/db/queries";
import { requireOwnerContext } from "@/lib/owner-context";
import { waMeLink } from "@/lib/phone";
import { CreateTenantButton, TenantRowActions } from "./tenant-dialogs";

export const metadata: Metadata = {
  title: "Penyewa — Kos Manager",
};

export default async function TenantsPage() {
  const { organizationId } = await requireOwnerContext();
  const [tenants, tenancies, vacantRooms] = await Promise.all([
    listTenantsForOrg(organizationId),
    listTenanciesForOrg(organizationId),
    listVacantRoomsForOrg(organizationId),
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
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Penyewa</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola data penyewa dan penempatannya ke kamar.
          </p>
        </div>
        <CreateTenantButton />
      </div>

      {sorted.length === 0 ? (
        <div className="mt-8 border border-dashed p-10 text-center">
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
        <div className="mt-6 border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Nomor HP</TableHead>
                <TableHead>Penempatan</TableHead>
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
