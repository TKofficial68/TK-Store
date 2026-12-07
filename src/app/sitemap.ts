import type { MetadataRoute } from "next";
import { db } from "@/db";
import { items } from "@/db/schema";
import { getCategories } from "@/lib/data";
import { and, desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const [catalog, categories] = await Promise.all([
    db.select({ slug: items.slug, kind: items.kind, updatedAt: items.updatedAt }).from(items)
      .where(and(eq(items.isPublished, true), eq(items.deletionStatus, "active"))).orderBy(desc(items.updatedAt)).limit(49000),
    getCategories(),
  ]);
  const routes = ["", "/apps", "/games", "/downloads", "/categories", "/search", "/support", "/about", "/privacy", "/terms"];
  return [
    ...routes.map((route) => ({ url: `${base}${route}`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: route ? 0.6 : 1 })),
    ...categories.slice(0, 900).map((category) => ({ url: `${base}/category/${category.slug}`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.6 })),
    ...catalog.map((item) => ({ url: `${base}${item.kind === "game" ? `/game/${item.slug}` : item.kind === "file" ? `/file/${item.slug}/latest` : `/app/${item.slug}`}`, lastModified: item.updatedAt, changeFrequency: "weekly" as const, priority: 0.8 })),
  ];
}
