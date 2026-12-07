import { ForgotPasswordForm } from "@/components/forgot-password-form";

export const metadata = { title: "Password recovery", robots: { index: false } };

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
