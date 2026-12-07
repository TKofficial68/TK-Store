"use client";

import { StoreColorPicker } from "@/components/store-color-picker";
import { StoreSelect } from "@/components/store-select";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Save, Eye } from "lucide-react";
import { useStore } from "@/components/providers";
import { DEFAULT_THEMES, THEME_NAMES, type ThemeConfig, type ThemeName } from "@/lib/theme";
import type { SiteSettings } from "@/lib/settings";

const COLOR_FIELDS: { key: keyof ThemeConfig; label: string }[] = [
  { key: "primary", label: "Primary color" },
  { key: "secondary", label: "Secondary color" },
  { key: "background", label: "Background" },
  { key: "surface", label: "Surface" },
  { key: "card", label: "Card color" },
  { key: "text", label: "Text color" },
  { key: "muted", label: "Muted text" },
  { key: "border", label: "Border" },
  { key: "shadow", label: "Shadow" },
  { key: "glow", label: "Glow" },
  { key: "gradient", label: "Gradient" },
];

export function ThemeManager({ settings }: { settings: SiteSettings }) {
  const router = useRouter();
  const { notify } = useStore();
  const [themes, setThemes] = useState(settings.theme);
  const [active, setActive] = useState<ThemeName>(settings.activeTheme);
  const [editing, setEditing] = useState<ThemeName>(settings.activeTheme);
  const [busy, setBusy] = useState(false);
  const current = themes[editing];

  const update = (key: keyof ThemeConfig, value: string) => {
    setThemes((all) => ({ ...all, [editing]: { ...all[editing], [key]: value } }));
  };
  const updateTypo = (key: keyof ThemeConfig["typography"], value: string) => {
    setThemes((all) => ({ ...all, [editing]: { ...all[editing], typography: { ...all[editing].typography, [key]: value } } }));
  };

  const save = async () => {
    setBusy(true);
    try {
      const themeResponse = await fetch("/api/admin/settings", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: "theme", value: themes }),
      });
      if (!themeResponse.ok) {
        const data = (await themeResponse.json()) as { error?: string };
        throw new Error(data.error || "Theme save failed.");
      }
      const activeResponse = await fetch("/api/admin/settings", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: "activeTheme", value: active }),
      });
      if (!activeResponse.ok) throw new Error("Theme saved, but the active theme could not be changed.");
      notify("Theme saved and activated globally");
      router.refresh();
    } catch (error) { notify(error instanceof Error ? error.message : "Theme save failed", "error"); }
    finally { setBusy(false); }
  };

  const reset = async () => {
    const response = await fetch("/api/admin/settings", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resetTheme: true }),
    });
    if (response.ok) { setThemes(DEFAULT_THEMES); notify("Themes reset to defaults"); router.refresh(); }
    else notify("Reset failed", "error");
  };

  const previewStyle = {
    background: current.gradient,
    color: current.text,
    borderColor: current.border,
    boxShadow: current.shadow,
  } as React.CSSProperties;

  return (
    <div>
      <section className="admin-card">
        <h2><Eye size={16} /> Live theme preview</h2>
        <div className="theme-swatches">
          {THEME_NAMES.map((name) => (
            <button key={name} className={`theme-swatch ${editing === name ? "active" : ""}`} onClick={() => setEditing(name)}>
              <div className="swatch-preview" style={{ background: themes[name].gradient }}>
                <i style={{ background: `linear-gradient(135deg, ${themes[name].primary}, ${themes[name].secondary})` }} />
              </div>
              <strong style={{ fontSize: 12 }}>{themes[name].name}</strong>
              {active === name ? <span className="status-pill">active</span> : null}
            </button>
          ))}
        </div>
        <div style={{ marginTop: 20, padding: 26, borderRadius: 22, ...previewStyle }} className="admin-card">
          <span style={{ fontSize: 10, letterSpacing: ".14em", fontWeight: 800, color: current.primary }}>PREVIEW · {current.name}</span>
          <h3 style={{ fontFamily: current.typography.serif, margin: "10px 0" }}>Premium digital storefront</h3>
          <p style={{ color: current.muted, fontSize: 12, marginBottom: 16 }}>Glass surfaces, soft depth and restrained neon glow.</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <span style={{ padding: "9px 16px", borderRadius: 999, background: `linear-gradient(135deg,${current.primary},${current.secondary})`, color: "#fff", fontSize: 11, fontWeight: 800, boxShadow: current.glow }}>GET button</span>
            <span style={{ padding: "9px 16px", borderRadius: current.buttonStyle === "square" ? 4 : current.buttonStyle === "rounded" ? 12 : 999, border: `1px solid ${current.border}`, fontSize: 11 }}>Secondary</span>
          </div>
        </div>
      </section>

      <section className="admin-card">
        <h2>Edit {current.name}</h2>
        <div className="color-grid">
          {COLOR_FIELDS.map((field) => (
            <div className="color-field" key={field.key}>
              {typeof current[field.key] === "string" && String(current[field.key]).startsWith("#") ? (
                <StoreColorPicker label={field.label} value={String(current[field.key])} onChange={(value) => update(field.key, value)} />
              ) : <span style={{ width: 30, height: 30, borderRadius: 8, background: "var(--primary)" }} />}
              <span>{field.label}</span>
              <input type="text" value={String(current[field.key])} onChange={(event) => update(field.key, event.target.value)} />
            </div>
          ))}
        </div>
        <div className="form-grid" style={{ marginTop: 16 }}>
          <div className="form-field"><label>Button style</label><StoreSelect aria-label="Button style" value={current.buttonStyle} onChange={(event) => update("buttonStyle", event.target.value)}><option value="pill">Pill</option><option value="rounded">Rounded</option><option value="square">Square</option></StoreSelect></div>
          <div className="form-field"><label>Navigation style</label><StoreSelect aria-label="Navigation style" value={current.navStyle} onChange={(event) => update("navStyle", event.target.value)}><option value="glass">Glass</option><option value="solid">Solid</option><option value="floating">Floating</option></StoreSelect></div>
          <div className="form-field full"><label>Sans-serif font stack</label><input value={current.typography.sans} onChange={(event) => updateTypo("sans", event.target.value)} /></div>
          <div className="form-field full"><label>Serif font stack</label><input value={current.typography.serif} onChange={(event) => updateTypo("serif", event.target.value)} /></div>
          <div className="form-field full"><label>Bengali font stack</label><input value={current.typography.bengali} onChange={(event) => updateTypo("bengali", event.target.value)} /></div>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
          <button className="primary-button" onClick={save} disabled={busy}><Save size={15} /> {busy ? "Saving…" : "Save and activate"}</button>
          <button className="secondary-button" onClick={reset}><RotateCcw size={15} /> Reset to defaults</button>
          <StoreSelect aria-label="Active theme" value={active} onChange={(event) => setActive(event.target.value as ThemeName)} compact>
            {THEME_NAMES.map((name) => <option key={name} value={name}>{themes[name].name}</option>)}
          </StoreSelect>
        </div>
      </section>
    </div>
  );
}
