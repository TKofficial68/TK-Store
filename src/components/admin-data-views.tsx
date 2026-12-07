"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Trash2, Download, Upload, Bell } from "lucide-react";
import { useStore } from "@/components/providers";
import { formatDate } from "@/lib/utils";

export interface MessageRow {
  id: number;
  name?: string | null;
  email?: string | null;
  message?: string | null;
  comment?: string | null;
  rating?: number | null;
  status?: string | null;
  title?: string | null;
  body?: string | null;
  isActive?: boolean | null;
  createdAt: Date | string;
}

export function MessageManager({ collection, rows }: { collection: "reviews" | "requests"; rows: MessageRow[] }) {
  const router = useRouter();
  const { notify } = useStore();
  const patch = async (id: number, status: string) => {
    const response = await fetch(`/api/admin/messages/${collection}/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }),
    });
    notify(response.ok ? "Status updated" : "Update failed", response.ok ? "success" : "error");
    if (response.ok) router.refresh();
  };
  const remove = async (id: number) => {
    const response = await fetch(`/api/admin/messages/${collection}/${id}`, { method: "DELETE" });
    notify(response.ok ? "Deleted" : "Delete failed", response.ok ? "success" : "error");
    if (response.ok) router.refresh();
  };

  return (
    <section className="admin-card">
      <h2>{collection === "reviews" ? "Guest reviews" : "Guest requests"} ({rows.length})</h2>
      {rows.length ? (
        <table className="admin-table">
          <thead><tr><th>From</th><th>Content</th><th>Status</th><th>Date</th><th>Actions</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td><strong>{row.name || "Guest"}</strong><br /><small className="muted">{row.email || ""}</small></td>
                <td>
                  {collection === "reviews" ? <><span style={{ color: "#F59E0B" }}>{"★".repeat(row.rating || 0)}</span><br /></> : null}
                  <span style={{ fontSize: 11 }}>{row.comment || row.message}</span>
                </td>
                <td><span className={`status-pill ${row.status === "approved" || row.status === "resolved" ? "" : "off"}`}>{row.status}</span></td>
                <td>{formatDate(row.createdAt)}</td>
                <td><div className="row-actions">
                  {collection === "reviews" ? <button className="tiny-button" onClick={() => patch(row.id, "approved")}><Check size={11} /> Approve</button> : <button className="tiny-button" onClick={() => patch(row.id, "resolved")}><Check size={11} /> Resolve</button>}
                  <button className="tiny-button danger" onClick={() => remove(row.id)}><Trash2 size={11} /></button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : <p className="muted" style={{ fontSize: 12 }}>No records yet.</p>}
    </section>
  );
}

export function NotificationManager({ rows }: { rows: MessageRow[] }) {
  const router = useRouter();
  const { notify } = useStore();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const create = async (event: FormEvent) => {
    event.preventDefault();
    const response = await fetch("/api/admin/notifications", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, body }),
    });
    if (response.ok) { setTitle(""); setBody(""); notify("Notification published"); router.refresh(); }
    else notify("Could not publish", "error");
  };
  const toggle = async (row: MessageRow) => {
    const response = await fetch(`/api/admin/messages/notifications/${row.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !row.isActive }),
    });
    if (response.ok) router.refresh();
  };

  return (
    <div>
      <section className="admin-card">
        <h2><Bell size={15} /> Publish notification</h2>
        <form onSubmit={create} className="form-grid">
          <div className="form-field"><label>Title</label><input value={title} onChange={(event) => setTitle(event.target.value)} required /></div>
          <div className="form-field"><label>Message</label><input value={body} onChange={(event) => setBody(event.target.value)} /></div>
          <div className="form-field"><label>&nbsp;</label><button className="primary-button">Publish</button></div>
        </form>
      </section>
      <section className="admin-card">
        <h2>Notifications ({rows.length})</h2>
        {rows.length ? <table className="admin-table">
          <thead><tr><th>Title</th><th>Message</th><th>State</th><th>Date</th><th>Action</th></tr></thead>
          <tbody>{rows.map((row) => (
            <tr key={row.id}><td>{row.title}</td><td>{row.body}</td><td><span className={`status-pill ${row.isActive ? "" : "off"}`}>{row.isActive ? "active" : "hidden"}</span></td><td>{formatDate(row.createdAt)}</td><td><button className="tiny-button" onClick={() => toggle(row)}>Toggle</button></td></tr>
          ))}</tbody>
        </table> : <p className="muted" style={{ fontSize: 12 }}>No notifications published.</p>}
      </section>
    </div>
  );
}

export function AnalyticsView({ stats, events }: { stats: { items: number; published: number; downloads: number; events: number }; events: { eventType: string; count: number }[] }) {
  return (
    <div>
      <div className="admin-grid">
        {Object.entries(stats).map(([label, value]) => (
          <div className="stat-card" key={label}><span>{label}</span><strong>{value}</strong></div>
        ))}
      </div>
      <section className="admin-card" style={{ marginTop: 20 }}>
        <h2>Download event breakdown</h2>
        {events.length ? <table className="admin-table"><thead><tr><th>Event</th><th>Count</th></tr></thead><tbody>
          {events.map((event) => <tr key={event.eventType}><td>{event.eventType}</td><td>{event.count}</td></tr>)}
        </tbody></table> : <p className="muted" style={{ fontSize: 12 }}>No events recorded yet.</p>}
      </section>
    </div>
  );
}

