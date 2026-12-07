"use client";

import { StoreSelect } from "@/components/store-select";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import { useStore } from "@/components/providers";
import type { SiteSettings } from "@/lib/settings";

type Field = { key: string; label: string; kind: "text" | "number" | "bool" | "select" | "json" | "textarea"; options?: string[] };
type Section = "design" | "animations" | "navigation" | "storage" | "security" | "website" | "faq" | "social" | "seo" | "language";

const fields: Record<Section, Field[]> = {
  design: [
    { key: "radius", label: "Card radius (px)", kind: "number" },
    { key: "cardStyle", label: "Card style", kind: "select", options: ["glass", "solid", "soft"] },
    { key: "iconStyle", label: "Icon style", kind: "select", options: ["3d", "flat", "soft"] },
    { key: "headerStyle", label: "Header style", kind: "select", options: ["glass", "solid"] },
    { key: "heroStyle", label: "Hero style", kind: "select", options: ["split", "centered"] },
    { key: "showGlow", label: "Show glow", kind: "bool" },
    { key: "showGrid", label: "Show decorative grid", kind: "bool" },
  ],
  animations: [
    { key: "pageTransitions", label: "Page transitions", kind: "bool" },
    { key: "cardHover", label: "Card hover motion", kind: "bool" },
    { key: "bannerSlider", label: "Auto banner rotation", kind: "bool" },
    { key: "reducedMotionRespect", label: "Respect reduced motion", kind: "bool" },
    { key: "logoEntrance", label: "Logo entrance", kind: "bool" },
    { key: "buttonPress", label: "Button press animation", kind: "bool" },
    { key: "sliderIntervalMs", label: "Slider interval (ms)", kind: "number" },
  ],
  navigation: [
    { key: "showHome", label: "Home link", kind: "bool" },
    { key: "showApps", label: "Apps link", kind: "bool" },
    { key: "showGames", label: "Games link", kind: "bool" },
    { key: "showDownloads", label: "Downloads link", kind: "bool" },
    { key: "showCategories", label: "Categories link", kind: "bool" },
    { key: "showWishlist", label: "Wishlist link", kind: "bool" },
    { key: "showRecent", label: "Recent link", kind: "bool" },
    { key: "showHistory", label: "History link", kind: "bool" },
    { key: "showSupport", label: "Support link", kind: "bool" },
    { key: "bottomNav", label: "Mobile bottom navigation", kind: "bool" },
  ],
  storage: [
    { key: "apkMaxMb", label: "APK maximum (MB)", kind: "number" },
    { key: "gameApkMaxMb", label: "Game APK maximum (MB)", kind: "number" },
    { key: "obbMaxMb", label: "OBB maximum (MB)", kind: "number" },
    { key: "zipMaxMb", label: "ZIP maximum (MB)", kind: "number" },
    { key: "imageMaxMb", label: "Image maximum (MB)", kind: "number" },
    { key: "screenshotMaxMb", label: "Screenshot maximum (MB)", kind: "number" },
    { key: "bannerMaxMb", label: "Banner maximum (MB)", kind: "number" },
    { key: "otherMaxMb", label: "Other file maximum (MB)", kind: "number" },
  ],
  security: [
    { key: "allowedDomains", label: "Allowed HTTPS import domains (comma separated)", kind: "text" },

  ],
  website: [
    { key: "siteName", label: "Site name", kind: "text" },
    { key: "tagline", label: "Tagline (English)", kind: "text" },
    { key: "taglineBn", label: "Tagline (Bengali)", kind: "text" },
    { key: "description", label: "Description", kind: "textarea" },
    { key: "supportEmail", label: "Support email", kind: "text" },
    { key: "faq", label: "FAQ entries (JSON array)", kind: "json" },
  ],
  faq: [{ key: "faq", label: "FAQ entries (JSON array of question/answer)", kind: "json" }],
  social: [
    { key: "website", label: "Official website", kind: "text" },
    { key: "facebook", label: "Facebook URL", kind: "text" },
    { key: "youtube", label: "YouTube URL", kind: "text" },
    { key: "telegram", label: "Telegram URL", kind: "text" },
  ],
  seo: [
    { key: "seoTitle", label: "SEO title", kind: "text" },
    { key: "seoDescription", label: "SEO description", kind: "textarea" },
    { key: "description", label: "Site description", kind: "textarea" },
  ],
  language: [
    { key: "tagline", label: "Tagline (English)", kind: "text" },
    { key: "taglineBn", label: "Tagline (Bengali)", kind: "text" },
    { key: "siteName", label: "Store name", kind: "text" },
  ],
};

