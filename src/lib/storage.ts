import path from "path";
import fs from "fs/promises";
import { createReadStream, existsSync } from "fs";
import crypto from "crypto";
import { getEnv } from "./env";

export type StorageBucketCategory =
  | "public/property-images"
  | "public/unit-images"
  | "public/profile-photos"
  | "private/tenant-documents"
  | "private/citizenship-documents"
  | "private/rental-agreements"
  | "private/payment-proofs"
  | "private/maintenance-attachments"
  | "private/invoices"
  | "private/receipts"
  | "private/reports"
  | "private/temp";

export const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

export interface StoredFileResult {
  relativeKey: string;
  filename: string;
  sizeBytes: number;
  mimeType: string;
  checksumSha256: string;
}

export interface StorageProvider {
  put(category: StorageBucketCategory, organizationId: string, originalName: string, buffer: Buffer, mimeType: string): Promise<StoredFileResult>;
  getStream(relativeKey: string): ReturnType<typeof createReadStream>;
  getBuffer(relativeKey: string): Promise<Buffer>;
  delete(relativeKey: string): Promise<void>;
  exists(relativeKey: string): Promise<boolean>;
}

function getStorageRoot(): string {
  return path.resolve(getEnv().STORAGE_PATH);
}

export function resolveSafePath(relativeKey: string): string {
  const root = getStorageRoot();
  const normalized = path.normalize(relativeKey).replace(/^(\.\.(\/|\\|$))+/, "");
  const fullPath = path.resolve(root, normalized);
  if (!fullPath.startsWith(root + path.sep) && fullPath !== root) {
    throw new Error("Path traversal detected");
  }
  return fullPath;
}

export class LocalStorageProvider implements StorageProvider {
  async put(
    category: StorageBucketCategory,
    organizationId: string,
    originalName: string,
    buffer: Buffer,
    mimeType: string
  ): Promise<StoredFileResult> {
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      throw new Error(`Unsupported MIME type: ${mimeType}`);
    }
    const maxBytes = getEnv().MAX_UPLOAD_SIZE_MB * 1024 * 1024;
    if (buffer.length > maxBytes) {
      throw new Error(`File exceeds maximum upload size of ${getEnv().MAX_UPLOAD_SIZE_MB}MB`);
    }

    const safeOrg = organizationId.replace(/[^a-zA-Z0-9_-]/g, "");
    const ext = path.extname(originalName).toLowerCase().replace(/[^a-z0-9.]/g, "") || ".bin";
    const uniqueName = `${crypto.randomUUID()}${ext}`;
    const relativeKey = path.posix.join(category, safeOrg, uniqueName);
    const fullPath = resolveSafePath(relativeKey);

    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, buffer, { mode: 0o640 });

    const checksumSha256 = crypto.createHash("sha256").update(buffer).digest("hex");

    return {
      relativeKey,
      filename: uniqueName,
      sizeBytes: buffer.length,
      mimeType,
      checksumSha256,
    };
  }

  getStream(relativeKey: string) {
    const fullPath = resolveSafePath(relativeKey);
    return createReadStream(fullPath);
  }

  async getBuffer(relativeKey: string): Promise<Buffer> {
    const fullPath = resolveSafePath(relativeKey);
    return fs.readFile(fullPath);
  }

  async delete(relativeKey: string): Promise<void> {
    const fullPath = resolveSafePath(relativeKey);
    if (existsSync(fullPath)) {
      await fs.unlink(fullPath);
    }
  }

  async exists(relativeKey: string): Promise<boolean> {
    try {
      const fullPath = resolveSafePath(relativeKey);
      await fs.access(fullPath);
      return true;
    } catch {
      return false;
    }
  }
}

export function getStorageProvider(): StorageProvider {
  // Future S3-compatible provider can be switched here using STORAGE_DRIVER=s3
  // without modifying any business logic or API handlers.
  return new LocalStorageProvider();
}

export async function ensureStorageDirectories(): Promise<void> {
  const categories: StorageBucketCategory[] = [
    "public/property-images",
    "public/unit-images",
    "public/profile-photos",
    "private/tenant-documents",
    "private/citizenship-documents",
    "private/rental-agreements",
    "private/payment-proofs",
    "private/maintenance-attachments",
    "private/invoices",
    "private/receipts",
    "private/reports",
    "private/temp",
  ];
  const root = getStorageRoot();
  for (const cat of categories) {
    await fs.mkdir(path.join(root, cat), { recursive: true });
  }
}
