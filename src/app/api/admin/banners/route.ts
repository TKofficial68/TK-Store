import { NextResponse } from "next/server";
import { db } from "@/db";
import { banners, items } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { audit } from "@/lib/data";
import { desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await db.select().from(banners).orderBy(desc(banners.priority)));
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const body = (await request.json()) as Record<string, unknown>;
  const title = String(body.title || "").trim();
  if (!title) return NextResponse.json({ error: "Title is required" }, { status: 400 });
  const itemId = Number(body.itemId) || null;
  if (itemId && !(await db.select({ id: items.id }).from(items).where(eq(items.id, itemId)).limit(1)).length) {
    return NextResponse.json({ error: "Linked item not found" }, { status: 400 });
  }
  const [row] = await db
    .insert(banners)
    .values({
      title,
      subtitle: String(body.subtitle || ""),
      itemId,
      imagePath: String(body.imagePath || "") || null,
      priority: Number(body.priority) || 0,
      isActive: body.isActive !== false,
      isPinned: body.isPinned === true,
    })
    .returning();
  await audit("banner_create", { id: row.id, title });
  return NextResponse.json(row, { status: 201 });
}
