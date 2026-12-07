import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { db } from "@/db";
import { banners, items } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { getLocalFile, resolveUploadPath } from "@/lib/storage";
import { and, eq, or, sql } from "drizzle-orm";

export const runtime = "nodejs";

const TYPES: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".svg": "image/svg+xml" };

export async function GET(_request: Request, context: { params: Promise<{ name: string }> }) {
  const { name } = await context.params;
  const storagePath = `/api/files/${name}`;
  const file = await getLocalFile(storagePath);
  const filePath = resolveUploadPath(storagePath);
  if (!file || !filePath) return new Response("Not found", { status: 404 });
  const extension = filePath.slice(filePath.lastIndexOf(".")).toLowerCase();
  const owner = await isAdmin();
  if (!owner) {
    if (!TYPES[extension]) return new Response("Not found", { status: 404 });
    const [publishedItem] = await db.select({ id: items.id }).from(items).where(and(
      eq(items.isPublished, true), eq(items.deletionStatus, "active"),
      or(eq(items.iconPath, storagePath), eq(items.bannerPath, storagePath), sql`${items.screenshotPaths} @> ${JSON.stringify([storagePath])}::jsonb`, sql`${items.galleryPaths} @> ${JSON.stringify([storagePath])}::jsonb`),
    )).limit(1);
    if (!publishedItem) {
      const [publishedBanner] = await db.select({ id: banners.id }).from(banners).innerJoin(items, eq(banners.itemId, items.id)).where(and(
        eq(banners.imagePath, storagePath), eq(banners.isActive, true), eq(items.isPublished, true), eq(items.deletionStatus, "active"),
      )).limit(1);
      if (!publishedBanner) return new Response("Not found", { status: 404 });
    }
  }
  return new Response(Readable.toWeb(createReadStream(filePath)) as unknown as ReadableStream, {
    headers: {
      "Content-Type": TYPES[extension] || "application/octet-stream",
      "Content-Length": String(file.size),
      "Cache-Control": owner ? "private, no-store" : "public, max-age=60, must-revalidate",
      "X-Content-Type-Options": "nosniff",
      ...(extension === ".svg" ? { "Content-Security-Policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'" } : {}),
    },
  });
}
