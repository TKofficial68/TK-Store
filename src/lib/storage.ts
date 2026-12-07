import { mkdir, stat, unlink } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import path from "node:path";
import { randomUUID } from "node:crypto";

export const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
export const UPLOAD_PREFIX = "/api/files/";

const ALLOWED: Record<string, string[]> = {
  apk: ["application/vnd.android.package-archive", "application/octet-stream", "application/zip"],
  obb: ["application/octet-stream", "application/zip"],
  zip: ["application/zip", "application/x-zip-compressed", "application/octet-stream"],
  image: ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml"],
  other: [],
};

export function internalName(storagePath: string | null | undefined): string | null {
  if (!storagePath?.startsWith(UPLOAD_PREFIX)) return null;
  const name = storagePath.slice(UPLOAD_PREFIX.length);
  if (!/^[a-zA-Z0-9._-]+$/.test(name)) return null;
  return name;
}

export function isInternalPath(storagePath: string | null | undefined): boolean {
  return internalName(storagePath) !== null;
}

export function resolveUploadPath(storagePath: string): string | null {
  const name = internalName(storagePath);
  if (!name) return null;
  return path.join(UPLOAD_DIR, name);
}

export async function saveUpload(file: File, kind: keyof typeof ALLOWED, maxBytes: number) {
  if (file.size <= 0 || file.size > maxBytes) {
    throw new Error(`File must be between 1 byte and ${(maxBytes / 1024 / 1024).toFixed(1)} MB.`);
  }
  const allowed = ALLOWED[kind] ?? [];
  if (allowed.length && !allowed.includes(file.type)) {
    throw new Error(`Unsupported file type: ${file.type || "unknown"}.`);
  }
  const extension = path.extname(file.name).replace(/[^.a-zA-Z0-9]/g, "").toLowerCase() || ".bin";
  const name = `${randomUUID()}${extension}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  const destination = path.join(UPLOAD_DIR, name);
  try {
    await pipeline(Readable.fromWeb(file.stream() as NodeReadableStream), createWriteStream(destination, { flags: "wx" }));
  } catch (error) {
    await unlink(destination).catch(() => undefined);
    throw error;
  }
  return { storagePath: `${UPLOAD_PREFIX}${name}`, size: file.size, mimeType: file.type };
}

export async function getLocalFile(storagePath: string) {
  const filePath = resolveUploadPath(storagePath);
  if (!filePath) return null;
  try {
    const info = await stat(filePath);
    if (!info.isFile()) return null;
    return { filePath, size: info.size };
  } catch {
    return null;
  }
}

export async function deleteStorageObject(storagePath: string | null | undefined): Promise<void> {
  const filePath = resolveUploadPath(storagePath ?? "");
  if (!filePath) return; // external URLs have no local object to delete
  try {
    await unlink(filePath);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "ENOENT") throw error;
  }
}
