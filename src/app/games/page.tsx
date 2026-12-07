import { PagedCatalog, type CatalogSearchParams } from "@/components/paged-catalog";
export const dynamic = "force-dynamic";
export const metadata = { title: "Games" };
export default async function Page({ searchParams }: { searchParams: Promise<CatalogSearchParams> }) {
  return <PagedCatalog params={await searchParams} kind="game" mode="games" title="Free games" subtitle="Games, OBB and additional data files in one place." />;
}
