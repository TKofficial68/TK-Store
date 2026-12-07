import { NextResponse } from "next/server";
import { db } from "@/db";
import { items } from "@/db/schema";
import { and, eq, inArray } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") || 0) > 16384) return NextResponse.json({ error: "Request too large" }, { status: 413 });
  try {
    const body = (await request.json()) as { slugs?: unknown };
    if (!Array.isArray(body.slugs) || body.slugs.length > 100 || body.slugs.some((slug) => typeof slug !== "string" || slug.length > 100 || !/^[\p{L}\p{N}-]+$/u.test(slug))) {
      return NextResponse.json({ error: "Invalid saved item list" }, { status: 400 });
    }
    const slugs = [...new Set(body.slugs as string[])];
    if (!slugs.length) return NextResponse.json([]);
    const rows = await db.select().from(items).where(and(eq(items.isPublished, true), eq(items.deletionStatus, "active"), inArray(items.slug, slugs)));
    return NextResponse.json(rows, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    return NextResponse.json({ error: "Could not load saved items" }, { status: 503 });
  }
}
