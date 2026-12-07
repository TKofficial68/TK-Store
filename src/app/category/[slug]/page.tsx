import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategoryBySlug } from "@/lib/data";
import { PagedCatalog, type CatalogSearchParams } from "@/components/paged-catalog";
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  return { title: category?.name || "Category", description: category?.description || undefined, alternates: { canonical: `/category/${slug}` } };
}
export default async function CategoryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<CatalogSearchParams> }) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();
  return <PagedCatalog params={await searchParams} mode="all" title={category.name} subtitle={category.description || `Free items in ${category.name}.`} lockedCategory={slug} />;
}
