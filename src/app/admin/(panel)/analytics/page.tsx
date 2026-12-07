import { ADMIN_TITLES, AdminSectionRouter } from "@/components/admin-section-router";

export const dynamic = "force-dynamic";
export const metadata = { title: ADMIN_TITLES.analytics, robots: { index: false, follow: false } };

export default function AdminAnalyticsPage() {
  return <AdminSectionRouter section="analytics" />;
}
