import { getCategories } from "@/lib/data";
import { CatalogView } from "@/components/catalog-view";
export const dynamic = "force-dynamic";
export const metadata = { title: "Download history" };
export default async function HistoryPage() {
  return <CatalogView items={[]} categories={await getCategories()} mode="history" title="Download history" />;
}
