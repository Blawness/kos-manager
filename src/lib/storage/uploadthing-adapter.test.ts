import { describe, expect, it } from "vitest";

import { UploadThingStorageAdapter } from "./uploadthing-adapter";

/**
 * Pure-logic tests for the URL re-construction. The upload call itself needs
 * a real UploadThing token so it's not exercised here — see the adapter
 * contract in `index.ts` for the full surface.
 *
 * We instantiate the adapter without a token to keep the test self-contained
 * (the constructor reads `env.UPLOADTHING_TOKEN` which is not set in CI).
 */
describe("UploadThingStorageAdapter.getProofRedirectUrl", () => {
  const adapter = new UploadThingStorageAdapter();

  it("returns a CDN URL for a valid namespaced key", () => {
    const url = adapter.getProofRedirectUrl("org_123/inv_456/utKey_abc");
    expect(url).toBe("https://ufs.sh/f/utKey_abc");
  });

  it("handles keys with extra slashes in the uploadthing portion", () => {
    const url = adapter.getProofRedirectUrl("org/inv/folder/file_key");
    expect(url).toBe("https://ufs.sh/f/folder/file_key");
  });

  it("returns null when there are too few segments", () => {
    expect(adapter.getProofRedirectUrl("org")).toBeNull();
    expect(adapter.getProofRedirectUrl("org/inv")).toBeNull();
  });

  it("returns null when the uploadthing portion is empty", () => {
    expect(adapter.getProofRedirectUrl("org/inv/")).toBeNull();
  });
});
