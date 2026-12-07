import { PagedCatalog, type CatalogSearchParams } from "@/components/paged-catalog";
export const dynamic = "force-dynamic";
export const metadata = { title: "App downloads" };
export default async function Page({ searchParams }: { searchParams: Promise<CatalogSearchParams> }) {
  return <PagedCatalog params={await searchParams} kind="app" mode="apps" title="App downloads" subtitle="Direct, free app downloads." />;
}
