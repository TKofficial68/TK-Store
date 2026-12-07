import dotenv from "dotenv";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import { writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ path: ".env", quiet: true });
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required.");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);
const tables = ["categories", "items", "versions", "banners", "settings", "download_events", "reviews", "requests", "notifications", "admin_logs", "deletion_jobs", "upload_jobs"];
const outputArg = process.argv.find((arg) => arg.startsWith("--output="));
const outputPath = outputArg?.slice("--output=".length);

function convertValue(value) {
  if (value instanceof Date) return { __firestoreType: "timestamp", value: value.toISOString() };
  if (Array.isArray(value)) return value.map(convertValue);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, convertValue(entry)]));
  return value;
}
function convert(row) {
  return Object.fromEntries(Object.entries(row).map(([key, value]) => {
    const field = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    if (["fileSizeBytes", "sizeBytes"].includes(field) && typeof value === "string" && Number.isSafeInteger(Number(value))) return [field, Number(value)];
    return [field, convertValue(value)];
  }));
}
function tokens(item) {
  const words = `${item.name || ""} ${item.nameBn || ""} ${item.developer || ""} ${item.packageName || ""}`.toLocaleLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const result = new Set();
  for (const word of words.slice(0, 12)) for (let length = 1; length <= Math.min(word.length, 20); length++) result.add(word.slice(0, length));
  return [...result].slice(0, 200);
}

try {
  const source = {};
  for (const table of tables) {
    const order = table === "settings" ? "key" : "id";
    source[table] = (await db.execute(sql.raw(`select * from "${table}" order by "${order}"`))).rows.map(convert);
  }
  const byItem = new Map(source.items.map((item) => [item.id, item]));
  const collections = Object.fromEntries(["categories", "apps", "games", "files", "appVersions", "gameVersions", "fileVersions", "banners", "settings", "downloadLogs", "reviews", "requests", "notifications", "adminLogs", "deletionJobs", "uploadJobs"].map((name) => [name, {}]));
  const put = (collection, row, id = `pg-${row.id}`) => { collections[collection][id] = row; };
  for (const category of source.categories) put("categories", { ...category, legacyId: category.id });
  for (const item of source.items) {
    const collection = item.kind === "game" ? "games" : item.kind === "file" ? "files" : "apps";
    put(collection, { ...item, legacyId: item.id, categoryDocId: item.categoryId ? `pg-${item.categoryId}` : null, searchTokens: tokens(item) });
  }
  for (const version of source.versions) {
    const owner = byItem.get(version.itemId);
    const collection = owner?.kind === "game" ? "gameVersions" : owner?.kind === "file" ? "fileVersions" : "appVersions";
    put(collection, { ...version, legacyId: version.id, itemDocId: `pg-${version.itemId}`, itemKind: owner?.kind || "unknown" });
  }
  for (const banner of source.banners) {
    const linked = byItem.get(banner.itemId);
    put("banners", { ...banner, legacyId: banner.id, itemDocId: banner.itemId ? `pg-${banner.itemId}` : null, itemKind: linked?.kind || null, itemPublished: Boolean(linked?.isPublished && linked?.deletionStatus === "active") });
  }
  for (const setting of source.settings) put("settings", setting, setting.key);
  for (const [sourceName, target] of [["download_events", "downloadLogs"], ["reviews", "reviews"], ["requests", "requests"], ["notifications", "notifications"], ["admin_logs", "adminLogs"], ["deletion_jobs", "deletionJobs"], ["upload_jobs", "uploadJobs"]]) {
    for (const row of source[sourceName]) put(target, { ...row, legacyId: row.id, ...(row.itemId ? { itemDocId: `pg-${row.itemId}` } : {}) });
  }
  const counts = Object.fromEntries(tables.map((table) => [table, source[table].length]));
  const exportedItems = Object.keys(collections.apps).length + Object.keys(collections.games).length + Object.keys(collections.files).length;
  const exportedVersions = Object.keys(collections.appVersions).length + Object.keys(collections.gameVersions).length + Object.keys(collections.fileVersions).length;
  if (exportedItems !== counts.items || exportedVersions !== counts.versions) throw new Error("Export count reconciliation failed.");
  const serialized = JSON.stringify({ format: "tk-store-firestore-staging-v1", generatedAt: new Date().toISOString(), counts, collections }, null, 2);
  const legacyReferences = [...serialized.matchAll(/\/(?:api\/files|demo|images)\/[a-zA-Z0-9._/-]+/g)].map((match) => match[0]);
  console.log("Source counts:", JSON.stringify(counts));
  console.log(`Reconciled ${exportedItems} items and ${exportedVersions} versions. ${legacyReferences.length} local asset references require review.`);
  console.log(`SHA-256: ${createHash("sha256").update(serialized).digest("hex")}`);
  if (outputPath) {
    await writeFile(outputPath, serialized, { flag: "wx", mode: 0o600 });
    console.log(`Private staging export written to ${outputPath}. It has NOT been imported to Firestore.`);
  } else console.log("Dry run only. Pass --output=PATH to write a private staging export.");
} finally {
  await pool.end();
}
