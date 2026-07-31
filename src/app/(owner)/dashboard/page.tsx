import type { Metadata } from "next";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Dashboard — Kos Manager",
};

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const name = session?.user.name ?? "Pemilik";

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">
        Dashboard pemilik
      </h1>
      <p className="mt-1 text-muted-foreground">Selamat datang, {name}.</p>
      <p className="mt-6 text-sm text-muted-foreground">
        Halaman ini masih placeholder dan akan diisi pada fase berikutnya.
      </p>
    </div>
  );
}
