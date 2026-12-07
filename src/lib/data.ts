import { cache } from "react";
import { db } from "@/db";
import {
  adminLogs,
  banners,
  categories,
  downloadEvents,
  items,
  notifications,
  versions,
  type Banner,
  type Category,
  type Item,
  type VersionRow,
} from "@/db/schema";
import { and, asc, count, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";

export async function getCategories(kind?: string): Promise<Category[]> {
  const conditions: SQL[] = [];
  if (kind && kind !== "all") {
    conditions.push(or(eq(categories.kind, kind), eq(categories.kind, "both"))!);
  }
  const rows = await db
    .select()
    .from(categories)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(categories.sortOrder), asc(categories.name));
  return rows;
}

export interface ItemFilters {
  kind?: "app" | "game" | "file" | "all";
  search?: string;
  categorySlug?: string;
  featured?: boolean;
  limit?: number;
  offset?: number;
  sort?: "newest" | "popular" | "updated" | "name";
}

export async function getPublishedItems(filters: ItemFilters = {}): Promise<Item[]> {
  const conditions: SQL[] = [
    eq(items.isPublished, true),
    eq(items.deletionStatus, "active"),
  ];
  if (filters.kind && filters.kind !== "all") conditions.push(eq(items.kind, filters.kind));
  if (filters.featured) conditions.push(eq(items.isFeatured, true));
  if (filters.search?.trim()) {
    const term = `%${filters.search.trim()}%`;
    const searchable = or(
      ilike(items.name, term),
      ilike(items.nameBn, term),
      ilike(items.shortDescription, term),
      ilike(items.description, term),
      ilike(items.developer, term),
      ilike(items.packageName, term),
    );
    if (searchable) conditions.push(searchable);
  }
  let categoryIds: number[] | undefined;
  if (filters.categorySlug) {
    const rows = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, filters.categorySlug));
    categoryIds = rows.map((row) => row.id);
    if (!categoryIds.length) return [];
    conditions.push(inArray(items.categoryId, categoryIds));
  }
  const orderBy =
    filters.sort === "popular"
      ? desc(items.downloadCount)
      : filters.sort === "updated"
        ? desc(items.updatedAt)
        : filters.sort === "name"
          ? asc(items.name)
          : desc(items.publishedAt);
  const query = db
    .select()
    .from(items)
    .where(and(...conditions))
    .orderBy(orderBy, desc(items.id));
  if (filters.limit) query.limit(Math.min(Math.max(filters.limit, 1), 100));
  if (filters.offset) query.offset(Math.max(filters.offset, 0));
  return query;
}

export const getItemBySlug = cache(async function getItemBySlug(slug: string, includeUnpublished = false): Promise<Item | null> {
  const conditions: SQL[] = [eq(items.slug, slug), eq(items.deletionStatus, "active")];
  if (!includeUnpublished) conditions.push(eq(items.isPublished, true));
  const [row] = await db.select().from(items).where(and(...conditions)).limit(1);
  return row ?? null;
});

/** Fetch the bounded sets needed by the homepage in one database round-trip. */
export async function getHomeItems(): Promise<Item[]> {
  const visible = sql`is_published = true AND deletion_status = 'active'`;
  return db.select().from(items).where(and(
    eq(items.isPublished, true),
    eq(items.deletionStatus, "active"),
    sql`${items.id} IN (
      SELECT id FROM (SELECT id FROM items WHERE ${visible} AND kind = 'app' AND is_featured = true ORDER BY published_at DESC NULLS LAST, id DESC LIMIT 8) featured_apps
      UNION ALL SELECT id FROM (SELECT id FROM items WHERE ${visible} AND kind = 'game' AND is_featured = true ORDER BY published_at DESC NULLS LAST, id DESC LIMIT 8) featured_games
      UNION ALL SELECT id FROM (SELECT id FROM items WHERE ${visible} AND kind = 'app' AND is_trending = true ORDER BY published_at DESC NULLS LAST, id DESC LIMIT 8) trending_apps
      UNION ALL SELECT id FROM (SELECT id FROM items WHERE ${visible} ORDER BY updated_at DESC, id DESC LIMIT 8) latest
      UNION ALL SELECT id FROM (SELECT id FROM items WHERE ${visible} AND kind = 'app' ORDER BY download_count DESC, id DESC LIMIT 8) popular_apps
      UNION ALL SELECT id FROM (SELECT id FROM items WHERE ${visible} AND kind = 'game' ORDER BY download_count DESC, id DESC LIMIT 8) popular_games
      UNION ALL SELECT id FROM (SELECT id FROM items WHERE ${visible} ORDER BY published_at DESC NULLS LAST, id DESC LIMIT 8) recently_added
      UNION ALL SELECT id FROM (SELECT id FROM items WHERE ${visible} ORDER BY download_count DESC, id DESC LIMIT 4) recommended
    )`,
  ));
}