function storageKey(section: Section) {
  return section === "faq" || section === "social" || section === "seo" || section === "language" ? "website" : section;
}

export function ConfigEditor({ section, settings }: { section: Section; settings: SiteSettings }) {
  const router = useRouter();
  const { notify } = useStore();
  const key = storageKey(section);
  const source = settings[key] as unknown as Record<string, unknown>;
  const [values, setValues] = useState<Record<string, unknown>>(
    Object.fromEntries(fields[section].map((field) => [field.key, typeof source[field.key] === "object" ? JSON.stringify(source[field.key], null, 2) : source[field.key]])),
  );
  const [busy, setBusy] = useState(false);

  const save = async () => {
    const payload: Record<string, unknown> = { ...(key === "website" ? settings.website : source) };
    for (const field of fields[section]) {
      const raw = values[field.key];
      if (field.kind === "number") payload[field.key] = Number(raw) || 0;
      else if (field.kind === "bool") payload[field.key] = Boolean(raw);
      else if (field.kind === "json") {
        try { payload[field.key] = JSON.parse(String(raw)); }
        catch { notify(`${field.label} must be valid JSON`, "error"); return; }
      } else payload[field.key] = String(raw ?? "");
    }
    setBusy(true);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, value: payload }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Save failed");
      notify("Settings saved");
      router.refresh();
    } catch (error) { notify(error instanceof Error ? error.message : "Save failed", "error"); }
    finally { setBusy(false); }
  };

  return (
    <div>
      <section className="admin-card">
        <h2>{section.charAt(0).toUpperCase() + section.slice(1)} settings</h2>
        <p className="muted" style={{ fontSize: 12 }}>{section === "security" ? "HTTPS, public DNS and the allowlist are required for all external imports. Malware scanning is not currently configured." : "Changes are saved to the server and applied where supported in the storefront."}</p>
        <div className="form-grid" style={{ marginTop: 18 }}>
          {fields[section].map((field) => (
            <div className={`form-field ${["textarea", "json"].includes(field.kind) ? "full" : ""}`} key={field.key}>
              <label>{field.label}</label>
              {field.kind === "bool" ? (
                <StoreSelect aria-label={field.label} value={String(Boolean(values[field.key]))} onChange={(event) => setValues((v) => ({ ...v, [field.key]: event.target.value === "true" }))}>
                  <option value="true">Enabled</option><option value="false">Disabled</option>
                </StoreSelect>
              ) : field.kind === "select" ? (
                <StoreSelect aria-label={field.label} value={String(values[field.key] ?? "")} onChange={(event) => setValues((v) => ({ ...v, [field.key]: event.target.value }))}>
                  {field.options?.map((option) => <option key={option} value={option}>{option}</option>)}
                </StoreSelect>
              ) : field.kind === "textarea" || field.kind === "json" ? (
                <textarea value={String(values[field.key] ?? "")} onChange={(event) => setValues((v) => ({ ...v, [field.key]: event.target.value }))} />
              ) : (
                <input type={field.kind === "number" ? "number" : "text"} value={String(values[field.key] ?? "")} onChange={(event) => setValues((v) => ({ ...v, [field.key]: event.target.value }))} />
              )}
            </div>
          ))}
        </div>
        <button className="primary-button" style={{ marginTop: 16 }} onClick={save} disabled={busy}><Save size={15} /> {busy ? "Saving…" : "Save changes"}</button>
      </section>
    </div>
  );
}
