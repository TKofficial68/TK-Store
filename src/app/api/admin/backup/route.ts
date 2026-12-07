import { NextResponse } from "next/server";
import { db } from "@/db";
import { adminLogs, banners, categories, deletionJobs, downloadEvents, items, notifications, requests, reviews, settings, uploadJobs, versions } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { audit } from "@/lib/data";
import { getSettings, type SiteSettings } from "@/lib/settings";
import { validateSetting } from "@/lib/settings-validation";
import { THEME_NAMES } from "@/lib/theme";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [settingRows, categoryRows, itemRows, versionRows, bannerRows, eventRows, reviewRows, requestRows, notificationRows, logRows, deletionRows, uploadRows] = await Promise.all([
    db.select().from(settings), db.select().from(categories), db.select().from(items), db.select().from(versions), db.select().from(banners),
    db.select().from(downloadEvents), db.select().from(reviews), db.select().from(requests), db.select().from(notifications),
    db.select().from(adminLogs), db.select().from(deletionJobs), db.select().from(uploadJobs),
  ]);
  const snapshot = { version: 2, exportedAt: new Date().toISOString(), settings: settingRows, categories: categoryRows, items: itemRows, versions: versionRows, banners: bannerRows, downloadEvents: eventRows, reviews: reviewRows, requests: requestRows, notifications: notificationRows, adminLogs: logRows, deletionJobs: deletionRows, uploadJobs: uploadRows };
  await audit("backup_export", { items: itemRows.length });
  return NextResponse.json(snapshot, { headers: { "Content-Disposition": `attachment; filename="tk-store-backup-${Date.now()}.json"`, "Cache-Control": "private, no-store" } });
}

function dateOrNull(value: unknown) {
  if (!value) return null;
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) throw new Error("Backup contains an invalid date.");
  return date;
}

