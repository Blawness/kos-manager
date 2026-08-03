import { applySetCookies, getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  type DevAutoLoginEnv,
  evaluateDevAutoLogin,
  hostnameFromHostHeader,
} from "@/lib/dev-auto-login";

/**
 * Dev auto-login proxy (Next.js 16 — formerly `middleware.ts`).
 *
 * Quality-of-life for local development: when running on localhost/loopback
 * in development mode, visitors to owner routes are silently signed in as
 * the configured dev owner. No clicks, no copy-paste of `password123`.
 *
 * Safety: this proxy is a no-op unless ALL of the following are true
 * (see `evaluateDevAutoLogin` in `@/lib/dev-auto-login` for the pure
 * predicate, which is unit-tested):
 *   1. `process.env.NODE_ENV === "development"` (skipped in `pnpm build` /
 *      `pnpm start`, and on Vercel production deploys).
 *   2. `VERCEL` is not set (Vercel never counts as local even in dev).
 *   3. `DEV_AUTO_LOGIN` is not set to `"false"` (explicit opt-out).
 *   4. `DEV_OWNER_EMAIL` AND `DEV_OWNER_PASSWORD` are set (no defaults —
 *      fails closed rather than silently using a hardcoded credential).
 *   5. The request's Host header points at a loopback address
 *      (`localhost`, `127.0.0.1`, or `::1`).
 *
 * If the seed owner doesn't exist (e.g. fresh DB without `pnpm db:seed`),
 * the sign-in call fails and the proxy falls through to the normal route
 * guard, which redirects to `/sign-in` — so this can never silently grant
 * access to the wrong user.
 *
 * Implementation notes:
 *  - We import `auth` directly and call `auth.handler(new Request(...))`
 *    rather than HTTP-fetching our own /api/auth/sign-in/email endpoint.
 *    This saves a round-trip through Next's request pipeline.
 *  - The resulting Set-Cookie is merged into the INCOMING request's Cookie
 *    header via `applySetCookies`, so the route handler (which is the same
 *    request, just with augmented headers) sees the session and the owner
 *    layout's `requireOwnerContext()` succeeds on the first try.
 *  - `getSessionCookie` from `better-auth/cookies` resolves the session
 *    cookie name dynamically — we never hardcode it.
 */

const ENV: DevAutoLoginEnv = {
  nodeEnv: process.env.NODE_ENV,
  vercel: process.env.VERCEL,
  devAutoLogin: process.env.DEV_AUTO_LOGIN,
  devOwnerEmail: process.env.DEV_OWNER_EMAIL,
  devOwnerPassword: process.env.DEV_OWNER_PASSWORD,
};

if (!ENV.devOwnerEmail || !ENV.devOwnerPassword) {
  console.warn(
    "[dev-auto-login] Disabled: set DEV_OWNER_EMAIL and DEV_OWNER_PASSWORD in .env to enable.",
  );
}

let didWarnActivation = false;

const OWNER_ROUTE_RE =
  /^\/(?:dashboard|invoices|tenants|properties|settings)(?:\/|$)/;

const SIGN_IN_TIMEOUT_MS = 5_000;

export const config = {
  // Run only on owner routes. Everything else (marketing, /sign-in,
  // /sign-up, /invitation, /portal, /api/*, /_next/*, assets) is left alone.
  matcher: [
    "/dashboard/:path*",
    "/invoices/:path*",
    "/tenants/:path*",
    "/properties/:path*",
    "/settings/:path*",
  ],
};

function hasAuthSession(request: NextRequest): boolean {
  // getSessionCookie is Better Auth's official helper — handles the
  // `__Secure-` prefix and configured cookie name automatically.
  return getSessionCookie(request) !== null;
}

async function signInAsDevOwner(
  request: NextRequest,
): Promise<NextResponse | null> {
  if (!ENV.devOwnerEmail || !ENV.devOwnerPassword) return null;

  // Log once on first activation so the dev sees the feature is live.
  if (!didWarnActivation) {
    didWarnActivation = true;
    console.warn(
      `[dev-auto-login] Active for ${ENV.devOwnerEmail} on ${request.headers.get("host")}. ` +
        `Set DEV_AUTO_LOGIN=false to disable.`,
    );
  }

  const signInUrl = new URL("/api/auth/sign-in/email", request.nextUrl.origin);
  const internalRequest = new Request(signInUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      host: request.headers.get("host") ?? "",
      origin: request.nextUrl.origin,
      // Forward any session cookie the request might have so we don't
      // clobber an existing unrelated session (rare in dev).
      cookie: request.headers.get("cookie") ?? "",
    },
    body: JSON.stringify({
      email: ENV.devOwnerEmail,
      password: ENV.devOwnerPassword,
    }),
    signal: AbortSignal.timeout(SIGN_IN_TIMEOUT_MS),
  });

  let response: Response;
  try {
    response = await auth.handler(internalRequest);
  } catch (err) {
    console.warn(
      `[dev-auto-login] Sign-in failed (${(err as Error).message ?? "unknown"}). Falling through to /sign-in.`,
    );
    return null;
  }

  if (!response.ok) {
    console.warn(
      `[dev-auto-login] Sign-in returned ${response.status}. Falling through to /sign-in.`,
    );
    return null;
  }

  // Merge the new Set-Cookie headers into the INCOMING request so the
  // very next handler (the owner layout's `requireOwnerContext`) sees
  // the session without an extra redirect.
  const requestHeaders = new Headers(request.headers);
  applySetCookies(requestHeaders, response.headers.getSetCookie());

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export async function proxy(request: NextRequest) {
  if (
    !evaluateDevAutoLogin(
      ENV,
      hostnameFromHostHeader(request.headers.get("host")),
    )
  ) {
    return NextResponse.next();
  }
  if (!OWNER_ROUTE_RE.test(request.nextUrl.pathname))
    return NextResponse.next();
  if (hasAuthSession(request)) return NextResponse.next();

  return (await signInAsDevOwner(request)) ?? NextResponse.next();
}
