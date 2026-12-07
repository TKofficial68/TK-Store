import { getActiveBanners, getActiveNotifications, getCategories, getHomeItems } from "@/lib/data";
import { HomeContent } from "@/components/home-content";
import type { Item } from "@/db/schema";

function byPublished(a: Item, b: Item) {
  return new Date(b.publishedAt ?? b.createdAt).getTime() - new Date(a.publishedAt ?? a.createdAt).getTime() || b.id - a.id;
}
function byUpdated(a: Item, b: Item) {
  return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime() || b.id - a.id;
}
function byPopular(a: Item, b: Item) {
  return b.downloadCount - a.downloadCount || b.id - a.id;
}

export async function HomeView() {
  const [banners, categories, items, announcements] = await Promise.all([getActiveBanners(), getCategories(), getHomeItems(), getActiveNotifications()]);
  const newest = [...items].sort(byPublished);
  const popular = [...items].sort(byPopular);
  const featuredApps = newest.filter((item) => item.kind === "app" && item.isFeatured).slice(0, 8);
  const trendingApps = newest.filter((item) => item.kind === "app" && item.isTrending).slice(0, 8);
  const featuredGames = newest.filter((item) => item.kind === "game" && item.isFeatured).slice(0, 8);
  const latest = [...items].sort(byUpdated).slice(0, 8);
  const popularApps = popular.filter((item) => item.kind === "app").slice(0, 8);
  const popularGames = popular.filter((item) => item.kind === "game").slice(0, 8);
  return <HomeContent banners={banners} categories={categories} featuredApps={featuredApps} trendingApps={trendingApps} featuredGames={featuredGames} latest={latest} popularApps={popularApps} popularGames={popularGames} recentlyAdded={newest.slice(0, 8)} recommended={popular.slice(0, 4)} announcements={announcements} />;
}
