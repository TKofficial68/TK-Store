import { Sparkles } from "lucide-react";

export const metadata = { title: "About", description: "About TK Store." };

export default function AboutPage() {
  return (
    <div className="page-container static-page">
      <header className="page-heading">
        <div><span className="eyebrow">OUR STORY</span><h1>About TK Store</h1></div>
        <div className="heading-mark"><Sparkles size={32} /></div>
      </header>
      <div className="admin-card">
        <p>TK Store is an owner-curated destination for free apps, games and digital downloads. Every item is published by TK Official, and every download is free.</p>
        <p>There are no public accounts, no payments and no subscriptions. Guests can browse, search, save favorites locally, and download files directly.</p>
        <p>Preferences such as theme, language, wishlist, recently viewed items and download history are stored only in your browser. Clearing site data will remove them.</p>
      </div>
    </div>
  );
}
