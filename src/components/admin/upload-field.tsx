"use client";

import { useState } from "react";
import { Link2, CheckCircle2, AlertCircle } from "lucide-react";

export function UploadField({ label, purpose, value, onChange }: { label: string; purpose: string; value: string; onChange: (path: string) => void }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const verifyUrl = async () => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/import-url", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url, purpose }),
      });
      const data = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !data.url) throw new Error(data.error || "URL verification failed");
      onChange(data.url);
      setUrl("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="form-field">
      <label>{label}</label>
      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
        <input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://host.example/file" aria-label={`${label} external URL`} disabled={busy} />
        <button type="button" className="tiny-button" onClick={verifyUrl} disabled={busy || !url.trim()}><Link2 size={12} /> {busy ? "Checking…" : "Verify & link"}</button>
        {value ? <button type="button" className="tiny-button" onClick={() => onChange("")}>Clear</button> : null}
      </div>
      {error ? <span className="login-error" role="alert"><AlertCircle size={12} /> {error}</span> : null}
      {value ? <span className="status-pill" title={value}><CheckCircle2 size={10} /> {/^https:\/\//i.test(value) ? "External link" : "Existing local asset (legacy)"}</span> : null}
      {value ? <code style={{ fontSize: 9, color: "var(--muted)", wordBreak: "break-all" }}>{value}</code> : null}
      <small className="muted">HTTPS direct link from an allowed hosting domain. The file stays on its external host.</small>
    </div>
  );
}
