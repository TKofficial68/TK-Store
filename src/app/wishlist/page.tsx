import { getCategories } from "@/lib/data";
import { CatalogView } from "@/components/catalog-view";
export const dynamic = "force-dynamic";
export const metadata = { title: "Wishlist" };
export default async function WishlistPage() {
  return <CatalogView items={[]} categories={await getCategories()} mode="wishlist" title="Your wishlist" />;
}
