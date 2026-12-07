import { getCategories, getPublishedItems } from "@/lib/data";
import { CatalogView } from "@/components/catalog-view";

export type CatalogSearchParams = { q?: string; page?: string; category?: string; sort?: string };
const PAGE_SIZE = 12;

export async function PagedCatalog({ params, kind = "all", mode = "all", title, subtitle, lockedCategory }: {
  params: CatalogSearchParams;
  kind?: "app" | "game" | "file" | "all";
  mode?: "all" | "apps" | "games" | "files" | "search";
  title: string;
  subtitle?: string;
  lockedCategory?: string;
}) {
  const requested = Number(params.page || 1);
  const page = Number.isSafeInteger(requested) && requested > 0 ? Math.min(requested, 10000) : 1;
  const sort = ["newest", "popular", "name"].includes(params.sort || "") ? params.sort as "newest" | "popular" | "name" : "newest";
  const category = lockedCategory || (typeof params.category === "string" ? params.category.slice(0, 100) : "");
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 200) : "";
  const [rows, categories] = await Promise.all([
    getPublishedItems({ kind, search: query, categorySlug: category || undefined, sort, limit: PAGE_SIZE + 1, offset: (page - 1) * PAGE_SIZE }),
    getCategories(kind),
  ]);
  return <CatalogView items={rows.slice(0, PAGE_SIZE)} categories={categories} mode={mode} title={title} subtitle={subtitle} searchQuery={query} pagination={{ page, hasNext: rows.length > PAGE_SIZE, category, sort, fixedCategory: Boolean(lockedCategory) }} />;
}
