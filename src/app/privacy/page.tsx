import { ShieldCheck } from "lucide-react";

export const metadata = { title: "Privacy Policy", description: "TK Store privacy policy." };

export default function PrivacyPage() {
  return (
    <div className="page-container static-page">
      <header className="page-heading">
        <div><span className="eyebrow">YOUR DATA</span><h1>Privacy policy</h1></div>
        <div className="heading-mark"><ShieldCheck size={32} /></div>
      </header>
      <div className="admin-card">
        <h2>Guest browsing</h2>
        <p>TK Store does not require public registration or login. Theme, language, wishlist, recently viewed items and local download history are stored in your browser using localStorage.</p>
        <h2>Download records</h2>
        <p>When you start a download, the server records the item, version, time, IP address and user agent so the owner can measure real download activity. Opening a details page does not record a download.</p>
        <h2>Messages and reviews</h2>
        <p>Support requests and reviews you submit are stored for owner review. Please do not include sensitive personal information in a message.</p>
        <h2>Your choices</h2>
        <p>You can clear all locally stored preferences at any time by clearing this site&apos;s data in your browser. This cannot be undone.</p>
      </div>
    </div>
  );
}
