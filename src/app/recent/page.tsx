import { getCategories } from "@/lib/data";
import { CatalogView } from "@/components/catalog-view";
export const dynamic = "force-dynamic";
export const metadata = { title: "Recently viewed" };
export default async function RecentPage() {
  return <CatalogView items={[]} categories={await getCategories()} mode="recent" title="Recently viewed" />;
}
