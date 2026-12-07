import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="page-container">
      <div className="empty-state">
        <div className="empty-orb"><Compass size={30} /></div>
        <h3>Page not found</h3>
        <p>The page you requested does not exist or the item is no longer published.</p>
        <Link href="/" className="primary-button" style={{ marginTop: 18 }}>Back to home</Link>
      </div>
    </div>
  );
}
