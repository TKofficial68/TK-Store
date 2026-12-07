import { NextResponse } from "next/server";
import { db } from "@/db";
import { items, versions } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { assertSameOrigin, probeExternalUrl } from "@/lib/security";
import { getItemById, getVersions, audit } from "@/lib/data";
import { deleteStorageObject } from "@/lib/storage";
import { getSettings } from "@/lib/settings";
import { eq, sql } from "drizzle-orm";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const itemId = Number(new URL(request.url).searchParams.get("itemId"));
  if (!Number.isSafeInteger(itemId) || itemId < 1) return NextResponse.json({ error: "Valid itemId required" }, { status: 400 });
  return NextResponse.json(await getVersions(itemId, true));
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const item = await getItemById(Number(body.itemId));
    if (!item) return NextResponse.json({ error: "Item not found" }, { status: 404 });
    const version = String(body.version || "").trim().slice(0, 100);
    if (!version) return NextResponse.json({ error: "Version is required" }, { status: 400 });
    const kind = ["apk", "xapk", "apkm", "obb", "zip", "data"].includes(String(body.kind)) ? String(body.kind) : "apk";
    const externalUrl = String(body.externalUrl || "").trim();
    if (!externalUrl || body.storagePath) return NextResponse.json({ error: "New files must use an externally hosted HTTPS URL." }, { status: 400 });
    const provider = String(body.hostingProvider || "").trim().slice(0, 100);
    if (!provider) return NextResponse.json({ error: "Hosting provider name is required." }, { status: 400 });
    const packageName = String(body.packageName || "").trim().slice(0, 250);
    if (item.packageName && packageName && item.packageName !== packageName) return NextResponse.json({ error: "The package name does not match the existing item." }, { status: 400 });
    const settings = await getSettings();
    const limitKey = kind === "obb" ? "obbMaxMb" : ["zip", "xapk", "apkm"].includes(kind) ? "zipMaxMb" : kind === "data" ? "otherMaxMb" : item.kind === "game" ? "gameApkMaxMb" : "apkMaxMb";
    const probe = await probeExternalUrl(externalUrl, Number(settings.storage[limitKey]) * 1024 * 1024);
    if (["apk", "xapk", "apkm", "obb", "zip"].includes(kind) && !["application/vnd.android.package-archive", "application/octet-stream", "application/zip", "application/x-zip-compressed", "application/x-apkm"].includes(probe.mime)) {
      return NextResponse.json({ error: "The external URL does not return a supported file type." }, { status: 400 });
    }
    const claimedSize = Number(body.fileSizeBytes || 0);
    if (!Number.isSafeInteger(claimedSize) || claimedSize < 0) return NextResponse.json({ error: "Invalid file size." }, { status: 400 });
    if (claimedSize && claimedSize !== probe.contentLength) return NextResponse.json({ error: `File size does not match the host (${probe.contentLength} bytes).` }, { status: 400 });

    const mode = body.mode === "history" ? "history" : "replace";
    const isCurrent = (item.kind === "file" || ["apk", "xapk", "apkm", "zip"].includes(kind)) && body.isCurrent !== false;
    const previous = await getVersions(item.id, true);
    const previousCurrent = previous.find((row) => row.isCurrent && !row.isDeleted);
    const created = await db.transaction(async (tx) => {
      if (isCurrent) await tx.update(versions).set({ isCurrent: false }).where(eq(versions.itemId, item.id));
      const [row] = await tx.insert(versions).values({
        itemId: item.id, version, label: String(body.label || "").slice(0, 200), kind,
        storagePath: null, externalUrl: probe.finalUrl, hostingProvider: provider,
        fileSizeBytes: probe.contentLength, sha256: null,
        packageName: packageName || item.packageName || "", isCurrent,
      }).returning();
      if (isCurrent) await tx.update(items).set({ version, fileSizeBytes: probe.contentLength, fileHash: null, packageName: packageName || item.packageName || "", updatedAt: sql`now()` }).where(eq(items.id, item.id));
      return row;
    });

    let cleanupPending = false;
    let cleanupError = "";
    if (mode === "replace") {
      const obsolete = previous.filter((row) => !row.isDeleted && (row.kind === kind || (isCurrent && row.id === previousCurrent?.id)) && (!row.isCurrent || isCurrent));
      for (const old of obsolete) {
        try {
          if (old.storagePath) await deleteStorageObject(old.storagePath);
          await db.update(versions).set({ isDeleted: true, isCurrent: false }).where(eq(versions.id, old.id));
        } catch (error) {
          cleanupPending = true;
          cleanupError = error instanceof Error ? error.message : "Legacy local cleanup failed";
        }
      }
    }
    await audit("version_create", { itemId: item.id, version, mode, versionId: created.id, cleanupPending, provider });
    return NextResponse.json({ ...created, cleanupPending, cleanupError, externalFilesRemain: true }, { status: cleanupPending ? 207 : 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Version save failed" }, { status: 400 });
  }
}
