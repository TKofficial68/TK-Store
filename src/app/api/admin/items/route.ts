import { NextResponse } from "next/server";
import { db } from "@/db";
import { items } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { audit, getAdminItems } from "@/lib/data";
import { parseItemInput } from "@/lib/item-input";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const kind = new URL(request.url).searchParams.get("kind") || undefined;
  return NextResponse.json(await getAdminItems(kind));
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  let input;
  try {
    input = parseItemInput(await request.json());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid input" }, { status: 400 });
  }
  if (input.isPublished) input.publishedAt = new Date();
  try {
    const [row] = await db.insert(items).values(input as never).returning();
    await audit("item_create", { id: row.id, slug: row.slug, kind: row.kind });
    return NextResponse.json(row, { status: 201 });
  } catch (error) {
    const code = (error as { cause?: { code?: string }; code?: string }).cause?.code || (error as { code?: string }).code;
    if (code === "23505") return NextResponse.json({ error: "An item with this slug already exists." }, { status: 409 });
    if (code === "23503") return NextResponse.json({ error: "The selected category does not exist." }, { status: 400 });
    console.error("Item creation failed", code || "database error");
    return NextResponse.json({ error: "Could not create the item. Please retry." }, { status: 500 });
  }
}
