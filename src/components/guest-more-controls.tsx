"use client";

import { StoreSelect } from "@/components/store-select";

import { Palette, Languages } from "lucide-react";
import { useStore } from "@/components/providers";
import { THEME_NAMES } from "@/lib/theme";
import { t, type TranslationKey } from "@/lib/i18n";

export function GuestMoreControls() {
  const { locale, setLocale, themeName, setThemeName } = useStore();
  return (
    <div className="admin-card">
      <div className="form-grid">
        <div className="form-field">
          <label><Palette size={13} /> {t(locale, "theme")}</label>
          <StoreSelect aria-label={t(locale, "theme")} value={themeName} onChange={(event) => setThemeName(event.target.value as typeof themeName)}>
            {THEME_NAMES.map((name) => <option key={name} value={name}>{t(locale, name as TranslationKey)}</option>)}
          </StoreSelect>
        </div>
        <div className="form-field">
          <label><Languages size={13} /> {t(locale, "language")}</label>
          <StoreSelect aria-label={t(locale, "language")} value={locale} onChange={(event) => setLocale(event.target.value as "en" | "bn")}>
            <option value="en">English</option>
            <option value="bn">বাংলা</option>
          </StoreSelect>
        </div>
      </div>
      <p className="muted" style={{ fontSize: 11, marginTop: 12 }}>{t(locale, "localDataNote")}</p>
    </div>
  );
}
