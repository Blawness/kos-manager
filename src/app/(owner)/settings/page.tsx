import type { Metadata } from "next";
import { getOrganizationById } from "@/lib/db/queries";
import { requireOwnerContext } from "@/lib/owner-context";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = {
  title: "Pengaturan — Kos Manager",
};

export default async function SettingsPage() {
  const { organizationId } = await requireOwnerContext();
  const org = await getOrganizationById(organizationId);

  return (
    <div className="mx-auto max-w-2xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Pengaturan</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Atur template pesan penagihan WhatsApp dan instruksi transfer. Pesan
          tidak dikirim otomatis — Anda membuka draf lalu menekan kirim sendiri.
        </p>
      </div>

      <div className="mt-6">
        <SettingsForm
          waTemplate={org?.waTemplate ?? null}
          paymentInstructions={org?.paymentInstructions ?? null}
        />
      </div>
    </div>
  );
}
