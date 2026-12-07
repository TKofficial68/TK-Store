import { ADMIN_TITLES, AdminSectionRouter } from "@/components/admin-section-router";

export const dynamic = "force-dynamic";
export const metadata = { title: ADMIN_TITLES.design, robots: { index: false, follow: false } };

export default function AdminDesignPage() {
  return <AdminSectionRouter section="design" />;
}
