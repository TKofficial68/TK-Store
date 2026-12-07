import { Sparkles, Inbox } from "lucide-react";

export function EmptyState({
  title,
  description,
  compact = false,
}: {
  title: string;
  description: string;
  compact?: boolean;
}) {
  return (
    <div className={`empty-state ${compact ? "compact" : ""}`}>
      <div className="empty-orb"><Inbox size={compact ? 24 : 34} /><Sparkles className="empty-spark" size={18} /></div>
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}