export async function getItemById(id: number): Promise<Item | null> {
  const [row] = await db.select().from(items).where(eq(items.id, id)).limit(1);
  return row ?? null;
}

export async function getAdminItems(kind?: string): Promise<Item[]> {
  const conditions: SQL[] = [];
  if (kind && kind !== "all") conditions.push(eq(items.kind, kind));
  return db
    .select()
    .from(items)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(items.updatedAt));
}

export async function getVersions(itemId: number, includeDeleted = false): Promise<VersionRow[]> {
  const conditions: SQL[] = [eq(versions.itemId, itemId)];
  if (!includeDeleted) conditions.push(eq(versions.isDeleted, false));
  return db.select().from(versions).where(and(...conditions)).orderBy(desc(versions.createdAt));
}

export async function getCurrentVersion(itemId: number): Promise<VersionRow | null> {
  const [row] = await db
    .select()
    .from(versions)
    .where(
      and(
        eq(versions.itemId, itemId),
        eq(versions.isCurrent, true),
        eq(versions.isDeleted, false),
      ),
    )
    .orderBy(desc(versions.createdAt))
    .limit(1);
  if (row) return row;
  const [fallback] = await db
    .select()
    .from(versions)
    .where(and(eq(versions.itemId, itemId), eq(versions.isDeleted, false)))
    .orderBy(desc(versions.createdAt))
    .limit(1);
  return fallback ?? null;
}

export interface BannerWithItem extends Banner {
  item: Item | null;
}

export async function getActiveBanners(): Promise<BannerWithItem[]> {
  const rows = await db
    .select({ banner: banners, item: items })
    .from(banners)
    .leftJoin(items, eq(banners.itemId, items.id))
    .where(
      and(
        eq(banners.isActive, true),
        eq(items.isPublished, true),
        eq(items.deletionStatus, "active"),
      ),
    )
    .orderBy(desc(banners.isPinned), desc(banners.priority), desc(banners.createdAt));
  return rows.map((row) => ({ ...row.banner, item: row.item }));
}

export async function getActiveNotifications() {
  return db.select({ id: notifications.id, title: notifications.title, body: notifications.body })
    .from(notifications).where(eq(notifications.isActive, true)).orderBy(desc(notifications.createdAt)).limit(3);
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const [row] = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return row ?? null;
}

export async function getCategoryById(id: number | null): Promise<Category | null> {
  if (!id) return null;
  const [row] = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  return row ?? null;
}

export async function getRelatedItems(item: Item, limit = 6): Promise<Item[]> {
  const conditions: SQL[] = [
    eq(items.isPublished, true),
    eq(items.deletionStatus, "active"),
    sql`${items.id} <> ${item.id}`,
  ];
  if (item.categoryId) conditions.push(eq(items.categoryId, item.categoryId));
  else conditions.push(eq(items.kind, item.kind));
  return db
    .select()
    .from(items)
    .where(and(...conditions))
    .orderBy(desc(items.downloadCount))
    .limit(limit);
}

export async function getApprovedRating(itemId: number): Promise<{ average: number; total: number } | null> {
  const ratings = await db.execute(sql`
    select count(*)::int as total, coalesce(avg(rating),0)::float as average
    from reviews where item_id = ${itemId} and status = 'approved'
  `);
  const result = ratings.rows[0] as { total: number; average: number } | undefined;
  return result && result.total > 0 ? { total: result.total, average: result.average } : null;
}

export async function getStats() {
  const [itemStats] = await db
    .select({
      total: count(),
      published: sql<number>`count(*) filter (where ${items.isPublished} = true)::int`,
      downloads: sql<number>`coalesce(sum(${items.downloadCount}),0)::int`,
    })
    .from(items);
  const [eventStats] = await db
    .select({ total: count() })
    .from(downloadEvents)
    .where(eq(downloadEvents.eventType, "initiated"));
  return {
    items: itemStats?.total ?? 0,
    published: itemStats?.published ?? 0,
    downloads: itemStats?.downloads ?? 0,
    events: eventStats?.total ?? 0,
  };
}

export async function audit(action: string, details: Record<string, unknown> = {}, actor = "owner") {
  await db.insert(adminLogs).values({ action, details, actor });
}
