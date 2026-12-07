import { ADMIN_TITLES, AdminSectionRouter } from "@/components/admin-section-router";

export const dynamic = "force-dynamic";
export const metadata = { title: ADMIN_TITLES.banners, robots: { index: false, follow: false } };

export default function AdminBannersPage() {
  return <AdminSectionRouter section="banners" />;
}
