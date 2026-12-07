import { ADMIN_TITLES, AdminSectionRouter } from "@/components/admin-section-router";

export const dynamic = "force-dynamic";
export const metadata = { title: ADMIN_TITLES.backup, robots: { index: false, follow: false } };

export default function AdminBackupPage() {
  return <AdminSectionRouter section="backup" />;
}
