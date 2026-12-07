import { ADMIN_TITLES, AdminSectionRouter } from "@/components/admin-section-router";

export const dynamic = "force-dynamic";
export const metadata = { title: ADMIN_TITLES.reviews, robots: { index: false, follow: false } };

export default function AdminReviewsPage() {
  return <AdminSectionRouter section="reviews" />;
}
