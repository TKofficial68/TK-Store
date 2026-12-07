import { NextResponse } from "next/server";
import { db } from "@/db";
import { items } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { audit, getItemById } from "@/lib/data";
import { parseItemInput } from "@/lib/item-input";
import { deleteItem } from "@/lib/delete-item";
import { eq, sql } from "drizzle-orm";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const { id } = await context.params;
  const itemId = Number(id);
  const existing = await getItemById(itemId);
  if (!existing) return NextResponse.json({ error: "Item not found" }, { status: 404 });
  let input;
  try { input = parseItemInput(await request.json(), true); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid input" }, { status: 400 }); }
  if (!existing.isPublished && input.isPublished === true) input.publishedAt = new Date();
  try {
    await db.update(items).set({ ...input, updatedAt: sql`now()` } as never).where(eq(items.id, itemId));
    await audit("item_update", { id: itemId, fields: Object.keys(input) });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const code = (error as { cause?: { code?: string }; code?: string }).cause?.code || (error as { code?: string }).code;
    if (code === "23505") return NextResponse.json({ error: "An item with this slug already exists." }, { status: 409 });
    if (code === "23503") return NextResponse.json({ error: "The selected category does not exist." }, { status: 400 });
    return NextResponse.json({ error: "Could not update the item." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const { id } = await context.params;
  const confirmation = (await request.json().catch(() => ({}))) as { confirm?: string };
  if (confirmation.confirm !== "DELETE") {
    return NextResponse.json({ error: "Type DELETE to confirm permanent removal" }, { status: 400 });
  }
  try {
    const result = await deleteItem(Number(id));
    return NextResponse.json(result, { status: result.ok ? 200 : 207 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Deletion failed" }, { status: 400 });
  }
}
