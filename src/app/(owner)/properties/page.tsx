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
import { getPropertiesForOrg, getRoomsForOrg } from "@/lib/db/queries";
import { requireOwnerContext } from "@/lib/owner-context";
import { CreatePropertyButton, PropertyRowActions } from "./property-dialogs";

export const metadata: Metadata = {
  title: "Properti — Kos Manager",
};

export default async function PropertiesPage() {
  const { organizationId } = await requireOwnerContext();
  const [properties, rooms] = await Promise.all([
    getPropertiesForOrg(organizationId),
    getRoomsForOrg(organizationId),
  ]);

  const roomCountByProperty = new Map<string, number>();
  for (const r of rooms) {
    roomCountByProperty.set(
      r.propertyId,
      (roomCountByProperty.get(r.propertyId) ?? 0) + 1,
    );
  }

  const sorted = [...properties].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Properti</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola properti kos Anda beserta kamar-kamarnya.
          </p>
        </div>
        <CreatePropertyButton />
      </div>

      {sorted.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed p-10 text-center">
          <p className="text-sm font-medium">Belum ada properti</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
            Mulai dengan menambahkan properti kos pertama Anda, lalu isi dengan
            kamar.
          </p>
          <div className="mt-4 flex justify-center">
            <CreatePropertyButton />
          </div>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama</TableHead>
                <TableHead>Alamat</TableHead>
                <TableHead className="text-right">Kamar</TableHead>
                <TableHead className="w-0" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">
                    <Link
                      href={`/properties/${p.id}`}
                      className="hover:underline"
                    >
                      {p.name}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {p.address ?? "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono tabular-nums">
                    {roomCountByProperty.get(p.id) ?? 0}
                  </TableCell>
                  <TableCell className="text-right">
                    <PropertyRowActions
                      property={{
                        id: p.id,
                        name: p.name,
                        address: p.address,
                        notes: p.notes,
                      }}
                      roomCount={roomCountByProperty.get(p.id) ?? 0}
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
