import { ADMIN_TITLES, AdminSectionRouter } from "@/components/admin-section-router";

export const dynamic = "force-dynamic";
export const metadata = { title: ADMIN_TITLES.apps, robots: { index: false, follow: false } };

export default function AdminAppsPage() {
  return <AdminSectionRouter section="apps" />;
}
