import { NextResponse } from "next/server";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { audit } from "@/lib/data";

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const body = (await request.json()) as Record<string, unknown>;
  const title = String(body.title || "").trim();
  if (!title) return NextResponse.json({ error: "Title is required" }, { status: 400 });
  const [row] = await db
    .insert(notifications)
    .values({ title: title.slice(0, 200), body: String(body.body || "").slice(0, 2000), isActive: body.isActive !== false })
    .returning();
  await audit("notification_create", { id: row.id });
  return NextResponse.json(row, { status: 201 });
}
