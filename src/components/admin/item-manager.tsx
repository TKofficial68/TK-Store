"use client";

import { StoreSelect } from "@/components/store-select";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Plus, UploadCloud } from "lucide-react";
import { useStore } from "@/components/providers";
import { UploadField } from "@/components/admin/upload-field";
import { formatBytes, formatDate } from "@/lib/utils";
import type { Category, Item } from "@/db/schema";

const emptyForm: Record<string, string> = {
  name: "", nameBn: "", slug: "", shortDescription: "", description: "", categoryId: "",
  developer: "TK Official", version: "1.0.0", packageName: "", iconPath: "", bannerPath: "",
  screenshotPaths: "", galleryPaths: "", requirements: "", whatsNew: "", permissions: "",
  fileHash: "", officialWebsite: "", androidCompatibility: "", releaseDate: "", installInstructions: "",
};

export function ItemManager({ kind, items, categories }: { kind: "app" | "game" | "file"; items: Item[]; categories: Category[] }) {
  const router = useRouter();
  const { notify } = useStore();
  const [form, setForm] = useState<Record<string, string>>({ ...emptyForm, kind });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [published, setPublished] = useState(false);
  const [featured, setFeatured] = useState(false);
  const [trending, setTrending] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Item | null>(null);
  const [confirmText, setConfirmText] = useState("");
  const [deleteError, setDeleteError] = useState("");

  const set = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const edit = (item: Item) => {
    setEditingId(item.id);
    setForm({
      ...emptyForm,
      ...Object.fromEntries(
        Object.entries(item).map(([key, value]) => [
          key,
          Array.isArray(value) ? value.join("\n") : value === null || value === undefined ? "" : String(value),
        ]),
      ),
      kind: item.kind,
      screenshotPaths: (item.screenshotPaths || []).join("\n"),
      galleryPaths: (item.galleryPaths || []).join("\n"),
    });
    setPublished(item.isPublished);
    setFeatured(item.isFeatured);
    setTrending(item.isTrending);
    setIsDemo(item.isDemo);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const reset = () => {
    setEditingId(null);
    setForm({ ...emptyForm, kind });
    setPublished(false);
    setFeatured(false);
    setTrending(false);
    setIsDemo(false);
  };

  const save = async () => {
    if (!form.name.trim() || !form.slug.trim()) {
      notify("Name and slug are required", "error");
      return;
    }
    setBusy(true);
    const payload = { ...form, isPublished: published, isFeatured: featured, isTrending: trending, isDemo };
    const response = await fetch(editingId ? `/api/admin/items/${editingId}` : "/api/admin/items", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await response.json()) as { error?: string };
    setBusy(false);
    if (!response.ok) { notify(data.error || "Save failed", "error"); return; }
    notify(editingId ? "Item updated" : "Item created");
    reset();
    router.refresh();
  };

  const confirmDelete = async () => {
    if (!deleteTarget || confirmText !== "DELETE") return;
    setBusy(true);
    setDeleteError("");
    const response = await fetch(`/api/admin/items/${deleteTarget.id}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirm: confirmText }),
    });
    const data = (await response.json()) as { ok?: boolean; error?: string; jobId?: number; deletedFiles?: number; sharedFilesRetained?: number };
    setBusy(false);
    if (!response.ok || data.ok === false) {
      setDeleteError(data.error || "Deletion did not complete. The job is kept for retry.");
      return;
    }
    notify(`Deleted ${deleteTarget.name}; ${data.deletedFiles ?? 0} legacy objects processed${data.sharedFilesRetained ? `, ${data.sharedFilesRetained} shared files retained` : ""}. External files remain at their host.`);
    setDeleteTarget(null);
    setConfirmText("");
    router.refresh();
  };

  return (
    <div>
      <div className="admin-banner">
        <h2>{kind === "app" ? "App manager" : kind === "game" ? "Game manager" : "Digital file manager"}</h2>
        <p>Demo entries are labeled and can be removed individually. <a href="#managed-items" className="section-link">Go to the item list ↓</a></p>
      </div>
      <section className="admin-card">
        <h2>{editingId ? `Editing item #${editingId}` : `Add a new ${kind}`}</h2>
        <div className="form-grid">
          <div className="form-field"><label>Name *</label><input value={form.name} onChange={(event) => set("name", event.target.value)} /></div>
          <div className="form-field"><label>Bengali name</label><input value={form.nameBn} onChange={(event) => set("nameBn", event.target.value)} /></div>
          <div className="form-field"><label>Slug *</label><input value={form.slug} onChange={(event) => set("slug", event.target.value)} placeholder="auto-generated" /></div>
          <div className="form-field"><label>Kind</label><StoreSelect aria-label="Kind" value={form.kind} onChange={(event) => set("kind", event.target.value)}><option value="app">App</option><option value="game">Game</option><option value="file">Digital file</option></StoreSelect></div>
          <div className="form-field"><label>Category</label><StoreSelect aria-label="Category" value={form.categoryId} onChange={(event) => set("categoryId", event.target.value)}><option value="">None</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</StoreSelect></div>
          <div className="form-field"><label>Developer</label><input value={form.developer} onChange={(event) => set("developer", event.target.value)} /></div>
          <div className="form-field"><label>Version</label><input value={form.version} onChange={(event) => set("version", event.target.value)} /></div>
          <div className="form-field"><label>Package name</label><input value={form.packageName} onChange={(event) => set("packageName", event.target.value)} /></div>
          <div className="form-field full"><label>Short description</label><input value={form.shortDescription} onChange={(event) => set("shortDescription", event.target.value)} /></div>
          <div className="form-field full"><label>Description</label><textarea value={form.description} onChange={(event) => set("description", event.target.value)} /></div>
          <div className="form-field full"><label>What&apos;s new</label><textarea value={form.whatsNew} onChange={(event) => set("whatsNew", event.target.value)} /></div>
          <div className="form-field full"><label>Requirements</label><textarea value={form.requirements} onChange={(event) => set("requirements", event.target.value)} /></div>
          <div className="form-field full"><label>Permissions</label><input value={form.permissions} onChange={(event) => set("permissions", event.target.value)} /></div>
          <div className="form-field full"><label>Installation instructions</label><textarea value={form.installInstructions} onChange={(event) => set("installInstructions", event.target.value)} /></div>
          <div className="form-field"><label>Android compatibility</label><input value={form.androidCompatibility} onChange={(event) => set("androidCompatibility", event.target.value)} /></div>
          <div className="form-field"><label>Release date</label><input value={form.releaseDate} onChange={(event) => set("releaseDate", event.target.value)} placeholder="2026-01-31" /></div>
          <div className="form-field"><label>Official website</label><input value={form.officialWebsite} onChange={(event) => set("officialWebsite", event.target.value)} /></div>
          <div className="form-field"><label>File hash (SHA-256)</label><input value={form.fileHash} onChange={(event) => set("fileHash", event.target.value)} /></div>
          <UploadField label="App icon / logo" purpose="image" value={form.iconPath} onChange={(path) => set("iconPath", path)} />
          <UploadField label="Promotional banner" purpose="banner" value={form.bannerPath} onChange={(path) => set("bannerPath", path)} />
          <div className="form-field full"><label>Screenshots (one path or URL per line)</label><textarea value={form.screenshotPaths} onChange={(event) => set("screenshotPaths", event.target.value)} /></div>
          <div className="form-field full"><UploadField label="Add screenshot" purpose="screenshot" value="" onChange={(path) => set("screenshotPaths", `${form.screenshotPaths}\n${path}`.trim())} /></div>
          <div className="form-field full"><label>Gallery paths (one per line)</label><textarea value={form.galleryPaths} onChange={(event) => set("galleryPaths", event.target.value)} /></div>
        </div>
        <div style={{ display: "flex", gap: 18, flexWrap: "wrap", margin: "16px 0" }}>
          <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}><input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} /> Published</label>
          <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}><input type="checkbox" checked={featured} onChange={(event) => setFeatured(event.target.checked)} /> Featured</label>
          <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}><input type="checkbox" checked={trending} onChange={(event) => setTrending(event.target.checked)} /> Trending</label>
          {editingId && isDemo ? <span className="demo-pill">Existing demo · preview only</span> : null}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="primary-button" onClick={save} disabled={busy}><UploadCloud size={15} /> {busy ? "Saving…" : editingId ? "Save changes" : `Create ${kind}`}</button>
          {editingId ? <button className="secondary-button" onClick={reset}>Cancel edit</button> : null}
        </div>
      </section>

      <section className="admin-card" id="managed-items">
        <h2>Managed {kind}s ({items.length})</h2>
        {items.length ? (
          <div style={{ overflowX: "auto" }}>
            <table className="admin-table">
              <thead><tr><th>Name</th><th>Slug</th><th>Version</th><th>Downloads</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong> {item.isDemo ? <span className="demo-pill">DEMO</span> : null}<br /><small className="muted">{formatBytes(item.fileSizeBytes)} · {formatDate(item.updatedAt)}</small></td>
                    <td><code style={{ fontSize: 10 }}>{item.slug}</code></td>
                    <td>{item.isDemo ? "Preview" : `v${item.version}`}</td>
                    <td>{item.downloadCount}</td>
                    <td><span className={`status-pill ${item.isPublished ? "" : "off"}`}>{item.isPublished ? "published" : item.deletionStatus}</span></td>
                    <td>
                      <div className="row-actions">
                        <button className="tiny-button" onClick={() => edit(item)}><Pencil size={11} /> Edit</button>
                        <button className="tiny-button danger" onClick={() => { setDeleteTarget(item); setConfirmText(""); setDeleteError(""); }}><Trash2 size={11} /> Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="muted" style={{ fontSize: 12 }}><Plus size={13} /> No {kind}s yet.</p>}
      </section>

      {deleteTarget ? (
        <div className="download-overlay">
          <div className="download-card" style={{ color: "var(--text)", background: "var(--surface)", borderColor: "var(--border)" }}>
            <h3>Delete {deleteTarget.name} permanently?</h3>
            <p style={{ color: "var(--muted)", fontSize: 12 }}>This removes the listing, version records and any legacy local files. Files hosted on external services must be deleted at their host. Type DELETE to confirm.</p>
            <input value={confirmText} onChange={(event) => setConfirmText(event.target.value)} placeholder="DELETE" style={{ width: "100%", padding: 11, borderRadius: 12, border: "1px solid var(--border)", background: "var(--background)" }} />
            {deleteError ? <p className="login-error">{deleteError}</p> : null}
            <div className="download-actions">
              <button onClick={confirmDelete} disabled={busy || confirmText !== "DELETE"} style={{ background: "#DC2626" }}>{busy ? "Deleting…" : "Delete permanently"}</button>
              <button onClick={() => setDeleteTarget(null)} style={{ color: "var(--text)" }}>Cancel</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
