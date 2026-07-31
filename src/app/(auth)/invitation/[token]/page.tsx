import type { Metadata } from "next";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getInvitationForAcceptanceByTokenHash } from "@/lib/db/queries";
import { hashInvitationToken } from "@/lib/invitations/token";
import { AcceptInvitationForm } from "./accept-form";

export const metadata: Metadata = {
  title: "Terima undangan — Kos Manager",
};

function InvalidState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        <span>
          Sudah punya akun?{" "}
          <Link
            href="/sign-in"
            className="font-medium text-foreground underline"
          >
            Masuk
          </Link>
        </span>
      </CardFooter>
    </Card>
  );
}

export default async function InvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const tokenHash = hashInvitationToken(token);
  const details = await getInvitationForAcceptanceByTokenHash(tokenHash);

  if (!details) {
    return (
      <InvalidState
        title="Undangan tidak ditemukan"
        description="Tautan undangan tidak valid. Mintalah pemilik kos untuk mengirim ulang undangan."
      />
    );
  }

  if (details.invitation.acceptedAt) {
    return (
      <InvalidState
        title="Undangan sudah digunakan"
        description="Undangan ini sudah pernah diterima. Silakan masuk menggunakan akun Anda."
      />
    );
  }

  if (details.invitation.expiresAt.getTime() <= Date.now()) {
    return (
      <InvalidState
        title="Undangan kedaluwarsa"
        description="Masa berlaku undangan ini sudah habis. Mintalah pemilik kos untuk mengirim ulang undangan."
      />
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Terima undangan</CardTitle>
        <CardDescription>
          Anda diundang bergabung ke {details.organizationName}
          {details.roomLabel ? ` untuk kamar ${details.roomLabel}` : ""}. Buat
          kata sandi untuk mengaktifkan akun penyewa Anda.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="mb-4 grid gap-1.5 border-b pb-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Nama</dt>
            <dd className="font-medium">{details.tenantFullName}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Email</dt>
            <dd>{details.invitation.email}</dd>
          </div>
          {details.roomLabel ? (
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Kamar</dt>
              <dd className="text-right">
                {details.roomLabel}
                {details.propertyName ? (
                  <span className="text-muted-foreground">
                    {" "}
                    · {details.propertyName}
                  </span>
                ) : null}
              </dd>
            </div>
          ) : null}
        </dl>
        <AcceptInvitationForm token={token} />
      </CardContent>
    </Card>
  );
}
