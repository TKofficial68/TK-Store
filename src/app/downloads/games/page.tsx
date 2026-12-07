import { PagedCatalog, type CatalogSearchParams } from "@/components/paged-catalog";
export const dynamic = "force-dynamic";
export const metadata = { title: "Game downloads" };
export default async function Page({ searchParams }: { searchParams: Promise<CatalogSearchParams> }) {
  return <PagedCatalog params={await searchParams} kind="game" mode="games" title="Game downloads" subtitle="APK, OBB and extra data — all free." />;
}
