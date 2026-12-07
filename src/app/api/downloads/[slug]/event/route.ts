import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { downloadEvents, versions } from "@/db/schema";
import { getItemBySlug } from "@/lib/data";
import { isInternalPath } from "@/lib/storage";
import { consumeRateLimit, requestIp } from "@/lib/rate-limit";
import { and, eq, gte, sql } from "drizzle-orm";

const ALLOWED = new Set(["completed", "failed", "cancelled"]);

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const item = await getItemBySlug(slug);
  if (!item || item.isDemo) return NextResponse.json({ error: "Item unavailable" }, { status: 404 });
  const body = (await request.json().catch(() => ({}))) as { eventType?: string; versionId?: number; eventId?: number; eventToken?: string };
  const versionId = Number(body.versionId);
  const eventId = Number(body.eventId);
  if (!body.eventType || !ALLOWED.has(body.eventType) || !Number.isSafeInteger(versionId) || versionId < 1 || !Number.isSafeInteger(eventId) || eventId < 1 || typeof body.eventToken !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(body.eventToken)) {
    return NextResponse.json({ error: "A valid download initiation ticket is required." }, { status: 400 });
  }
  const agent = request.headers.get("user-agent")?.slice(0, 400) || "unknown";
  const fingerprint = createHash("sha256").update(`${requestIp(request)}|${agent}`).digest("hex");
  const tokenHash = createHash("sha256").update(body.eventToken).digest("hex");
  try {
    const limit = await consumeRateLimit("download-event", fingerprint, 60);
    if (!limit.allowed) return NextResponse.json({ error: "Too many event requests." }, { status: 429 });
    const result = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`download-event:${eventId}`}))`);
      const [start] = await tx.select({ id: downloadEvents.id, storagePath: versions.storagePath }).from(downloadEvents)
        .innerJoin(versions, eq(downloadEvents.versionId, versions.id))
        .where(and(
          eq(downloadEvents.id, eventId), eq(downloadEvents.itemId, item.id), eq(downloadEvents.versionId, versionId),
          eq(downloadEvents.eventType, "initiated"), eq(downloadEvents.eventTokenHash, tokenHash), eq(downloadEvents.ip, fingerprint),
          gte(downloadEvents.createdAt, new Date(Date.now() - 2 * 60 * 60 * 1000)),
        )).limit(1);
      if (!start) return "invalid" as const;
      if (body.eventType === "completed" && !isInternalPath(start.storagePath)) return "unobservable" as const;
      const [existing] = await tx.select({ eventType: downloadEvents.eventType }).from(downloadEvents).where(eq(downloadEvents.initiationId, eventId)).limit(1);
      if (existing) return existing.eventType === body.eventType ? "duplicate" as const : "conflict" as const;
      await tx.insert(downloadEvents).values({ itemId: item.id, versionId, eventType: body.eventType!, initiationId: eventId, ip: fingerprint, userAgent: agent });
      return "recorded" as const;
    });
    if (result === "invalid") return NextResponse.json({ error: "Download ticket is invalid or expired." }, { status: 403 });
    if (result === "unobservable") return NextResponse.json({ error: "External download completion cannot be verified." }, { status: 400 });
    if (result === "conflict") return NextResponse.json({ error: "An outcome was already recorded." }, { status: 409 });
    return NextResponse.json({ ok: true, duplicate: result === "duplicate", source: "browser-reported" }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return NextResponse.json({ error: "Download event tracking is unavailable." }, { status: 503 });
  }
}
