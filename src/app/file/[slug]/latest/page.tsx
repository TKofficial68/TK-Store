import type { Metadata } from "next";
import { DetailView } from "@/components/detail-view";
import { getItemBySlug } from "@/lib/data";
import { loadDetail } from "@/lib/detail-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = await getItemBySlug(slug);
  return { title: item?.name || "File", alternates: { canonical: `/file/${slug}/latest` } };
}

export default async function FileLatestPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await loadDetail(slug, "file");
  return <DetailView {...data} />;
}
