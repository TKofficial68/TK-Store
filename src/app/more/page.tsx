import { UserRound } from "lucide-react";
import { MoreMenuLinks } from "@/components/app-shell";
import { GuestMoreControls } from "@/components/guest-more-controls";
import { DeveloperCard } from "@/components/developer-card";

export const metadata = { title: "Profile & more" };

export default function MorePage() {
  return (
    <div className="page-container">
      <header className="page-heading">
        <div>
          <span className="eyebrow">GUEST SPACE</span>
          <h1>Profile &amp; more</h1>
          <p>No account or sign-in needed. Your preferences stay in this browser.</p>
        </div>
        <div className="heading-mark"><UserRound size={32} /></div>
      </header>
      <DeveloperCard variant="profile" />
      <GuestMoreControls />
      <MoreMenuLinks />
    </div>
  );
}