export function DownloadsView({ events }: { events: { id: number; eventType: string; createdAt: Date | string; ip: string | null; itemName: string | null }[] }) {
  return (
    <section className="admin-card">
      <h2>Recorded download events ({events.length})</h2>
      <p className="muted" style={{ fontSize: 12 }}>Initiated events are written before a transfer starts. Completed events are only written when the browser confirms receipt.</p>
      {events.length ? <div style={{ overflowX: "auto" }}><table className="admin-table">
        <thead><tr><th>Item</th><th>Event</th><th>IP</th><th>Time</th></tr></thead>
        <tbody>{events.map((event) => <tr key={event.id}><td>{event.itemName || "—"}</td><td><span className="status-pill">{event.eventType}</span></td><td>{event.ip || "—"}</td><td>{formatDate(event.createdAt)}</td></tr>)}</tbody>
      </table></div> : <p className="muted" style={{ fontSize: 12 }}>No download events yet.</p>}
    </section>
  );
}

export function LogsView({ rows }: { rows: { id: number; action: string; details: unknown; actor: string; createdAt: Date | string }[] }) {
  return (
    <section className="admin-card">
      <h2>Activity logs</h2>
      {rows.length ? <div style={{ overflowX: "auto" }}><table className="admin-table">
        <thead><tr><th>Action</th><th>Actor</th><th>Details</th><th>Time</th></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id}><td><strong>{row.action}</strong></td><td>{row.actor}</td><td><code style={{ fontSize: 9 }}>{JSON.stringify(row.details).slice(0, 180)}</code></td><td>{formatDate(row.createdAt)}</td></tr>)}</tbody>
      </table></div> : <p className="muted" style={{ fontSize: 12 }}>No admin actions logged yet.</p>}
    </section>
  );
}

export function DeletionJobsView({ jobs }: { jobs: { id: number; itemName: string; status: string; error: string | null; createdAt: Date | string }[] }) {
  const router = useRouter();
  const { notify } = useStore();
  const [busy, setBusy] = useState<number | null>(null);
  const retry = async (id: number) => {
    setBusy(id);
    const response = await fetch(`/api/admin/deletion-jobs/${id}/retry`, { method: "POST" });
    const data = (await response.json()) as { ok?: boolean; error?: string };
    setBusy(null);
    const success = response.ok && data.ok === true;
    notify(success ? "Deletion job completed" : data.error || "Retry did not complete", success ? "success" : "error");
    router.refresh();
  };
  return (
    <section className="admin-card">
      <h2>Deletion jobs</h2>
      <p className="muted" style={{ fontSize: 12 }}>Partial failures keep the job record so storage cleanup can be retried safely.</p>
      {jobs.length ? <table className="admin-table">
        <thead><tr><th>Item</th><th>Status</th><th>Error</th><th>Created</th><th>Action</th></tr></thead>
        <tbody>{jobs.map((job) => (
          <tr key={job.id}><td>{job.itemName}</td><td><span className={`status-pill ${job.status === "completed" ? "" : "off"}`}>{job.status}</span></td><td>{job.error || "—"}</td><td>{formatDate(job.createdAt)}</td><td>{job.status !== "completed" ? <button className="tiny-button" disabled={busy === job.id} onClick={() => retry(job.id)}>Retry</button> : "—"}</td></tr>
        ))}</tbody>
      </table> : <p className="muted" style={{ fontSize: 12 }}>No deletion jobs.</p>}
    </section>
  );
}

export function BackupManager() {
  const { notify } = useStore();
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const exportBackup = async () => {
    const response = await fetch("/api/admin/backup");
    if (!response.ok) { notify("Export failed", "error"); return; }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `tk-store-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    notify("Backup exported");
  };

  const importBackup = async (file: File) => {
    setBusy(true);
    try {
      const text = await file.text();
      const response = await fetch("/api/admin/backup", {
        method: "POST", headers: { "Content-Type": "application/json", "X-TK-Restore-Confirm": "RESTORE" }, body: text,
      });
      const data = (await response.json()) as { error?: string; restored?: number };
      notify(response.ok ? `Restored ${data.restored} records` : data.error || "Restore failed", response.ok ? "success" : "error");
    } catch {
      notify("Could not read backup file", "error");
    }
    setBusy(false);
  };

  return (
    <div>
      <section className="admin-card">
        <h2><Download size={16} /> Export snapshot</h2>
        <p className="muted" style={{ fontSize: 12 }}>Downloads a private JSON snapshot of catalog, settings, reviews, requests, notifications, download events and audit records. External and legacy binary files are not included.</p>
        <button className="primary-button" onClick={exportBackup}>Export JSON</button>
      </section>
      <section className="admin-card">
        <h2><Upload size={16} /> Restore snapshot</h2>
        <p className="muted" style={{ fontSize: 12 }}>Existing records with matching IDs can be overwritten. Unmatched records are not deleted. Restore is transactional.</p>
        <label style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12, fontSize: 12 }}><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} /> I understand this can overwrite existing data.</label>
        <label className="secondary-button" style={{ display: "inline-flex", opacity: confirmed ? 1 : 0.5 }}>
          <Upload size={15} /> {busy ? "Restoring…" : "Choose backup file"}
          <input type="file" accept="application/json" disabled={!confirmed || busy} style={{ display: "none" }} onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void importBackup(file);
          }} />
        </label>
      </section>
    </div>
  );
}
