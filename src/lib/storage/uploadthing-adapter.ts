import { UTApi } from "uploadthing/server";

import { env } from "@/env";

import type {
  ProofFile,
  SaveProofArgs,
  SaveProofResult,
  StorageAdapter,
} from "./index";

/**
 * UploadThing-backed storage adapter. Uses UTApi (server SDK) to push the
 * proof file to UploadThing's CDN and returns the CDN URL as the file's
 * "serving URL". The key returned is a composite: a UUID we own (for path
 * safety in our DB) joined to the UploadThing file key.
 *
 * The authorized serving route at `/api/uploads/[...key]` is responsible for
 * calling {@link StorageAdapter.getProofRedirectUrl} when present and
 * 302-redirecting — that way the auth check on our side still runs, but the
 * bytes are served from UploadThing's edge cache.
 *
 * Selected by `./index` when `UPLOADTHING_TOKEN` is set.
 */

const EXTENSION_BY_CONTENT_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export class UploadThingStorageAdapter implements StorageAdapter {
  private client: UTApi | null = null;

  private getClient(): UTApi {
    if (!this.client) {
      if (!env.UPLOADTHING_TOKEN) {
        throw new Error(
          "UploadThing adapter instantiated without UPLOADTHING_TOKEN; this is a bug in the adapter selection logic.",
        );
      }
      this.client = new UTApi({ token: env.UPLOADTHING_TOKEN });
    }
    return this.client;
  }

  async saveProof({
    file,
    organizationId,
    invoiceId,
  }: SaveProofArgs): Promise<SaveProofResult> {
    const ext = EXTENSION_BY_CONTENT_TYPE[file.type];
    if (!ext) {
      throw new Error(`Unsupported proof content type: ${file.type}`);
    }

    const result = await this.getClient().uploadFiles(file);
    if (result.error) {
      throw new Error(
        `UploadThing gagal mengunggah bukti: ${result.error.message}`,
      );
    }

    // We namespace our DB key with org/invoice so the upload route can do
    // auth checks before redirecting. The UploadThing key is opaque to us,
    // we treat it as a CDN handle.
    const key = `${organizationId}/${invoiceId}/${result.data.key}`;
    return { key, url: `/api/uploads/${key}` };
  }

  /**
   * UploadThing hosts the bytes on its CDN — there's nothing to read into
   * memory. The serving route uses {@link getProofRedirectUrl} to redirect
   * after auth. We still implement `getProof` to satisfy the interface but
   * it always returns `null`.
   */
  async getProof(_key: string): Promise<ProofFile | null> {
    return null;
  }

  /**
   * Returns the UploadThing CDN URL for a key, or `null` if the key is not
   * an UploadThing key. The key format is `<orgId>/<invoiceId>/<utKey>`.
   */
  getProofRedirectUrl(key: string): string | null {
    const slashCount = key.split("/").length - 1;
    if (slashCount < 2) {
      return null;
    }
    const utKey = key.slice(key.indexOf("/", key.indexOf("/") + 1) + 1);
    if (!utKey) {
      return null;
    }
    return `https://ufs.sh/f/${utKey}`;
  }
}
