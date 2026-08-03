/**
 * Pure predicates for the dev auto-login proxy. Extracted from `src/proxy.ts`
 * so they can be unit-tested without spinning up Next.js. The proxy just
 * reads `process.env` once and feeds it into `evaluateDevAutoLogin`.
 */

export type DevAutoLoginEnv = {
  nodeEnv: string | undefined;
  vercel: string | undefined;
  devAutoLogin: string | undefined;
  devOwnerEmail: string | undefined;
  devOwnerPassword: string | undefined;
};

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

/**
 * Returns true iff auto-login SHOULD fire for the given environment + host.
 * Every safety check must pass — this is "fail closed" by design.
 */
export function evaluateDevAutoLogin(
  env: DevAutoLoginEnv,
  hostname: string | null,
): boolean {
  if (env.nodeEnv !== "development") return false;
  if (env.vercel === "1") return false;
  if (env.devAutoLogin === "false") return false;
  if (!env.devOwnerEmail || !env.devOwnerPassword) return false;
  if (!hostname) return false;
  return LOOPBACK_HOSTS.has(hostname);
}

/**
 * Strips the port from a Host header value. Returns null when the header
 * is missing/empty. Comparison is case-insensitive and IPv6-safe (we
 * accept bracketed `[::1]` and bare `::1`).
 */
export function hostnameFromHostHeader(host: string | null): string | null {
  if (!host) return null;
  // IPv6: `[::1]` or `[::1]:3000` → strip brackets, then optional `:port`.
  const ipv6Match = host.match(/^\[([^\]]+)\](?::\d+)?$/);
  if (ipv6Match) return ipv6Match[1]?.toLowerCase() ?? null;
  // IPv4 / hostname: `localhost`, `localhost:3000`, `127.0.0.1:3000`.
  return host.split(":")[0]?.toLowerCase() ?? null;
}
