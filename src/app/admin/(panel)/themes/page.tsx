import { ADMIN_TITLES, AdminSectionRouter } from "@/components/admin-section-router";

export const dynamic = "force-dynamic";
export const metadata = { title: ADMIN_TITLES.themes, robots: { index: false, follow: false } };

export default function AdminThemesPage() {
  return <AdminSectionRouter section="themes" />;
}
