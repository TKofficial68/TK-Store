import { NextResponse } from "next/server";
import { db } from "@/db";
import { categories } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { audit, getCategories } from "@/lib/data";
import { slugify } from "@/lib/utils";
import { asc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await getCategories());
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const body = (await request.json()) as Record<string, unknown>;
  const name = String(body.name || "").trim();
  if (!name) return NextResponse.json({ error: "Name is required" }, { status: 400 });
  const [row] = await db
    .insert(categories)
    .values({
      name,
      nameBn: String(body.nameBn || ""),
      slug: slugify(String(body.slug || name)),
      description: String(body.description || ""),
      icon: String(body.icon || "Layers"),
      color: String(body.color || "#10B981"),
      kind: ["app", "game", "both"].includes(String(body.kind)) ? String(body.kind) : "both",
      sortOrder: Number(body.sortOrder) || 0,
    })
    .returning();
  await audit("category_create", { id: row.id, name });
  return NextResponse.json(row, { status: 201 });
}
