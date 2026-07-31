/**
 * Local-filesystem storage adapter. Writes proof files under `./uploads/`
 * (git-ignored), namespaced by `<organizationId>/<invoiceId>/<uuid>.<ext>`.
 *
 * This adapter is intentionally dumb about authorization — it only reads/writes
 * within its root and refuses path traversal. All access control lives in the
 * `/api/uploads/[...key]` route handler.
 */

import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type {
  ProofFile,
  SaveProofArgs,
  SaveProofResult,
  StorageAdapter,
} from "./index";

/** Absolute path to the uploads root, resolved once from the CWD. */
const UPLOADS_ROOT = path.resolve(process.cwd(), "uploads");

/** Allowed proof content types → canonical file extension. */
const EXTENSION_BY_CONTENT_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

/** Reverse lookup: extension → content type, for serving. */
const CONTENT_TYPE_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

/**
 * Resolves a storage key to an absolute path inside {@link UPLOADS_ROOT},
 * throwing on any attempt to escape the root (path traversal). Returns `null`
 * for keys that resolve outside the root.
 */
function resolveKey(key: string): string | null {
  const resolved = path.resolve(UPLOADS_ROOT, key);
  const rootWithSep = UPLOADS_ROOT + path.sep;
  if (resolved !== UPLOADS_ROOT && !resolved.startsWith(rootWithSep)) {
    return null;
  }
  return resolved;
}

export class LocalStorageAdapter implements StorageAdapter {
  async saveProof({
    file,
    organizationId,
    invoiceId,
  }: SaveProofArgs): Promise<SaveProofResult> {
    const ext = EXTENSION_BY_CONTENT_TYPE[file.type];
    if (!ext) {
      throw new Error(`Unsupported proof content type: ${file.type}`);
    }

    const key = `${organizationId}/${invoiceId}/${randomUUID()}.${ext}`;
    const absolute = resolveKey(key);
    if (!absolute) {
      throw new Error("Invalid storage key.");
    }

    await mkdir(path.dirname(absolute), { recursive: true });
    const bytes = Buffer.from(await file.arrayBuffer());
    await writeFile(absolute, bytes);

    return { key, url: `/api/uploads/${key}` };
  }

  async getProof(key: string): Promise<ProofFile | null> {
    const absolute = resolveKey(key);
    if (!absolute) {
      return null;
    }

    const ext = path.extname(absolute).slice(1).toLowerCase();
    const contentType =
      CONTENT_TYPE_BY_EXTENSION[ext] ?? "application/octet-stream";

    try {
      const data = await readFile(absolute);
      return { data, contentType };
    } catch {
      return null;
    }
  }
}
