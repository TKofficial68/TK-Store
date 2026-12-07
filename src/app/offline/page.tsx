import { WifiOff } from "lucide-react";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <div className="page-container">
      <div className="empty-state">
        <div className="empty-orb"><WifiOff size={30} /></div>
        <h3>You are offline</h3>
        <p>Saved pages are available. Reconnect to browse the latest items or start a download.</p>
      </div>
    </div>
  );
}
