import { slugify } from "@/lib/utils";

export type ItemInput = Record<string, unknown>;

function stringValue(value: unknown, fallback = "") {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);
  return fallback;
}

function boolValue(value: unknown, fallback = false) {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return ["true", "1", "on", "yes"].includes(value.toLowerCase());
  return fallback;
}

function intValue(value: unknown, fallback = 0) {
  const parsed = Number(typeof value === "string" ? value.replace(/,/g, "") : value);
  return Number.isFinite(parsed) ? Math.max(0, Math.floor(parsed)) : fallback;
}

function arrayValue(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).map((item) => item.trim()).filter(Boolean);
  if (typeof value !== "string" || !value.trim()) return [];
  const trimmed = value.trim();
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
    } catch {
      // fall through to comma-separated parsing
    }
  }
  return trimmed.split(/[\n,]+/).map((item) => item.trim()).filter(Boolean);
}

export function parseItemInput(body: Record<string, unknown>, partial = false): ItemInput {
  const input: ItemInput = {};
  const textFields = [
    "name", "nameBn", "shortDescription", "description", "developer", "version", "packageName",
    "iconPath", "bannerPath", "requirements", "whatsNew", "permissions", "fileHash",
    "officialWebsite", "androidCompatibility", "releaseDate", "installInstructions",
  ];
  for (const field of textFields) {
    if (field in body) input[field] = stringValue(body[field]);
  }
  if ("slug" in body || !partial) input.slug = slugify(stringValue(body.slug) || stringValue(body.name));
  if ("categoryId" in body) input.categoryId = intValue(body.categoryId) || null;
  if ("fileSizeBytes" in body) input.fileSizeBytes = intValue(body.fileSizeBytes);
  if ("screenshotPaths" in body) input.screenshotPaths = arrayValue(body.screenshotPaths);
  if ("galleryPaths" in body) input.galleryPaths = arrayValue(body.galleryPaths);
  if ("isPublished" in body) input.isPublished = boolValue(body.isPublished);
  if ("isFeatured" in body) input.isFeatured = boolValue(body.isFeatured);
  if ("isTrending" in body) input.isTrending = boolValue(body.isTrending);
  if ("isDemo" in body) input.isDemo = boolValue(body.isDemo);
  if ("kind" in body && ["app", "game", "file"].includes(stringValue(body.kind))) {
    input.kind = stringValue(body.kind);
  }
  for (const field of ["iconPath", "bannerPath", "officialWebsite"]) {
    const value = input[field];
    if (typeof value === "string" && value && !isSafeMediaUrl(value)) throw new Error(`${field} must be a public HTTPS URL or an existing local asset.`);
  }
  for (const field of ["screenshotPaths", "galleryPaths"]) {
    const values = input[field] as string[] | undefined;
    if (values && (values.length > 30 || values.some((value) => !isSafeMediaUrl(value)))) throw new Error(`${field} must contain at most 30 valid HTTPS URLs or existing local assets.`);
  }
  if (typeof input.name === "string" && (!input.name || input.name.length > 140)) throw new Error("Name must contain 1 to 140 characters.");
  if (typeof input.nameBn === "string" && input.nameBn.length > 140) throw new Error("Bengali name is too long.");
  if (typeof input.shortDescription === "string" && input.shortDescription.length > 500) throw new Error("Short description is too long.");
  if (typeof input.description === "string" && input.description.length > 30000) throw new Error("Description is too long.");
  if (!partial) {
    const media = [input.iconPath, input.bannerPath, ...((input.screenshotPaths as string[]) || []), ...((input.galleryPaths as string[]) || [])];
    if (media.some((path) => typeof path === "string" && path.startsWith("/"))) throw new Error("New items must use externally hosted HTTPS media URLs.");
  }
  if (!partial && input.isDemo === true) throw new Error("New demo listings are disabled.");
  if (!partial) {
    if (!stringValue(input.name as string)) throw new Error("Name is required.");
    if (!["app", "game", "file"].includes(stringValue(input.kind))) throw new Error("Kind is required.");
  }
  return input;
}

function isSafeMediaUrl(value: string) {
  if (value.length > 2048) return false;
  if (/^\/(?:api\/files|demo|images)\/[a-zA-Z0-9._/-]+$/.test(value) && !value.includes("..")) return true;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return url.protocol === "https:" && !url.username && !url.password && host !== "localhost" && !host.endsWith(".local") && !host.endsWith(".internal") && !/^\d+\.\d+\.\d+\.\d+$/.test(host) && !host.includes(":");
  } catch { return false; }
}
