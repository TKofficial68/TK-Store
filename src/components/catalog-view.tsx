"use client";

import { StoreSelect } from "@/components/store-select";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal, ChevronLeft, ChevronRight } from "lucide-react";
import { ItemCard } from "@/components/item-card";
import { EmptyState } from "@/components/empty-state";
import { useStore } from "@/components/providers";
import { t } from "@/lib/i18n";
import type { Category, Item } from "@/db/schema";

type Sort = "newest" | "popular" | "name";
type Mode = "all" | "apps" | "games" | "files" | "wishlist" | "recent" | "history" | "search";
type Pagination = { page: number; hasNext: boolean; category: string; sort: Sort; fixedCategory: boolean };

export function CatalogView({ items, categories, mode = "all", title, subtitle, searchQuery = "", pagination }: {
  items: Item[]; categories: Category[]; mode?: Mode; title: string; subtitle?: string; searchQuery?: string; pagination?: Pagination;
}) {
  const { locale, wishlist, recent, history } = useStore();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [localSort, setLocalSort] = useState<Sort>("newest");
  const [localCategory, setLocalCategory] = useState("all");
  const [savedItems, setSavedItems] = useState<Item[]>([]);
  const [savedStatus, setSavedStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [retry, setRetry] = useState(0);
  const localMode = mode === "wishlist" || mode === "recent" || mode === "history";
  const savedSlugs = mode === "wishlist" ? wishlist : mode === "recent" ? recent.map((entry) => entry.slug) : mode === "history" ? history.map((entry) => entry.slug) : [];
  const savedKey = JSON.stringify([...new Set(savedSlugs)]);
  const sort = pagination?.sort ?? localSort;
  const category = pagination ? pagination.category || "all" : localCategory;

  useEffect(() => {
    if (!localMode) return;
    const slugs = JSON.parse(savedKey) as string[];
    let active = true;
    const controller = new AbortController();
    queueMicrotask(() => { if (active) { setSavedStatus(slugs.length ? "loading" : "ready"); if (!slugs.length) setSavedItems([]); } });
    if (slugs.length) {
      const batches: string[][] = [];
      for (let index = 0; index < slugs.length; index += 100) batches.push(slugs.slice(index, index + 100));
      Promise.all(batches.map(async (batch) => {
        const response = await fetch("/api/catalog/saved", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slugs: batch }), signal: controller.signal });
        if (!response.ok) throw new Error("Could not load saved items");
        return response.json() as Promise<Item[]>;
      })).then((rows) => { if (active) { setSavedItems(rows.flat()); setSavedStatus("ready"); } })
        .catch(() => { if (active && !controller.signal.aborted) setSavedStatus("error"); });
    }
    return () => { active = false; controller.abort(); };
  }, [localMode, savedKey, retry]);

  const filtered = useMemo(() => {
    if (pagination) return items;
    let result = localMode ? [...savedItems] : [...items];
    if (mode === "wishlist") result = result.filter((item) => wishlist.includes(item.slug));
    if (mode === "recent" || mode === "history") {
      const entries = mode === "recent" ? recent : history;
      const order = new Map<string, number>();
      entries.forEach((entry, index) => { if (!order.has(entry.slug)) order.set(entry.slug, index); });
      result = result.filter((item) => order.has(item.slug)).sort((a, b) => (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0));
    }
    if (category !== "all") result = result.filter((item) => item.categoryId === Number(category));
    if (sort === "popular") result.sort((a, b) => b.downloadCount - a.downloadCount);
    if (sort === "name") result.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "newest" && mode !== "recent" && mode !== "history") result.sort((a, b) => new Date(b.publishedAt ?? b.createdAt).getTime() - new Date(a.publishedAt ?? a.createdAt).getTime());
    return result;
  }, [pagination, items, localMode, savedItems, mode, wishlist, recent, history, category, sort]);

  const navigate = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) value ? next.set(key, value) : next.delete(key);
    const query = next.toString();
    router.push(`${pathname}${query ? `?${query}` : ""}`);
  };
  const changeCategory = (entry?: Category) => {
    if (!pagination) { setLocalCategory(entry ? String(entry.id) : "all"); return; }
    if (pagination.fixedCategory) { router.push(entry ? `/category/${entry.slug}` : "/categories"); return; }
    navigate({ category: entry?.slug || null, page: null });
  };
  const changeSort = (value: Sort) => pagination ? navigate({ sort: value === "newest" ? null : value, page: null }) : setLocalSort(value);
  const categoryMap = new Map(categories.map((entry) => [entry.id, locale === "bn" && entry.nameBn ? entry.nameBn : entry.name]));
  const note = mode === "wishlist" ? t(locale, "wishlistNote") : mode === "history" ? t(locale, "historyNote") : mode === "recent" ? `${t(locale, "recent")} · ${t(locale, "localDataNote")}` : subtitle;

  return (
    <div className="page-container">
      <header className="page-heading"><div><span className="eyebrow">TK STORE · {searchQuery ? `“${searchQuery}”` : t(locale, "free")}</span><h1>{title}</h1>{note ? <p>{note}</p> : null}</div><div className="heading-mark"><Search size={32} /></div></header>
      <div className="catalog-toolbar">
        <div className="chip-row">
          <button className={`chip ${category === "all" ? "active" : ""}`} onClick={() => changeCategory()} aria-pressed={category === "all"}>{t(locale, "categories")}</button>
          {categories.map((entry) => {
            const active = pagination ? category === entry.slug : category === String(entry.id);
            return <button key={entry.id} className={`chip ${active ? "active" : ""}`} onClick={() => changeCategory(entry)} aria-pressed={active}>{locale === "bn" && entry.nameBn ? entry.nameBn : entry.name}</button>;
          })}
        </div>
        <StoreSelect compact icon={<SlidersHorizontal size={15} />} value={sort} onChange={(event) => changeSort(event.target.value as Sort)} aria-label={locale === "bn" ? "সাজানোর ধরন" : "Sort items"}>
          <option value="newest">{locale === "bn" ? "সর্বশেষ" : "Newest"}</option><option value="popular">{locale === "bn" ? "সবচেয়ে বেশি ডাউনলোড" : "Most downloaded"}</option><option value="name">{locale === "bn" ? "নাম" : "Name"}</option>
        </StoreSelect>
      </div>
      <p className="result-count">{filtered.length} {t(locale, "perPage")}{pagination ? ` · ${locale === "bn" ? "পৃষ্ঠা" : "Page"} ${pagination.page}` : ""}</p>
      {localMode && (savedStatus === "loading" || savedStatus === "idle") && savedSlugs.length ? <div className="section-empty" role="status">{t(locale, "loading")}</div>
        : localMode && savedStatus === "error" ? <div className="section-empty" role="alert">{locale === "bn" ? "সংরক্ষিত আইটেম লোড করা যায়নি।" : "Could not load saved items."} <button className="tiny-button" onClick={() => setRetry((value) => value + 1)}>{t(locale, "retry")}</button></div>
          : filtered.length ? <div className="item-grid">{filtered.map((item) => <ItemCard key={item.id} item={item} categoryName={categoryMap.get(item.categoryId ?? -1)} />)}</div>
            : <EmptyState title={t(locale, "emptyTitle")} description={t(locale, "emptyText")} />}
      {pagination && (pagination.page > 1 || pagination.hasNext) ? (
        <nav className="catalog-pagination" aria-label="Pagination">
          <button className="secondary-button" disabled={pagination.page <= 1} onClick={() => navigate({ page: pagination.page === 2 ? null : String(pagination.page - 1) })}><ChevronLeft size={15} /> {locale === "bn" ? "আগের" : "Previous"}</button>
          <span>{locale === "bn" ? "পৃষ্ঠা" : "Page"} {pagination.page}</span>
          <button className="secondary-button" disabled={!pagination.hasNext} onClick={() => navigate({ page: String(pagination.page + 1) })}>{locale === "bn" ? "পরের" : "Next"} <ChevronRight size={15} /></button>
        </nav>
      ) : null}
      <div className="catalog-footer-links"><Link href="/apps">{t(locale, "apps")}</Link><Link href="/games">{t(locale, "games")}</Link><Link href="/categories">{t(locale, "categories")}</Link><Link href="/recent">{t(locale, "recent")}</Link><Link href="/history">{t(locale, "history")}</Link></div>
    </div>
  );
}
