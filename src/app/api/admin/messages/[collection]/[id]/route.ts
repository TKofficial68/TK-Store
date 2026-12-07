import { NextResponse } from "next/server";
import { db } from "@/db";
import { notifications, requests, reviews } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { audit } from "@/lib/data";
import { eq } from "drizzle-orm";

const TABLES = { requests, reviews, notifications } as const;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ collection: string; id: string }> },
) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const { collection, id } = await context.params;
  const table = TABLES[collection as keyof typeof TABLES];
  if (!table) return NextResponse.json({ error: "Unknown collection" }, { status: 400 });
  const body = (await request.json()) as Record<string, unknown>;
  const updates: Record<string, unknown> = {};
  if ("status" in body) updates.status = String(body.status).slice(0, 40);
  if ("isActive" in body) updates.isActive = Boolean(body.isActive);
  if ("title" in body) updates.title = String(body.title).slice(0, 200);
  if ("body" in body) updates.body = String(body.body).slice(0, 2000);
  await db.update(table).set(updates).where(eq(table.id, Number(id)));
  await audit("message_update", { collection, id: Number(id), fields: Object.keys(updates) });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ collection: string; id: string }> },
) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const { collection, id } = await context.params;
  const table = TABLES[collection as keyof typeof TABLES];
  if (!table) return NextResponse.json({ error: "Unknown collection" }, { status: 400 });
  await db.delete(table).where(eq(table.id, Number(id)));
  await audit("message_delete", { collection, id: Number(id) });
  return NextResponse.json({ ok: true });
}
