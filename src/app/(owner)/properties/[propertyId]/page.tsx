import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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
  getActiveTenanciesForProperty,
  getPropertyByIdForOrg,
  getRoomsForProperty,
} from "@/lib/db/queries";
import { formatRupiah } from "@/lib/money";
import { requireOwnerContext } from "@/lib/owner-context";
import {
  AddRoomButton,
  BulkCreateRoomsButton,
  RoomRowActions,
} from "./room-dialogs";

export const metadata: Metadata = {
  title: "Detail properti — Kos Manager",
};

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ propertyId: string }>;
}) {
  const { propertyId } = await params;
  const { organizationId } = await requireOwnerContext();

  const property = await getPropertyByIdForOrg(organizationId, propertyId);
  if (!property) {
    notFound();
  }

  const rooms = await getRoomsForProperty(organizationId, property.id);
  const activeTenancies = await getActiveTenanciesForProperty(
    organizationId,
    property.id,
  );
  const tenantByRoom = new Map(
    activeTenancies.map((a) => [a.roomId, a.tenantFullName]),
  );

  return (
    <div className="mx-auto max-w-4xl">
      <Link
        href="/properties"
        className="text-sm text-muted-foreground hover:underline"
      >
        ← Kembali ke properti
      </Link>

      <div className="mt-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          {property.name}
        </h1>
        {property.address ? (
          <p className="mt-1 text-sm text-muted-foreground">
            {property.address}
          </p>
        ) : null}
        {property.notes ? (
          <p className="mt-2 text-sm text-muted-foreground">{property.notes}</p>
        ) : null}
      </div>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <h2 className="text-lg font-semibold tracking-tight">Kamar</h2>
        <div className="flex items-center gap-2">
          <BulkCreateRoomsButton propertyId={property.id} />
          <AddRoomButton propertyId={property.id} />
        </div>
      </div>

      {rooms.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed p-10 text-center">
          <p className="text-sm font-medium">Belum ada kamar</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Tambahkan kamar satu per satu, atau buat sekaligus dengan penomoran
            otomatis.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <BulkCreateRoomsButton propertyId={property.id} />
            <AddRoomButton propertyId={property.id} />
          </div>
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Label</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Penyewa</TableHead>
                <TableHead className="text-right">Sewa / bulan</TableHead>
                <TableHead className="w-0" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rooms.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.label}</TableCell>
                  <TableCell>
                    <RoomStatusBadge status={r.status} />
                  </TableCell>
                  <TableCell className="text-sm">
                    {tenantByRoom.get(r.id) ?? (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {formatRupiah(r.monthlyRent)}
                  </TableCell>
                  <TableCell className="text-right">
                    <RoomRowActions
                      room={{
                        id: r.id,
                        label: r.label,
                        monthlyRent: r.monthlyRent,
                        status: r.status,
                        notes: r.notes,
                      }}
                    />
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
