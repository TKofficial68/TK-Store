import type { Metadata } from "next";
import { DetailView } from "@/components/detail-view";
import { getItemBySlug } from "@/lib/data";
import { loadDetail } from "@/lib/detail-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = await getItemBySlug(slug);
  if (!item) return { title: "Game not found" };
  return {
    title: item.name,
    description: item.shortDescription || item.description.slice(0, 160),
    alternates: { canonical: `/game/${item.slug}` },
    openGraph: { title: item.name, description: item.shortDescription, images: item.iconPath ? [item.iconPath] : undefined },
  };
}

export default async function GameDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await loadDetail(slug, "game");
  return <DetailView {...data} />;
}
