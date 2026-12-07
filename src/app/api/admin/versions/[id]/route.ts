import { NextResponse } from "next/server";
import { db } from "@/db";
import { items, versions } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { assertSameOrigin, probeExternalUrl } from "@/lib/security";
import { audit } from "@/lib/data";
import { deleteStorageObject, getLocalFile } from "@/lib/storage";
import { getSettings } from "@/lib/settings";
import { eq, sql } from "drizzle-orm";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const { id } = await context.params;
  const versionId = Number(id);
  const body = (await request.json()) as Record<string, unknown>;
  const [row] = await db.select().from(versions).where(eq(versions.id, versionId)).limit(1);
  if (!row) return NextResponse.json({ error: "Version not found" }, { status: 404 });
  if (body.isCurrent !== true) return NextResponse.json({ error: "Only activation is supported." }, { status: 400 });
  if (row.isDeleted) return NextResponse.json({ error: "Removed versions cannot be reactivated." }, { status: 409 });
  const [item] = await db.select().from(items).where(eq(items.id, row.itemId)).limit(1);
  if (!item) return NextResponse.json({ error: "Item not found" }, { status: 404 });
  if (item.kind !== "file" && ["obb", "data"].includes(row.kind)) return NextResponse.json({ error: "An additional data file cannot be the main download." }, { status: 400 });
  try {
    if (row.storagePath && !(await getLocalFile(row.storagePath))) return NextResponse.json({ error: "Legacy file is missing." }, { status: 404 });
    if (row.externalUrl) {
      const limits = (await getSettings()).storage;
      const limit = row.kind === "obb" ? limits.obbMaxMb : ["zip", "xapk", "apkm"].includes(row.kind) ? limits.zipMaxMb : item.kind === "game" ? limits.gameApkMaxMb : limits.apkMaxMb;
      await probeExternalUrl(row.externalUrl, Number(limit) * 1024 * 1024);
    }
    if (!row.storagePath && !row.externalUrl) return NextResponse.json({ error: "No delivery source." }, { status: 400 });
    await db.transaction(async (tx) => {
      await tx.update(versions).set({ isCurrent: false }).where(eq(versions.itemId, row.itemId));
      await tx.update(versions).set({ isCurrent: true }).where(eq(versions.id, versionId));
      await tx.update(items).set({ version: row.version, fileSizeBytes: row.fileSizeBytes, fileHash: row.sha256, updatedAt: sql`now()` }).where(eq(items.id, item.id));
    });
    await audit("version_activate", { versionId, itemId: row.itemId });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Version activation failed" }, { status: 400 });
  }
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const { id } = await context.params;
  const versionId = Number(id);
  const [row] = await db.select().from(versions).where(eq(versions.id, versionId)).limit(1);
  if (!row) return NextResponse.json({ error: "Version not found" }, { status: 404 });
  const [item] = await db.select().from(items).where(eq(items.id, row.itemId)).limit(1);
  if (row.isCurrent && item?.isPublished) return NextResponse.json({ error: "Activate another version or unpublish the item before removing the current version." }, { status: 409 });
  try {
    if (row.storagePath) await deleteStorageObject(row.storagePath);
    await db.transaction(async (tx) => {
      await tx.delete(versions).where(eq(versions.id, versionId));
      if (row.isCurrent && item) await tx.update(items).set({ fileSizeBytes: 0, fileHash: null, updatedAt: sql`now()` }).where(eq(items.id, item.id));
    });
    await audit("version_delete", { versionId, itemId: row.itemId, externalFileRetained: Boolean(row.externalUrl) });
    return NextResponse.json({ ok: true, externalFileRetained: Boolean(row.externalUrl) });
  } catch (error) {
    return NextResponse.json({ error: `Version removal failed: ${error instanceof Error ? error.message : "unknown error"}` }, { status: 500 });
  }
}
