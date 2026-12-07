"use client";

import { StoreSelect } from "@/components/store-select";
import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Trash2, Link2 } from "lucide-react";
import { useStore } from "@/components/providers";
import { UploadField } from "@/components/admin/upload-field";
import { formatBytes, formatDate } from "@/lib/utils";
import type { Item, VersionRow } from "@/db/schema";

export function VersionManager({ items, initialItemId, initialVersions }: { items: Item[]; initialItemId?: number; initialVersions: VersionRow[] }) {
  const router = useRouter();
  const { notify } = useStore();
  const [itemId, setItemId] = useState(initialItemId || items[0]?.id || 0);
  const selectedId = useRef(initialItemId || items[0]?.id || 0);
  const [versions, setVersions] = useState(initialVersions);
  const [version, setVersion] = useState("");
  const [kind, setKind] = useState("apk");
  const [mode, setMode] = useState<"replace" | "history">("replace");
  const [externalUrl, setExternalUrl] = useState("");
  const [provider, setProvider] = useState("");
  const [fileSizeBytes, setFileSizeBytes] = useState("");
  const [isCurrent, setIsCurrent] = useState(true);
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [warning, setWarning] = useState("");
  const selectedItem = items.find((item) => item.id === itemId);

  const load = useCallback(async (id: number) => {
    if (!id) return;
    try {
      const response = await fetch(`/api/admin/versions?itemId=${id}`);
      if (response.ok) {
        const rows = (await response.json()) as VersionRow[];
        if (selectedId.current === id) setVersions(rows);
      } else notify("Could not load versions", "error");
    } catch { notify("Network error while loading versions", "error"); }
  }, [notify]);

  const save = async () => {
    if (!itemId || !version.trim() || !externalUrl.trim() || !provider.trim()) { notify("Select an item and provide version, URL and provider", "error"); return; }
    setBusy(true); setWarning("");
    try {
      const response = await fetch("/api/admin/versions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, version, kind, mode, externalUrl, label, hostingProvider: provider, fileSizeBytes: fileSizeBytes || 0, isCurrent }),
      });
      const data = (await response.json()) as { error?: string; cleanupPending?: boolean; cleanupError?: string };
      if (!response.ok && response.status !== 207) { notify(data.error || "Version save failed", "error"); return; }
      if (data.cleanupPending) setWarning(`Version activated, but legacy cleanup is pending: ${data.cleanupError}`);
      else notify(isCurrent ? "Version saved and activated" : "Additional file saved");
      setVersion(""); setExternalUrl(""); setLabel(""); setFileSizeBytes("");
      await load(itemId); router.refresh();
    } catch { notify("Network error while saving the version", "error"); }
    finally { setBusy(false); }
  };

  const activate = async (id: number) => {
    try {
      const response = await fetch(`/api/admin/versions/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isCurrent: true }) });
      const data = (await response.json()) as { error?: string };
      notify(response.ok ? "Version activated" : data.error || "Could not activate", response.ok ? "success" : "error");
      await load(itemId); router.refresh();
    } catch { notify("Network error", "error"); }
  };

  const remove = async (id: number) => {
    try {
      const response = await fetch(`/api/admin/versions/${id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };
      notify(response.ok ? "Version removed. External files remain at their host." : data.error || "Deletion failed", response.ok ? "success" : "error");
      await load(itemId); router.refresh();
    } catch { notify("Network error", "error"); }
  };

  return (
    <div>
      <section className="admin-card">
        <h2>Add or replace an external version</h2>
        <p className="muted" style={{ fontSize: 12 }}>Files remain on your external host; Firebase Storage and binary uploads are not used. Only direct HTTPS links from allowed domains can be verified.</p>
        <div className="form-grid">
          <div className="form-field full"><label>Item</label><StoreSelect aria-label="Item" value={itemId} onChange={(event) => { const nextId = Number(event.target.value); selectedId.current = nextId; setItemId(nextId); void load(nextId); setIsCurrent(items.find((item) => item.id === nextId)?.kind === "file" || !["obb", "data"].includes(kind)); }}>{items.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.kind})</option>)}</StoreSelect></div>
          <div className="form-field"><label>File version *</label><input value={version} onChange={(event) => setVersion(event.target.value)} placeholder="2.1.0" /></div>
          <div className="form-field"><label>File type</label><StoreSelect aria-label="File kind" value={kind} onChange={(event) => { const value = event.target.value; setKind(value); setIsCurrent(selectedItem?.kind === "file" || !["obb", "data"].includes(value)); }}><option value="apk">APK</option><option value="xapk">XAPK</option><option value="apkm">APKM</option><option value="zip">ZIP</option><option value="obb">OBB</option><option value="data">Additional data</option></StoreSelect></div>
          <div className="form-field"><label>Replacement mode</label><StoreSelect aria-label="Replacement mode" value={mode} onChange={(event) => setMode(event.target.value as typeof mode)}><option value="replace">Replace existing metadata</option><option value="history">Keep version history</option></StoreSelect></div>
          <div className="form-field"><label>Hosting provider *</label><input value={provider} onChange={(event) => setProvider(event.target.value)} placeholder="e.g. GitHub Releases" maxLength={100} /></div>
          <div className="form-field"><label>File size in bytes (optional; checked against host)</label><input type="number" min="0" value={fileSizeBytes} onChange={(event) => setFileSizeBytes(event.target.value)} placeholder="Automatically detected" /></div>
          <div className="form-field"><label>Display label</label><input value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Stable release" /></div>
          <div className="form-field full"><UploadField label={`${kind.toUpperCase()} download URL`} purpose={kind === "obb" ? "obb" : ["zip", "xapk", "apkm"].includes(kind) ? "zip" : kind === "data" ? "other" : selectedItem?.kind === "game" ? "gameApk" : "apk"} value={externalUrl} onChange={setExternalUrl} /></div>
          <div className="form-field full"><label>Or enter the HTTPS URL directly (verified on save)</label><input value={externalUrl} onChange={(event) => setExternalUrl(event.target.value)} placeholder="https://..." /></div>
          <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center" }}><input type="checkbox" checked={isCurrent} onChange={(event) => setIsCurrent(event.target.checked)} disabled={selectedItem?.kind !== "file" && ["obb", "data"].includes(kind)} /> Make this the current download</label>
        </div>
        {warning ? <p className="login-error">{warning}</p> : null}
        <button className="primary-button" style={{ marginTop: 15 }} onClick={save} disabled={busy || !items.length}><Link2 size={15} /> {busy ? "Verifying…" : "Save version"}</button>
      </section>
      <section className="admin-card">
        <h2>Versions for this item</h2>
        {versions.length ? <div style={{ overflowX: "auto" }}><table className="admin-table">
          <thead><tr><th>Version</th><th>Kind</th><th>Size</th><th>Host</th><th>Created</th><th>Actions</th></tr></thead>
          <tbody>{versions.map((row) => <tr key={row.id}>
            <td><strong>v{row.version}</strong> {row.isCurrent ? <span className="status-pill">current</span> : null} {row.isDeleted ? <span className="status-pill off">removed</span> : null}</td>
            <td>{row.kind.toUpperCase()}</td><td>{formatBytes(row.fileSizeBytes)}</td><td>{row.hostingProvider || (row.storagePath ? "Legacy local" : "—")}</td><td>{formatDate(row.createdAt)}</td>
            <td><div className="row-actions">{!row.isCurrent && !row.isDeleted ? <button className="tiny-button" onClick={() => activate(row.id)}><Check size={11} /> Activate</button> : null}<button className="tiny-button danger" onClick={() => remove(row.id)}><Trash2 size={11} /> Remove</button></div></td>
          </tr>)}</tbody>
        </table></div> : <p className="muted" style={{ fontSize: 12 }}>No versions linked for this item.</p>}
      </section>
    </div>
  );
}
