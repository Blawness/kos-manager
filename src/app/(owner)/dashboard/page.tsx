import type { Metadata } from "next";
import { headers } from "next/headers";
import { SignOutButton } from "@/components/sign-out-button";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Dashboard — Kos Manager",
};

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const name = session?.user.name ?? "Pemilik";

  return (
    <main className="mx-auto max-w-3xl p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard pemilik</h1>
          <p className="text-muted-foreground">Selamat datang, {name}.</p>
        </div>
        <SignOutButton />
      </div>
      <p className="mt-6 text-sm text-muted-foreground">
        Halaman ini masih placeholder dan akan diisi pada fase berikutnya.
      </p>
    </main>
  );
}
