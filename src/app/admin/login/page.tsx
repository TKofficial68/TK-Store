import { AdminLoginForm } from "@/components/admin-login-form";

export const metadata = { title: "Owner login", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  return <AdminLoginForm />;
}
