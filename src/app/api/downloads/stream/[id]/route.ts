import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { db } from "@/db";
import { items, versions } from "@/db/schema";
import { getLocalFile, resolveUploadPath } from "@/lib/storage";
import { and, eq } from "drizzle-orm";

export const runtime = "nodejs";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const versionId = Number(id);
  if (!Number.isSafeInteger(versionId) || versionId < 1) return new Response("Not found", { status: 404 });
  const [row] = await db
    .select({ version: versions, item: items })
    .from(versions)
    .innerJoin(items, eq(versions.itemId, items.id))
    .where(and(eq(versions.id, versionId), eq(versions.isDeleted, false)))
    .limit(1);
  if (!row || !row.item.isPublished || row.item.isDemo || row.item.deletionStatus !== "active") return new Response("Not found", { status: 404 });
  const file = await getLocalFile(row.version.storagePath || "");
  const filePath = resolveUploadPath(row.version.storagePath || "");
  if (!file || !filePath) return new Response("File missing", { status: 404 });
  const extension = filePath.slice(filePath.lastIndexOf(".")).toLowerCase();
  const type =
    extension === ".apk"
      ? "application/vnd.android.package-archive"
      : extension === ".zip"
        ? "application/zip"
        : "application/octet-stream";
  const filename = `${row.item.slug}-${row.version.version}${extension}`;
  const range = request.headers.get("range");
  let start = 0;
  let end = file.size - 1;
  let status = 200;
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match || (!match[1] && !match[2]) || file.size <= 0) return new Response("Invalid range", { status: 416, headers: { "Content-Range": `bytes */${file.size}` } });
    if (!match[1]) {
      const suffix = Number(match[2]);
      if (!Number.isSafeInteger(suffix) || suffix <= 0) return new Response("Invalid range", { status: 416, headers: { "Content-Range": `bytes */${file.size}` } });
      start = Math.max(file.size - suffix, 0);
    } else {
      start = Number(match[1]);
      end = match[2] ? Math.min(Number(match[2]), file.size - 1) : file.size - 1;
    }
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= file.size || end < start) return new Response("Invalid range", { status: 416, headers: { "Content-Range": `bytes */${file.size}` } });
    status = 206;
  }
  const length = end - start + 1;
  const stream = createReadStream(filePath, { start, end });
  return new Response(Readable.toWeb(stream) as unknown as ReadableStream, {
    status,
    headers: {
      "Content-Type": type,
      "Content-Length": String(length),
      "Content-Disposition": `attachment; filename="${filename.replace(/[^a-zA-Z0-9._-]/g, "_")}"`,
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      ...(status === 206 ? { "Content-Range": `bytes ${start}-${end}/${file.size}` } : {}),
    },
  });
}
