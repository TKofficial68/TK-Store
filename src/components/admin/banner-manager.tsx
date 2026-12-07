"use client";

import { StoreSelect } from "@/components/store-select";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Plus, Pin, PinOff } from "lucide-react";
import { useStore } from "@/components/providers";
import { UploadField } from "@/components/admin/upload-field";
import type { Banner, Item } from "@/db/schema";

const empty = { title: "", subtitle: "", itemId: "", imagePath: "", priority: "0", isActive: "true", isPinned: "false" };

export function BannerManager({ banners, items }: { banners: Banner[]; items: Item[] }) {
  const router = useRouter();
  const { notify } = useStore();
  const [form, setForm] = useState<Record<string, string>>(empty);
  const [editingId, setEditingId] = useState<number | null>(null);
  const set = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const save = async () => {
    if (!form.title.trim()) { notify("Title is required", "error"); return; }
    const payload = { ...form, isActive: form.isActive === "true", isPinned: form.isPinned === "true" };
    const response = await fetch(editingId ? `/api/admin/banners/${editingId}` : "/api/admin/banners", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await response.json()) as { error?: string };
    notify(response.ok ? "Banner saved" : data.error || "Save failed", response.ok ? "success" : "error");
    if (response.ok) { setForm(empty); setEditingId(null); router.refresh(); }
  };

  const patch = async (id: number, body: Record<string, unknown>) => {
    const response = await fetch(`/api/admin/banners/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    notify(response.ok ? "Banner updated" : "Update failed", response.ok ? "success" : "error");
    if (response.ok) router.refresh();
  };

  const remove = async (id: number) => {
    const response = await fetch(`/api/admin/banners/${id}`, { method: "DELETE" });
    notify(response.ok ? "Banner deleted" : "Delete failed", response.ok ? "success" : "error");
    if (response.ok) router.refresh();
  };

  return (
    <div>
      <section className="admin-card">
        <h2>{editingId ? "Edit banner" : "New promotional banner"}</h2>
        <div className="form-grid">
          <div className="form-field"><label>Title</label><input value={form.title} onChange={(event) => set("title", event.target.value)} /></div>
          <div className="form-field"><label>Linked published item</label><StoreSelect aria-label="Linked published item" value={form.itemId} onChange={(event) => set("itemId", event.target.value)}><option value="">None</option>{items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</StoreSelect></div>
          <div className="form-field full"><label>Subtitle</label><input value={form.subtitle} onChange={(event) => set("subtitle", event.target.value)} /></div>
          <div className="form-field"><label>Priority (higher first)</label><input type="number" value={form.priority} onChange={(event) => set("priority", event.target.value)} /></div>
          <div className="form-field"><label>Active</label><StoreSelect aria-label="Active" value={form.isActive} onChange={(event) => set("isActive", event.target.value)}><option value="true">Yes</option><option value="false">No</option></StoreSelect></div>
          <div className="form-field"><label>Pinned</label><StoreSelect aria-label="Pinned" value={form.isPinned} onChange={(event) => set("isPinned", event.target.value)}><option value="false">No</option><option value="true">Yes</option></StoreSelect></div>
          <div className="form-field full"><UploadField label="Banner image" purpose="banner" value={form.imagePath} onChange={(path) => set("imagePath", path)} /></div>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <button className="primary-button" onClick={save}><Plus size={14} /> Save banner</button>
          {editingId ? <button className="secondary-button" onClick={() => { setEditingId(null); setForm(empty); }}>Cancel</button> : null}
        </div>
      </section>
      <section className="admin-card">
        <h2>Banners ({banners.length})</h2>
        {banners.length ? (
          <table className="admin-table">
            <thead><tr><th>Title</th><th>Item</th><th>Priority</th><th>State</th><th>Actions</th></tr></thead>
            <tbody>
              {banners.map((banner) => (
                <tr key={banner.id}>
                  <td><strong>{banner.title}</strong></td>
                  <td>{items.find((item) => item.id === banner.itemId)?.name || "—"}</td>
                  <td>{banner.priority}</td>
                  <td><span className={`status-pill ${banner.isActive ? "" : "off"}`}>{banner.isActive ? "active" : "hidden"}</span></td>
                  <td><div className="row-actions">
                    <button className="tiny-button" onClick={() => patch(banner.id, { isPinned: !banner.isPinned })}>{banner.isPinned ? <PinOff size={11} /> : <Pin size={11} />}</button>
                    <button className="tiny-button" onClick={() => patch(banner.id, { isActive: !banner.isActive })}>Toggle</button>
                    <button className="tiny-button" onClick={() => { setEditingId(banner.id); setForm({ ...banner, isActive: String(banner.isActive), isPinned: String(banner.isPinned), priority: String(banner.priority) } as unknown as Record<string, string>); }}><Pencil size={11} /></button>
                    <button className="tiny-button danger" onClick={() => remove(banner.id)}><Trash2 size={11} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="muted" style={{ fontSize: 12 }}>No banners yet. Published items with active banners appear on the homepage automatically.</p>}
      </section>
    </div>
  );
}
