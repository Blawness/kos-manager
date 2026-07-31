import type { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { env } from "@/env";
import { GET, POST } from "./route";

/**
 * Cron handler auth tests. The endpoint is system-level (no session) and is
 * authorized solely by CRON_SECRET, so these pin the 401 boundary and confirm
 * a correct secret returns a 200 summary. The 200 path runs the (idempotent)
 * generation against the dev DB.
 */

function request(headers: Record<string, string>): NextRequest {
  return new Request("http://localhost/api/cron/generate-invoices", {
    method: "POST",
    headers,
  }) as unknown as NextRequest;
}

describe("POST /api/cron/generate-invoices — auth", () => {
  it("returns 401 when the secret header is missing", async () => {
    const res = await POST(request({}));
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.ok).toBe(false);
  });

  it("returns 401 when the secret is wrong", async () => {
    const res = await POST(request({ "x-cron-secret": "definitely-wrong" }));
    expect(res.status).toBe(401);
  });

  it("returns 401 for a wrong Bearer token", async () => {
    const res = await POST(request({ authorization: "Bearer nope" }));
    expect(res.status).toBe(401);
  });

  it("returns 200 + summary for the correct x-cron-secret", async () => {
    const res = await POST(request({ "x-cron-secret": env.CRON_SECRET }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body).toHaveProperty("asOf");
    expect(body.generated).toHaveProperty("created");
    expect(body.generated).toHaveProperty("skipped");
    expect(body.overdue).toHaveProperty("updated");
  });

  it("returns 200 for the correct Authorization: Bearer secret (GET)", async () => {
    const res = await GET(
      request({ authorization: `Bearer ${env.CRON_SECRET}` }),
    );
    expect(res.status).toBe(200);
  });
});
