import { NextResponse } from "next/server";
import { db } from "@/db";
import { categories, items } from "@/db/schema";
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
  for (const field of ["name", "nameBn", "slug", "description", "icon", "color", "kind"]) {
    if (field in body) updates[field] = String(body[field] || "");
  }
  if ("sortOrder" in body) updates.sortOrder = Number(body.sortOrder) || 0;
  await db.update(categories).set(updates).where(eq(categories.id, Number(id)));
  await audit("category_update", { id: Number(id), updates });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const { id } = await context.params;
  const categoryId = Number(id);
  const linked = await db.select({ id: items.id }).from(items).where(eq(items.categoryId, categoryId)).limit(1);
  if (linked.length) return NextResponse.json({ error: "Category is used by items. Reassign them first." }, { status: 409 });
  await db.delete(categories).where(eq(categories.id, categoryId));
  await audit("category_delete", { id: categoryId });
  return NextResponse.json({ ok: true });
}
