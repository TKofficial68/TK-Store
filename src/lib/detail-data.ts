import { notFound } from "next/navigation";
import {
  getApprovedRating,
  getCategoryById,
  getItemBySlug,
  getRelatedItems,
  getVersions,
} from "@/lib/data";

export async function loadDetail(slug: string, kind?: string) {
  const item = await getItemBySlug(slug);
  if (!item || (kind && item.kind !== kind)) notFound();
  const [category, versions, related, rating] = await Promise.all([
    getCategoryById(item.categoryId),
    getVersions(item.id),
    getRelatedItems(item),
    getApprovedRating(item.id),
  ]);
  return { item, category, versions, related, rating };
}
