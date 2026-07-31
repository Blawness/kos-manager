import { describe, expect, it } from "vitest";
import { GET } from "./route";

/**
 * Authorization tests for GET /api/uploads/[...key]. The route serves private
 * payment proofs, so any request without a valid, entitled session must get a
 * 404 (we never confirm a file's existence to an unauthorized caller).
 *
 * These cover the unauthenticated + malformed-key boundaries without a session
 * cookie; the owner/tenant entitlement paths are exercised by the tenant-
 * isolation query tests plus the service integration tests.
 */

function req(): Request {
  return new Request("http://localhost/api/uploads/org/invoice/file.jpg");
}

function ctx(segments: string[]) {
  return {
    params: Promise.resolve({ key: segments }),
  } as unknown as RouteContext<"/api/uploads/[...key]">;
}

describe("GET /api/uploads/[...key] — authorization", () => {
  it("returns 404 for an unauthenticated request", async () => {
    const res = await GET(req(), ctx(["org", "invoice", "file.jpg"]));
    expect(res.status).toBe(404);
  });

  it("returns 404 for a malformed key (too few segments)", async () => {
    const res = await GET(req(), ctx(["only-one"]));
    expect(res.status).toBe(404);
  });

  it("never leaks file bytes to an unauthorized caller", async () => {
    const res = await GET(req(), ctx(["org", "invoice", "file.jpg"]));
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body).toHaveProperty("error");
  });
});
