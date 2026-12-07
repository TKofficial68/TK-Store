import { notFound } from "next/navigation";
import { db } from "@/db";
import { adminLogs, banners, downloadEvents, items, notifications, requests, reviews } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { getAdminItems, getCategories, getStats, getVersions } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import { listDeletionJobs } from "@/lib/delete-item";
import { ItemManager } from "@/components/admin/item-manager";
import { VersionManager } from "@/components/admin/version-manager";
import { CategoryManager } from "@/components/admin/category-manager";
import { BannerManager } from "@/components/admin/banner-manager";
import { ThemeManager } from "@/components/admin/theme-manager";
import { ConfigEditor } from "@/components/admin/config-editor";
import { AnalyticsView, BackupManager, DeletionJobsView, DownloadsView, LogsView, MessageManager, NotificationManager } from "@/components/admin-data-views";

type SectionKey =
  | "apps" | "games" | "uploads" | "versions" | "categories" | "banners" | "themes" | "design"
  | "animations" | "navigation" | "storage" | "analytics" | "security" | "backup" | "settings"
  | "logs" | "downloads" | "reviews" | "requests" | "notifications" | "language" | "seo"
  | "faq" | "social" | "deletion-jobs";

export const ADMIN_TITLES: Record<SectionKey, string> = {
  apps: "App manager", games: "Game manager", uploads: "Digital file manager", versions: "Version manager",
  categories: "Category manager", banners: "Banner manager", themes: "Theme manager", design: "Design manager",
  animations: "Animation manager", navigation: "Navigation manager", storage: "Storage limits",
  analytics: "Analytics", security: "Security", backup: "Backup & restore", settings: "Website settings",
  logs: "Activity logs", downloads: "Download manager", reviews: "Review manager", requests: "Request manager",
  notifications: "Notification manager", language: "Language manager", seo: "SEO manager",
  faq: "FAQ manager", social: "Social links manager", "deletion-jobs": "Deletion jobs",
};

export async function AdminSectionRouter({ section }: { section: SectionKey }) {
  const settings = await getSettings();

  if (section === "apps" || section === "games" || section === "uploads") {
    const kind = section === "apps" ? "app" : section === "games" ? "game" : "file";
    const [list, categories] = await Promise.all([getAdminItems(kind), getCategories()]);
    return <ItemManager kind={kind as "app" | "game" | "file"} items={list} categories={categories} />;
  }
  if (section === "versions") {
    const allItems = await getAdminItems();
    const versions = allItems[0] ? await getVersions(allItems[0].id, true) : [];
    return <VersionManager items={allItems} initialItemId={allItems[0]?.id} initialVersions={versions} />;
  }
  if (section === "categories") return <CategoryManager categories={await getCategories()} />;
  if (section === "banners") {
    const [allBanners, allItems] = await Promise.all([db.select().from(banners).orderBy(desc(banners.priority)), getAdminItems()]);
    return <BannerManager banners={allBanners} items={allItems} />;
  }
  if (section === "themes") return <ThemeManager settings={settings} />;
  if (["design", "animations", "navigation", "storage", "security", "website", "faq", "social", "seo", "language"].includes(section)) {
    return <ConfigEditor section={section as "design" | "animations" | "navigation" | "storage" | "security" | "website" | "faq" | "social" | "seo" | "language"} settings={settings} />;
  }
  if (section === "settings") return <ConfigEditor section="website" settings={settings} />;
  if (section === "analytics") {
    const [stats, breakdown] = await Promise.all([
      getStats(),
      db.select({ eventType: downloadEvents.eventType, count: sql<number>`count(*)::int` }).from(downloadEvents).groupBy(downloadEvents.eventType),
    ]);
    return <AnalyticsView stats={stats} events={breakdown} />;
  }
  if (section === "downloads") {
    const events = await db
      .select({ id: downloadEvents.id, eventType: downloadEvents.eventType, createdAt: downloadEvents.createdAt, ip: downloadEvents.ip, itemName: items.name })
      .from(downloadEvents)
      .leftJoin(items, eq(downloadEvents.itemId, items.id))
      .orderBy(desc(downloadEvents.createdAt))
      .limit(200);
    return <DownloadsView events={events} />;
  }
  if (section === "reviews") return <MessageManager collection="reviews" rows={await db.select().from(reviews).orderBy(desc(reviews.createdAt))} />;
  if (section === "requests") return <MessageManager collection="requests" rows={await db.select().from(requests).orderBy(desc(requests.createdAt))} />;
  if (section === "notifications") return <NotificationManager rows={await db.select().from(notifications).orderBy(desc(notifications.createdAt))} />;
  if (section === "backup") return <BackupManager />;
  if (section === "logs") return <LogsView rows={await db.select().from(adminLogs).orderBy(desc(adminLogs.createdAt)).limit(200)} />;
  if (section === "deletion-jobs") return <DeletionJobsView jobs={await listDeletionJobs()} />;
  return notFound();
}
