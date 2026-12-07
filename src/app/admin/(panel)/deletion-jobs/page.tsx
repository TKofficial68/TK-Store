import { ADMIN_TITLES, AdminSectionRouter } from "@/components/admin-section-router";

export const dynamic = "force-dynamic";
export const metadata = { title: ADMIN_TITLES["deletion-jobs"], robots: { index: false, follow: false } };

export default function AdminDeletionJobsPage() {
  return <AdminSectionRouter section="deletion-jobs" />;
}
