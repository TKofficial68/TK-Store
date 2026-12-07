import type { Metadata } from "next";
import { DetailView } from "@/components/detail-view";
import { getItemBySlug } from "@/lib/data";
import { loadDetail } from "@/lib/detail-data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = await getItemBySlug(slug);
  return { title: item ? `Download ${item.name}` : "Download", alternates: { canonical: `/download/${slug}` } };
}

export default async function DownloadPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await loadDetail(slug);
  return <DetailView {...data} />;
}
