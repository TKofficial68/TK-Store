import { PagedCatalog, type CatalogSearchParams } from "@/components/paged-catalog";
export const dynamic = "force-dynamic";
export const metadata = { title: "Apps" };
export default async function Page({ searchParams }: { searchParams: Promise<CatalogSearchParams> }) {
  return <PagedCatalog params={await searchParams} kind="app" mode="apps" title="Free apps" subtitle="Hand-picked apps, always free to download." />;
}
