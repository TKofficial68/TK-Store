import { createHash } from "node:crypto";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";
import { lt, sql } from "drizzle-orm";

export function requestIp(request: Request) {
  return (request.headers.get("x-forwarded-for")?.split(",")[0] || request.headers.get("x-real-ip") || "unknown").trim().slice(0, 100);
}

/** Shared Postgres-backed fixed-window limiter. It does not store raw IP addresses. */
export async function consumeRateLimit(scope: string, identity: string, limit: number, windowMs = 60_000) {
  const now = Date.now();
  const start = Math.floor(now / windowMs) * windowMs;
  const key = createHash("sha256").update(`${scope}:${identity}:${start}`).digest("hex");
  const [row] = await db.insert(rateLimits).values({ key, count: 1, windowStart: new Date(start) }).onConflictDoUpdate({
    target: rateLimits.key,
    set: { count: sql`${rateLimits.count} + 1` },
  }).returning({ count: rateLimits.count });
  if (Math.random() < 0.01) {
    await db.delete(rateLimits).where(lt(rateLimits.windowStart, new Date(now - 24 * 60 * 60 * 1000))).catch(() => undefined);
  }
  return { allowed: row.count <= limit, retryAfter: Math.ceil((start + windowMs - now) / 1000) };
}
