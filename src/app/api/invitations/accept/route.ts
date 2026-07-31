import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { acceptInvitation } from "@/lib/invitations/accept";
import { acceptInvitationSchema } from "@/lib/validators/invitation";

/**
 * POST /api/invitations/accept — public invitation acceptance.
 *
 * Parses { token, password }, runs the atomic acceptance flow (see
 * {@link acceptInvitation}: single-use + expiry guard, tenant-user creation via
 * the only "tenant" role path, tenant.userId link), then signs the new user in
 * and forwards the session cookie. Bad/expired/reused tokens → 400/410/409.
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Permintaan tidak valid." },
      { status: 400 },
    );
  }

  const parsed = acceptInvitationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Token atau kata sandi tidak valid." },
      { status: 400 },
    );
  }

  const result = await acceptInvitation({
    token: parsed.data.token,
    password: parsed.data.password,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status },
    );
  }

  // Sign in and forward the session cookie. If sign-in fails the account still
  // exists, so send the tenant to the sign-in page.
  try {
    const signInResponse = await auth.api.signInEmail({
      body: { email: result.email, password: parsed.data.password },
      asResponse: true,
    });

    const res = NextResponse.json({ ok: true, redirectTo: "/portal" });
    for (const cookie of signInResponse.headers.getSetCookie()) {
      res.headers.append("set-cookie", cookie);
    }
    return res;
  } catch (err) {
    console.error("Invitation accept: auto sign-in failed", err);
    return NextResponse.json({ ok: true, redirectTo: "/sign-in" });
  }
}
