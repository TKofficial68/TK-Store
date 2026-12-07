import { NextResponse } from "next/server";
import { db } from "@/db";
import { banners } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { audit } from "@/lib/data";
import { eq } from "drizzle-orm";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const { id } = await context.params;
  const body = (await request.json()) as Record<string, unknown>;
  const updates: Record<string, unknown> = {};
  for (const field of ["title", "subtitle", "imagePath"]) {
    if (field in body) updates[field] = String(body[field] || "") || null;
  }
  if ("itemId" in body) updates.itemId = Number(body.itemId) || null;
  if ("priority" in body) updates.priority = Number(body.priority) || 0;
  if ("isActive" in body) updates.isActive = Boolean(body.isActive);
  if ("isPinned" in body) updates.isPinned = Boolean(body.isPinned);
  await db.update(banners).set(updates).where(eq(banners.id, Number(id)));
  await audit("banner_update", { id: Number(id), fields: Object.keys(updates) });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const { id } = await context.params;
  await db.delete(banners).where(eq(banners.id, Number(id)));
  await audit("banner_delete", { id: Number(id) });
  return NextResponse.json({ ok: true });
}
