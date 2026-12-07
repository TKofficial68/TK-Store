import Link from "next/link";
import { ArrowUpRight, Download, Layers3, PackageCheck, ScrollText } from "lucide-react";
import { getStats } from "@/lib/data";
import { listDeletionJobs, listUploadJobs } from "@/lib/dashboard-data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin dashboard", robots: { index: false } };

export default async function AdminDashboardPage() {
  const [stats, jobs, uploads] = await Promise.all([getStats(), listDeletionJobs(), listUploadJobs()]);
  const cards = [
    { label: "Total items", value: stats.items, icon: Layers3, href: "/admin/apps" },
    { label: "Published", value: stats.published, icon: PackageCheck, href: "/admin/games" },
    { label: "Download initiations", value: stats.downloads, icon: Download, href: "/admin/downloads" },
    { label: "Recorded events", value: stats.events, icon: ScrollText, href: "/admin/analytics" },
  ];
  return (
    <div>
      <div className="admin-banner">
        <h2>TK Store control center</h2>
        <p>Publish content, manage versions, configure design and review real activity. All changes are persisted server-side.</p>
      </div>
      <div className="admin-grid">
        {cards.map((card) => (
          <Link key={card.label} href={card.href} className="stat-card">
            <card.icon size={18} color="var(--primary)" />
            <span>{card.label}</span>
            <strong>{card.value}</strong>
          </Link>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 18, marginTop: 20 }}>
        <section className="admin-card">
          <h2>Recent uploads</h2>
          {uploads.length ? (
            <table className="admin-table">
              <thead><tr><th>File</th><th>Size</th><th>Status</th></tr></thead>
              <tbody>
                {uploads.slice(0, 8).map((upload) => (
                  <tr key={upload.id}><td>{upload.originalName}</td><td>{(upload.sizeBytes / 1024 / 1024).toFixed(1)} MB</td><td><span className="status-pill">{upload.status}</span></td></tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted" style={{ fontSize: 12 }}>No uploads recorded yet. Use the upload manager to add files.</p>}
        </section>
        <section className="admin-card">
          <h2>Deletion jobs</h2>
          {jobs.length ? (
            <table className="admin-table">
              <thead><tr><th>Item</th><th>Status</th><th>Owner action</th></tr></thead>
              <tbody>
                {jobs.slice(0, 8).map((job) => (
                  <tr key={job.id}><td>{job.itemName}</td><td><span className={`status-pill ${job.status !== "completed" ? "off" : ""}`}>{job.status}</span></td><td><Link href="/admin/logs" className="section-link">View <ArrowUpRight size={12} /></Link></td></tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted" style={{ fontSize: 12 }}>No deletion jobs.</p>}
        </section>
      </div>
    </div>
  );
}
