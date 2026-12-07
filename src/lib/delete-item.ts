import { db } from "@/db";
import { adminLogs, banners, deletionJobs, items, uploadJobs, versions } from "@/db/schema";
import { audit, getItemById } from "@/lib/data";
import { deleteStorageObject } from "@/lib/storage";
import { and, desc, eq, inArray, isNull, ne, or, sql } from "drizzle-orm";

function collectPaths(item: NonNullable<Awaited<ReturnType<typeof getItemById>>>, versionRows: (typeof versions.$inferSelect)[], bannerPaths: (string | null)[]) {
  const paths = [item.iconPath, item.bannerPath, ...(item.screenshotPaths ?? []), ...(item.galleryPaths ?? []), ...bannerPaths, ...versionRows.map((version) => version.storagePath)];
  return [...new Set(paths.filter((path): path is string => typeof path === "string" && path.startsWith("/api/files/")))];
}

async function isSharedPath(itemId: number, path: string) {
  const [otherItem] = await db.select({ id: items.id }).from(items).where(and(ne(items.id, itemId), or(
    eq(items.iconPath, path), eq(items.bannerPath, path),
    sql`${items.screenshotPaths} @> ${JSON.stringify([path])}::jsonb`,
    sql`${items.galleryPaths} @> ${JSON.stringify([path])}::jsonb`,
  ))).limit(1);
  if (otherItem) return true;
  const [otherVersion] = await db.select({ id: versions.id }).from(versions).where(and(ne(versions.itemId, itemId), eq(versions.storagePath, path), eq(versions.isDeleted, false))).limit(1);
  if (otherVersion) return true;
  const [otherBanner] = await db.select({ id: banners.id }).from(banners).where(and(eq(banners.imagePath, path), or(ne(banners.itemId, itemId), isNull(banners.itemId)))).limit(1);
  return Boolean(otherBanner);
}

export async function deleteItem(itemId: number) {
  const item = await getItemById(itemId);
  if (!item) throw new Error("Item not found.");
  if (item.deletionStatus !== "active") throw new Error("A deletion job already exists for this item.");
  const job = await db.transaction(async (tx) => {
    const [created] = await tx.insert(deletionJobs).values({ itemId, itemName: item.name, status: "running" }).returning();
    const updated = await tx.update(items).set({ deletionStatus: "deleting", isPublished: false, updatedAt: new Date() }).where(and(eq(items.id, itemId), eq(items.deletionStatus, "active"))).returning({ id: items.id });
    if (!updated.length) throw new Error("A deletion job already exists for this item.");
    await tx.insert(adminLogs).values({ action: "deletion_started", details: { itemId, slug: item.slug, jobId: created.id }, actor: "owner" });
    return created;
  });
  return runDeletionJob(job.id);
}

export async function runDeletionJob(jobId: number) {
  const [job] = await db.select().from(deletionJobs).where(eq(deletionJobs.id, jobId)).limit(1);
  if (!job || !job.itemId) throw new Error("Deletion job not found.");
  const item = await getItemById(job.itemId);
  if (!item) {
    await db.update(deletionJobs).set({ status: "completed", completedAt: new Date(), error: null }).where(eq(deletionJobs.id, jobId));
    return { ok: true, jobId, deletedFiles: 0, sharedFilesRetained: 0 };
  }
  const [versionRows, bannerRows] = await Promise.all([
    db.select().from(versions).where(eq(versions.itemId, item.id)),
    db.select({ imagePath: banners.imagePath }).from(banners).where(eq(banners.itemId, item.id)),
  ]);
  const paths = collectPaths(item, versionRows, bannerRows.map((banner) => banner.imagePath));
  const errors: string[] = [];
  const removedPaths: string[] = [];
  let sharedFilesRetained = 0;
  for (const objectPath of paths) {
    try {
      if (await isSharedPath(item.id, objectPath)) { sharedFilesRetained++; continue; }
      await deleteStorageObject(objectPath);
      removedPaths.push(objectPath);
    } catch (error) { errors.push(`${objectPath}: ${error instanceof Error ? error.message : "unknown error"}`); }
  }
  if (errors.length) {
    await db.update(deletionJobs).set({ status: "failed", error: errors.join(" | ").slice(0, 4000) }).where(eq(deletionJobs.id, jobId));
    await audit("deletion_partial_failure", { jobId, errors });
    return { ok: false, jobId, deletedFiles: removedPaths.length, sharedFilesRetained, error: errors.join(" | ") };
  }
  try {
    await db.transaction(async (tx) => {
      if (removedPaths.length) await tx.delete(uploadJobs).where(inArray(uploadJobs.storagePath, removedPaths));
      await tx.delete(versions).where(eq(versions.itemId, item.id));
      await tx.delete(items).where(eq(items.id, item.id));
      await tx.update(deletionJobs).set({ status: "completed", error: null, completedAt: new Date() }).where(eq(deletionJobs.id, jobId));
      await tx.insert(adminLogs).values({ action: "deletion_completed", details: { jobId, itemId: item.id, deletedFiles: removedPaths.length, sharedFilesRetained }, actor: "owner" });
    });
    return { ok: true, jobId, deletedFiles: removedPaths.length, sharedFilesRetained };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Database cleanup failed";
    await db.update(deletionJobs).set({ status: "failed", error: message.slice(0, 4000) }).where(eq(deletionJobs.id, jobId)).catch(() => undefined);
    return { ok: false, jobId, deletedFiles: removedPaths.length, sharedFilesRetained, error: `Database cleanup incomplete: ${message}` };
  }
}

export async function listDeletionJobs() {
  return db.select().from(deletionJobs).orderBy(desc(deletionJobs.id)).limit(100);
}

export async function retryDeletionJob(jobId: number) {
  const [job] = await db.select().from(deletionJobs).where(eq(deletionJobs.id, jobId)).limit(1);
  if (!job) throw new Error("Job not found.");
  if (job.status === "completed") return { ok: true, jobId, deletedFiles: 0, sharedFilesRetained: 0 };
  await db.update(deletionJobs).set({ status: "running", error: null }).where(eq(deletionJobs.id, jobId));
  return runDeletionJob(jobId);
}

export async function purgeDeletedVersions(itemId: number) {
  const rows = await db.select().from(versions).where(and(eq(versions.itemId, itemId), eq(versions.isDeleted, true)));
  const errors: string[] = [];
  for (const row of rows) {
    try {
      if (row.storagePath) {
        const [activeVersion] = await db.select({ id: versions.id }).from(versions).where(and(eq(versions.itemId, itemId), eq(versions.storagePath, row.storagePath), eq(versions.isDeleted, false))).limit(1);
        if (!activeVersion && !(await isSharedPath(itemId, row.storagePath))) await deleteStorageObject(row.storagePath);
      }
    }
    catch (error) { errors.push(error instanceof Error ? error.message : "storage error"); }
  }
  if (!errors.length && rows.length) await db.delete(versions).where(and(eq(versions.itemId, itemId), eq(versions.isDeleted, true)));
  await audit("version_purge", { itemId, count: rows.length, errors });
  return { purged: errors.length ? 0 : rows.length, errors };
}
