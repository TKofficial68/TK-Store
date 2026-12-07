import { PagedCatalog, type CatalogSearchParams } from "@/components/paged-catalog";
export const dynamic = "force-dynamic";
export const metadata = { title: "Downloads" };
export default async function Page({ searchParams }: { searchParams: Promise<CatalogSearchParams> }) {
  return <PagedCatalog params={await searchParams} kind="all" mode="all" title="All downloads" subtitle="Every published app, game and digital file." />;
}
