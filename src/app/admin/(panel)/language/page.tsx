import { ADMIN_TITLES, AdminSectionRouter } from "@/components/admin-section-router";

export const dynamic = "force-dynamic";
export const metadata = { title: ADMIN_TITLES.language, robots: { index: false, follow: false } };

export default function AdminLanguagePage() {
  return <AdminSectionRouter section="language" />;
}
