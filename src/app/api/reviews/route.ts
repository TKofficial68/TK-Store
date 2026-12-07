import { NextResponse } from "next/server";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { getItemBySlug } from "@/lib/data";
import { assertSameOrigin } from "@/lib/security";
import { consumeRateLimit, requestIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  if (Number(request.headers.get("content-length") || 0) > 8192) return NextResponse.json({ error: "Request too large" }, { status: 413 });
  try {
    const limit = await consumeRateLimit("review", requestIp(request), 10, 60 * 60 * 1000);
    if (!limit.allowed) return NextResponse.json({ error: "Too many reviews. Please try again later." }, { status: 429 });
    const body = (await request.json()) as Record<string, unknown>;
    const item = await getItemBySlug(String(body.slug || ""));
    if (!item) return NextResponse.json({ error: "Item not found" }, { status: 404 });
    if (item.isDemo) return NextResponse.json({ error: "Demo previews do not accept ratings." }, { status: 400 });
    const rating = Number(body.rating);
    const comment = String(body.comment || "").trim().slice(0, 2000);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !comment) return NextResponse.json({ error: "Provide a rating from 1 to 5 and a comment." }, { status: 400 });
    await db.insert(reviews).values({ itemId: item.id, rating, comment, status: "pending" });
    return NextResponse.json({ ok: true, message: "Review submitted for owner approval." });
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    return NextResponse.json({ error: "Could not submit the review. Please retry." }, { status: 503 });
  }
}
