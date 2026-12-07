import { LifeBuoy } from "lucide-react";
import { SupportForm } from "@/components/support-form";
import { FaqAccordion } from "@/components/faq-accordion";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Support", description: "Contact TK Store support." };

export default async function SupportPage() {
  const settings = await getSettings();
  const faq = Array.isArray(settings.website.faq) ? settings.website.faq.filter((entry) => typeof entry?.question === "string" && typeof entry?.answer === "string") : [];
  return (
    <div className="page-container static-page">
      <header className="page-heading">
        <div><span className="eyebrow">WE ARE HERE</span><h1>How can we help?</h1><p>Send a message to the store owner. Requests are stored in the admin panel.</p></div>
        <div className="heading-mark"><LifeBuoy size={32} /></div>
      </header>
      <div className="admin-card">
        <h2>Direct email</h2>
        <p><a href={`mailto:${settings.website.supportEmail}`} style={{ color: "var(--primary)" }}>{settings.website.supportEmail}</a></p>
      </div>
      <SupportForm />
      <FaqAccordion entries={faq} />
    </div>
  );
}
