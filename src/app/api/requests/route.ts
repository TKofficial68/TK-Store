import { NextResponse } from "next/server";
import { db } from "@/db";
import { requests } from "@/db/schema";
import { assertSameOrigin } from "@/lib/security";
import { consumeRateLimit, requestIp } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  if (Number(request.headers.get("content-length") || 0) > 16384) return NextResponse.json({ error: "Request too large" }, { status: 413 });
  try {
    const limit = await consumeRateLimit("support", requestIp(request), 10, 60 * 60 * 1000);
    if (!limit.allowed) return NextResponse.json({ error: "Too many requests. Please try again later." }, { status: 429 });
    const body = (await request.json()) as Record<string, unknown>;
    const name = String(body.name || "").trim().slice(0, 120);
    const email = String(body.email || "").trim().slice(0, 180);
    const message = String(body.message || "").trim().slice(0, 5000);
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message) return NextResponse.json({ error: "Name, a valid email and message are required." }, { status: 400 });
    await db.insert(requests).values({ type: ["request", "support", "app-request"].includes(String(body.type)) ? String(body.type) : "request", name, email, message });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
    return NextResponse.json({ error: "Could not send the request. Please retry." }, { status: 503 });
  }
}
