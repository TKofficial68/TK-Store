import { FileText } from "lucide-react";

export const metadata = { title: "Terms", description: "TK Store terms of use." };

export default function TermsPage() {
  return (
    <div className="page-container static-page">
      <header className="page-heading">
        <div><span className="eyebrow">USAGE</span><h1>Terms of use</h1></div>
        <div className="heading-mark"><FileText size={32} /></div>
      </header>
      <div className="admin-card">
        <p>All downloads on TK Store are provided free of charge by TK Official. You may use files for personal purposes in accordance with the license supplied by their original developers.</p>
        <p>Do not use this website to distribute malware, infringe intellectual property, or attempt to interfere with its operation. The owner may remove any item at any time.</p>
        <p>Files are provided &ldquo;as is&rdquo;. Check the displayed SHA-256 hash where available. TK Store does not claim affiliation with third-party brands unless explicitly stated.</p>
      </div>
    </div>
  );
}