type Snapshot = {
  version?: number;
  settings?: (typeof settings.$inferSelect)[];
  categories?: (typeof categories.$inferSelect)[];
  items?: (typeof items.$inferSelect)[];
  versions?: (typeof versions.$inferSelect)[];
  banners?: (typeof banners.$inferSelect)[];
  downloadEvents?: (typeof downloadEvents.$inferSelect)[];
  reviews?: (typeof reviews.$inferSelect)[];
  requests?: (typeof requests.$inferSelect)[];
  notifications?: (typeof notifications.$inferSelect)[];
  adminLogs?: (typeof adminLogs.$inferSelect)[];
  deletionJobs?: (typeof deletionJobs.$inferSelect)[];
  uploadJobs?: (typeof uploadJobs.$inferSelect)[];
};

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  if (request.headers.get("x-tk-restore-confirm") !== "RESTORE") return NextResponse.json({ error: "Explicit restore confirmation is required." }, { status: 400 });
  try {
    const text = await request.text();
    if (Buffer.byteLength(text, "utf8") > 10 * 1024 * 1024) throw new Error("Backup exceeds the 10 MB restore limit.");
    const snapshot = JSON.parse(text) as Snapshot;
    if (!snapshot || ![1, 2].includes(Number(snapshot.version)) || !Array.isArray(snapshot.items)) throw new Error("Invalid backup format.");
    const arrays = [snapshot.settings, snapshot.categories, snapshot.items, snapshot.versions, snapshot.banners, snapshot.downloadEvents, snapshot.reviews, snapshot.requests, snapshot.notifications, snapshot.adminLogs, snapshot.deletionJobs, snapshot.uploadJobs];
    if (arrays.some((rows) => rows !== undefined && !Array.isArray(rows)) || arrays.reduce<number>((total, rows) => total + (rows?.length || 0), 0) > 10000) throw new Error("Backup contains invalid or too many records.");
    for (const rows of arrays.slice(1)) for (const row of rows || []) {
      if (!row || typeof row !== "object" || !("id" in row) || !Number.isSafeInteger(Number(row.id)) || Number(row.id) < 1) throw new Error("Backup contains an invalid record ID.");
    }
    const currentSettings = await getSettings();
    for (const row of snapshot.settings || []) {
      if (!row?.key || typeof row.key !== "string" || row.key.length > 100 || JSON.stringify(row.value)?.length > 65536) throw new Error("Invalid settings record.");
      if (!(row.key in currentSettings)) continue;
      const key = row.key as keyof SiteSettings;
      if (key === "activeTheme") { validateSetting(key, row.value); continue; }
      if (!row.value || typeof row.value !== "object" || Array.isArray(row.value)) throw new Error(`Invalid ${key} setting.`);
      if (key === "theme") {
        const incoming = row.value as Record<string, Record<string, unknown>>;
        const themes = Object.fromEntries(THEME_NAMES.map((name) => [name, { ...currentSettings.theme[name], ...(incoming[name] || {}), typography: { ...currentSettings.theme[name].typography, ...(incoming[name]?.typography as object || {}) } }]));
        validateSetting(key, themes);
      } else validateSetting(key, { ...(currentSettings[key] as object), ...(row.value as object) });
    }
    let restored = 0;
    await db.transaction(async (tx) => {
      await tx.execute(sql.raw('lock table "settings", "categories", "items", "versions", "banners", "download_events", "reviews", "requests", "notifications", "admin_logs", "deletion_jobs", "upload_jobs" in share row exclusive mode'));
      for (const row of snapshot.settings || []) {
        if (!row.key || typeof row.key !== "string") throw new Error("Invalid settings key.");
        const normalized = { ...row, updatedAt: dateOrNull(row.updatedAt) ?? new Date() };
        await tx.insert(settings).values(normalized).onConflictDoUpdate({ target: settings.key, set: { value: normalized.value, updatedAt: normalized.updatedAt } });
      }
      for (const row of snapshot.categories || []) {
        const normalized = { ...row, createdAt: dateOrNull(row.createdAt) ?? new Date() };
        await tx.insert(categories).values(normalized).onConflictDoUpdate({ target: categories.id, set: normalized }); restored++;
      }
      for (const row of snapshot.items || []) {
        const normalized = { ...row, publishedAt: dateOrNull(row.publishedAt), updatedAt: dateOrNull(row.updatedAt) ?? new Date(), createdAt: dateOrNull(row.createdAt) ?? new Date() };
        await tx.insert(items).values(normalized).onConflictDoUpdate({ target: items.id, set: normalized }); restored++;
      }
      for (const row of snapshot.versions || []) {
        const normalized = { ...row, createdAt: dateOrNull(row.createdAt) ?? new Date() };
        await tx.insert(versions).values(normalized).onConflictDoUpdate({ target: versions.id, set: normalized }); restored++;
      }
      for (const row of snapshot.banners || []) {
        const normalized = { ...row, createdAt: dateOrNull(row.createdAt) ?? new Date() };
        await tx.insert(banners).values(normalized).onConflictDoUpdate({ target: banners.id, set: normalized }); restored++;
      }
      for (const row of snapshot.downloadEvents || []) {
        const normalized = { ...row, createdAt: dateOrNull(row.createdAt) ?? new Date() };
        await tx.insert(downloadEvents).values(normalized).onConflictDoNothing({ target: downloadEvents.id }); restored++;
      }
      for (const row of snapshot.reviews || []) {
        const normalized = { ...row, createdAt: dateOrNull(row.createdAt) ?? new Date() };
        await tx.insert(reviews).values(normalized).onConflictDoUpdate({ target: reviews.id, set: normalized }); restored++;
      }
      for (const row of snapshot.requests || []) {
        const normalized = { ...row, createdAt: dateOrNull(row.createdAt) ?? new Date() };
        await tx.insert(requests).values(normalized).onConflictDoUpdate({ target: requests.id, set: normalized }); restored++;
      }
      for (const row of snapshot.notifications || []) {
        const normalized = { ...row, createdAt: dateOrNull(row.createdAt) ?? new Date() };
        await tx.insert(notifications).values(normalized).onConflictDoUpdate({ target: notifications.id, set: normalized }); restored++;
      }
      for (const row of snapshot.adminLogs || []) {
        const normalized = { ...row, createdAt: dateOrNull(row.createdAt) ?? new Date() };
        await tx.insert(adminLogs).values(normalized).onConflictDoNothing({ target: adminLogs.id }); restored++;
      }
      for (const row of snapshot.deletionJobs || []) {
        const normalized = { ...row, createdAt: dateOrNull(row.createdAt) ?? new Date(), completedAt: dateOrNull(row.completedAt) };
        await tx.insert(deletionJobs).values(normalized).onConflictDoUpdate({ target: deletionJobs.id, set: normalized }); restored++;
      }
      for (const row of snapshot.uploadJobs || []) {
        const normalized = { ...row, createdAt: dateOrNull(row.createdAt) ?? new Date() };
        await tx.insert(uploadJobs).values(normalized).onConflictDoUpdate({ target: uploadJobs.id, set: normalized }); restored++;
      }
      for (const table of ["categories", "items", "versions", "banners", "download_events", "reviews", "requests", "notifications", "admin_logs", "deletion_jobs", "upload_jobs"]) {
        await tx.execute(sql.raw(`select setval(pg_get_serial_sequence('${table}', 'id'), greatest(coalesce((select max(id) from "${table}"), 1), (select last_value from "${table}_id_seq")), true)`));
      }
      await tx.insert(adminLogs).values({ action: "backup_restore", details: { restored }, actor: "owner" });
    });
    return NextResponse.json({ ok: true, restored });
  } catch (error) {
    const code = (error as { cause?: { code?: string }; code?: string }).cause?.code || (error as { code?: string }).code;
    const message = code ? "Backup conflicts with existing records or relationships. No database changes were committed." : error instanceof Error ? error.message : "Restore failed. No database changes were committed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
