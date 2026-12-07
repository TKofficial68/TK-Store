import { ADMIN_TITLES, AdminSectionRouter } from "@/components/admin-section-router";

export const dynamic = "force-dynamic";
export const metadata = { title: ADMIN_TITLES.versions, robots: { index: false, follow: false } };

export default function AdminVersionsPage() {
  return <AdminSectionRouter section="versions" />;
}
