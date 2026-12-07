import {
  boolean,
  bigint,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const categories = pgTable(
  "categories",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    nameBn: text("name_bn"),
    slug: text("slug").notNull(),
    description: text("description"),
    icon: text("icon").notNull().default("Layers"),
    color: text("color").notNull().default("#10B981"),
    kind: text("kind").notNull().default("both"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("categories_slug_unique").on(table.slug)],
);

export const items = pgTable(
  "items",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    kind: text("kind").notNull(), // app | game | file
    name: text("name").notNull(),
    nameBn: text("name_bn"),
    shortDescription: text("short_description").notNull().default(""),
    description: text("description").notNull().default(""),
    categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
    developer: text("developer").notNull().default("TK Official"),
    version: text("version").notNull().default("1.0.0"),
    packageName: text("package_name"),
    fileSizeBytes: bigint("file_size_bytes", { mode: "number" }).notNull().default(0),
    iconPath: text("icon_path"),
    bannerPath: text("banner_path"),
    screenshotPaths: jsonb("screenshot_paths").$type<string[]>().notNull().default([]),
    galleryPaths: jsonb("gallery_paths").$type<string[]>().notNull().default([]),
    requirements: text("requirements"),
    whatsNew: text("whats_new"),
    permissions: text("permissions"),
    fileHash: text("file_hash"),
    officialWebsite: text("official_website"),
    androidCompatibility: text("android_compatibility"),
    releaseDate: text("release_date"),
    installInstructions: text("install_instructions"),
    isPublished: boolean("is_published").notNull().default(false),
    isFeatured: boolean("is_featured").notNull().default(false),
    isTrending: boolean("is_trending").notNull().default(false),
    isDemo: boolean("is_demo").notNull().default(false),
    downloadCount: integer("download_count").notNull().default(0),
    deletionStatus: text("deletion_status").notNull().default("active"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("items_slug_unique").on(table.slug),
    index("items_kind_published_idx").on(table.kind, table.isPublished),
  ],
);

export const versions = pgTable(
  "versions",
  {
    id: serial("id").primaryKey(),
    itemId: integer("item_id")
      .notNull()
      .references(() => items.id, { onDelete: "cascade" }),
    version: text("version").notNull(),
    label: text("label"),
    kind: text("kind").notNull().default("apk"), // apk | obb | zip | data
    storagePath: text("storage_path"),
    externalUrl: text("external_url"),
    hostingProvider: text("hosting_provider"),
    fileSizeBytes: bigint("file_size_bytes", { mode: "number" }).notNull().default(0),
    sha256: text("sha_256"),
    packageName: text("package_name"),
    installInstructions: text("install_instructions"),
    isCurrent: boolean("is_current").notNull().default(false),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("versions_item_idx").on(table.itemId)],
);

export const banners = pgTable("banners", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id").references(() => items.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  imagePath: text("image_path"),
  priority: integer("priority").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  isPinned: boolean("is_pinned").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const downloadEvents = pgTable(
  "download_events",
  {
    id: serial("id").primaryKey(),
    itemId: integer("item_id").references(() => items.id, { onDelete: "cascade" }),
    versionId: integer("version_id").references(() => versions.id, { onDelete: "set null" }),
    eventType: text("event_type").notNull(), // initiated | completed | failed | cancelled
    initiationId: integer("initiation_id"),
    eventTokenHash: text("event_token_hash"),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("download_events_item_idx").on(table.itemId, table.eventType)],
);

export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id").references(() => items.id, { onDelete: "cascade" }),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull().default(""),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const requests = pgTable("requests", {
  id: serial("id").primaryKey(),
  type: text("type").notNull().default("request"),
  name: text("name").notNull(),
  email: text("email").notNull(),
  message: text("message").notNull(),
  status: text("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const adminLogs = pgTable("admin_logs", {
  id: serial("id").primaryKey(),
  action: text("action").notNull(),
  details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
  actor: text("actor").notNull().default("owner"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const deletionJobs = pgTable("deletion_jobs", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id"),
  itemName: text("item_name").notNull(),
  status: text("status").notNull().default("pending"),
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const uploadJobs = pgTable("upload_jobs", {
  id: serial("id").primaryKey(),
  originalName: text("original_name").notNull(),
  storagePath: text("storage_path").notNull(),
  mimeType: text("mime_type").notNull(),
  sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
  status: text("status").notNull().default("completed"),
  error: text("error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
});

export type Category = typeof categories.$inferSelect;
export type Item = typeof items.$inferSelect;
export type VersionRow = typeof versions.$inferSelect;
export type Banner = typeof banners.$inferSelect;
