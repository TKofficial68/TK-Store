import { PagedCatalog, type CatalogSearchParams } from "@/components/paged-catalog";
export const dynamic = "force-dynamic";
export const metadata = { title: "Search" };
export default async function SearchPage({ searchParams }: { searchParams: Promise<CatalogSearchParams> }) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 200) : "";
  return <PagedCatalog params={params} mode="search" title={q ? `Results for “${q}”` : "Search TK Store"} subtitle="Search across names, descriptions, developers and package names." />;
}
