import Link from "next/link";

import { Button } from "@/components/ui/button";

/**
 * Global 404 page. Rendered when a route does not match, or when any Server
 * Component throws `notFound()`. The app has multiple root layouts (marketing,
 * owner, tenant, auth) so we keep this dependency-free — no `metadata` export
 * is needed because Next.js will set the status code automatically and each
 * group already has its own `<title>` template.
 */
export default function GlobalNotFound() {
  return (
    <div className="mx-auto flex min-h-svh w-full max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
        404
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        Tautan yang Anda buka mungkin sudah kedaluwarsa, salah ketik, atau
        memang belum ada.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button asChild>
          <Link href="/">Ke beranda</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/sign-in">Masuk</Link>
        </Button>
      </div>
    </div>
  );
}
