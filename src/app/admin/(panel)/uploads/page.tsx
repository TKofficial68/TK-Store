import { ADMIN_TITLES, AdminSectionRouter } from "@/components/admin-section-router";

export const dynamic = "force-dynamic";
export const metadata = { title: ADMIN_TITLES.uploads, robots: { index: false, follow: false } };

export default function AdminUploadsPage() {
  return <AdminSectionRouter section="uploads" />;
}
