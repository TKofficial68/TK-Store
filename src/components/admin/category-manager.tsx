"use client";

import { StoreColorPicker } from "@/components/store-color-picker";
import { StoreSelect } from "@/components/store-select";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, Plus } from "lucide-react";
import { useStore } from "@/components/providers";
import type { Category } from "@/db/schema";

const empty = { name: "", nameBn: "", slug: "", description: "", icon: "Layers", color: "#10B981", kind: "both", sortOrder: "0" };

export function CategoryManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const { notify } = useStore();
  const [form, setForm] = useState<Record<string, string>>(empty);
  const [editingId, setEditingId] = useState<number | null>(null);

  const set = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const save = async () => {
    if (!form.name.trim()) { notify("Name is required", "error"); return; }
    const response = await fetch(editingId ? `/api/admin/categories/${editingId}` : "/api/admin/categories", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = (await response.json()) as { error?: string };
    notify(response.ok ? "Category saved" : data.error || "Save failed", response.ok ? "success" : "error");
    if (response.ok) { setForm(empty); setEditingId(null); router.refresh(); }
  };

  const remove = async (id: number) => {
    const response = await fetch(`/api/admin/categories/${id}`, { method: "DELETE" });
    const data = (await response.json()) as { error?: string };
    notify(response.ok ? "Category deleted" : data.error || "Delete failed", response.ok ? "success" : "error");
    if (response.ok) router.refresh();
  };

  return (
    <div>
      <section className="admin-card">
        <h2>{editingId ? "Edit category" : "Add category"}</h2>
        <div className="form-grid">
          <div className="form-field"><label>Name</label><input value={form.name} onChange={(event) => set("name", event.target.value)} /></div>
          <div className="form-field"><label>Bengali name</label><input value={form.nameBn} onChange={(event) => set("nameBn", event.target.value)} /></div>
          <div className="form-field"><label>Slug</label><input value={form.slug} onChange={(event) => set("slug", event.target.value)} /></div>
          <div className="form-field"><label>Applies to</label><StoreSelect aria-label="Applies to" value={form.kind} onChange={(event) => set("kind", event.target.value)}><option value="both">Both</option><option value="app">Apps</option><option value="game">Games</option></StoreSelect></div>
          <div className="form-field"><label>Icon name</label><input value={form.icon} onChange={(event) => set("icon", event.target.value)} /></div>
          <div className="form-field"><label>Color</label><div className="store-color-control"><StoreColorPicker label="Category color" value={form.color} onChange={(value) => set("color", value)} /><input aria-label="Category color value" value={form.color} onChange={(event) => set("color", event.target.value)} /></div></div>
          <div className="form-field"><label>Sort order</label><input type="number" value={form.sortOrder} onChange={(event) => set("sortOrder", event.target.value)} /></div>
          <div className="form-field full"><label>Description</label><input value={form.description} onChange={(event) => set("description", event.target.value)} /></div>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
          <button className="primary-button" onClick={save}><Plus size={14} /> Save category</button>
          {editingId ? <button className="secondary-button" onClick={() => { setEditingId(null); setForm(empty); }}>Cancel</button> : null}
        </div>
      </section>
      <section className="admin-card">
        <h2>Categories ({categories.length})</h2>
        <table className="admin-table">
          <thead><tr><th>Name</th><th>Slug</th><th>Scope</th><th>Order</th><th>Actions</th></tr></thead>
          <tbody>
            {categories.map((category) => (
              <tr key={category.id}>
                <td><strong>{category.name}</strong></td><td>{category.slug}</td><td>{category.kind}</td><td>{category.sortOrder}</td>
                <td><div className="row-actions">
                  <button className="tiny-button" onClick={() => { setEditingId(category.id); setForm({ ...category, sortOrder: String(category.sortOrder), categoryId: String(category.id) } as unknown as Record<string, string>); }}><Pencil size={11} /> Edit</button>
                  <button className="tiny-button danger" onClick={() => remove(category.id)}><Trash2 size={11} /> Delete</button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
