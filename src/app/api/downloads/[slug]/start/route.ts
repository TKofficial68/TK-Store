import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { downloadEvents, items, versions } from "@/db/schema";
import { getItemBySlug, getCurrentVersion } from "@/lib/data";
import { isInternalPath } from "@/lib/storage";
import { consumeRateLimit, requestIp } from "@/lib/rate-limit";
import { and, eq, gte, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const item = await getItemBySlug(slug);
  if (!item || item.deletionStatus !== "active") return NextResponse.json({ error: "Item unavailable" }, { status: 404 });
  if (item.isDemo) return NextResponse.json({ error: "This is a preview-only demo and has no download file." }, { status: 409 });
  const body = (await request.json().catch(() => ({}))) as { versionId?: number };
  let version = body.versionId ? null : await getCurrentVersion(item.id);
  if (body.versionId) {
    const [found] = await db.select().from(versions).where(and(eq(versions.id, Number(body.versionId)), eq(versions.itemId, item.id), eq(versions.isDeleted, false))).limit(1);
    version = found ?? null;
  }
  if (!version) return NextResponse.json({ error: "No downloadable version is available" }, { status: 404 });
  const deliveryUrl = isInternalPath(version.storagePath) ? `/api/downloads/stream/${version.id}` : version.externalUrl || "";
  if (!deliveryUrl) return NextResponse.json({ error: "Delivery source unavailable" }, { status: 404 });
  const agent = request.headers.get("user-agent")?.slice(0, 400) || "unknown";
  const fingerprint = createHash("sha256").update(`${requestIp(request)}|${agent}`).digest("hex");
  const eventToken = randomBytes(32).toString("base64url");
  const eventTokenHash = createHash("sha256").update(eventToken).digest("hex");
  let eventId: number;
  try {
    const limit = await consumeRateLimit("download-start", fingerprint, 30);
    if (!limit.allowed) return NextResponse.json({ error: "Too many download requests. Please wait." }, { status: 429, headers: { "Retry-After": String(limit.retryAfter) } });
    eventId = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`download:${fingerprint}:${item.id}:${version!.id}`}))`);
      const [recent] = await tx.select({ id: downloadEvents.id }).from(downloadEvents).where(and(
        eq(downloadEvents.itemId, item.id), eq(downloadEvents.versionId, version!.id),
        eq(downloadEvents.eventType, "initiated"), eq(downloadEvents.ip, fingerprint),
        gte(downloadEvents.createdAt, new Date(Date.now() - 60_000)),
      )).limit(1);
      const [initiated] = await tx.insert(downloadEvents).values({ itemId: item.id, versionId: version!.id, eventType: "initiated", eventTokenHash, ip: fingerprint, userAgent: agent }).returning({ id: downloadEvents.id });
      if (!recent) await tx.update(items).set({ downloadCount: sql`${items.downloadCount} + 1` }).where(eq(items.id, item.id));
      return initiated.id;
    });
  } catch {
    return NextResponse.json({ error: "Download tracking is temporarily unavailable. Please retry." }, { status: 503 });
  }
  return NextResponse.json({
    deliveryUrl, external: !isInternalPath(version.storagePath), versionId: version.id,
    version: version.version, fileSizeBytes: version.fileSizeBytes, sha256: version.sha256, eventId, eventToken,
    filename: `${item.slug}-${version.version}${["apk", "xapk", "apkm", "obb", "zip"].includes(version.kind) ? `.${version.kind}` : ".bin"}`,
  }, { headers: { "Cache-Control": "private, no-store" } });
}
