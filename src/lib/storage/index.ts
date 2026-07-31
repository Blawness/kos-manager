/**
 * Storage abstraction for payment-proof files.
 *
 * The rest of the app depends only on this interface and the default
 * {@link storage} instance, so swapping the local-filesystem adapter for an
 * external provider (UploadThing / S3 / R2) is a one-line change here.
 *
 * Keys are opaque, forward-slash-separated relative paths. They are also the
 * `[...key]` segments served by the authorized route handler at
 * `/api/uploads/[...key]`; authorization is enforced THERE, never in the
 * adapter, so the adapter must never be reachable without going through that
 * route.
 */

import { env } from "@/env";

import { LocalStorageAdapter } from "./local-adapter";
import { UploadThingStorageAdapter } from "./uploadthing-adapter";

export type SaveProofArgs = {
  file: File;
  /** Owner org of the invoice — used to namespace the stored key. */
  organizationId: string;
  /** Invoice the proof belongs to — used to namespace the stored key. */
  invoiceId: string;
};

export type SaveProofResult = {
  /** Opaque storage key (relative path), e.g. `org/invoice/uuid.jpg`. */
  key: string;
  /** Public app URL that serves the file via the authorized route handler. */
  url: string;
};

export type ProofFile = {
  data: Buffer;
  contentType: string;
};

export interface StorageAdapter {
  /** Persists a proof file and returns its key + authorized serving URL. */
  saveProof(args: SaveProofArgs): Promise<SaveProofResult>;
  /** Reads a stored proof by key, or `null` when it does not exist. */
  getProof(key: string): Promise<ProofFile | null>;
  /**
   * If the adapter hosts bytes on an external CDN, returns a redirect URL the
   * serving route can 302 to after the auth check. Adapters that store bytes
   * locally return `null` and rely on `getProof` instead.
   */
  getProofRedirectUrl?(key: string): string | null;
}

/**
 * The active storage adapter. Picked once at module load: UploadThing when
 * `UPLOADTHING_TOKEN` is set, otherwise the local filesystem adapter (suitable
 * for self-hosted deployments and dev). Re-import this module after changing
 * the env to re-evaluate the selection.
 */
export const storage: StorageAdapter = env.UPLOADTHING_TOKEN
  ? new UploadThingStorageAdapter()
  : new LocalStorageAdapter();
