import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DetailView } from "@/components/detail-view";
import { loadDetail } from "@/lib/detail-data";
import { getVersions } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string; version: string }> }): Promise<Metadata> {
  const { slug, version } = await params;
  return { title: `Download version ${version}`, alternates: { canonical: `/download/${slug}/${version}` } };
}

export default async function VersionDownloadPage({ params }: { params: Promise<{ slug: string; version: string }> }) {
  const { slug, version } = await params;
  const data = await loadDetail(slug);
  const allVersions = await getVersions(data.item.id, true);
  const decoded = decodeURIComponent(version).replace(/^v/, "");
  const selected = allVersions.find((entry) => entry.version === decoded && !entry.isDeleted);
  if (!selected) notFound();
  return <DetailView {...data} forcedVersionId={selected.id} />;
}
