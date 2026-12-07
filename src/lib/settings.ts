import { cache } from "react";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import {
  DEFAULT_ANIMATIONS,
  DEFAULT_DESIGN,
  DEFAULT_NAVIGATION,
  DEFAULT_SECURITY,
  DEFAULT_STORAGE,
  DEFAULT_THEMES,
  DEFAULT_WEBSITE,
  THEME_NAMES,
  type ThemeConfig,
  type ThemeName,
} from "@/lib/theme";

export interface SiteSettings {
  theme: Record<ThemeName, ThemeConfig>;
  activeTheme: ThemeName;
  design: typeof DEFAULT_DESIGN;
  animations: typeof DEFAULT_ANIMATIONS;
  navigation: typeof DEFAULT_NAVIGATION;
  website: typeof DEFAULT_WEBSITE;
  storage: typeof DEFAULT_STORAGE;
  security: typeof DEFAULT_SECURITY;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  theme: DEFAULT_THEMES,
  activeTheme: "dark",
  design: DEFAULT_DESIGN,
  animations: DEFAULT_ANIMATIONS,
  navigation: DEFAULT_NAVIGATION,
  website: DEFAULT_WEBSITE,
  storage: DEFAULT_STORAGE,
  security: DEFAULT_SECURITY,
};

export const getSettings = cache(async function getSettings(): Promise<SiteSettings> {
  try {
    const rows = await db.select().from(settings);
    const values = Object.fromEntries(rows.map((row) => [row.key, row.value])) as Record<
      string,
      unknown
    >;
    const storedThemes = (values.theme ?? {}) as Partial<Record<ThemeName, ThemeConfig>>;
    const themes = { ...DEFAULT_THEMES };
    for (const name of THEME_NAMES) {
      if (storedThemes[name]) themes[name] = { ...DEFAULT_THEMES[name], ...storedThemes[name] };
    }
    const active = values.activeTheme as ThemeName | undefined;
    return {
      theme: themes,
      activeTheme: active && THEME_NAMES.includes(active) ? active : "dark",
      design: { ...DEFAULT_DESIGN, ...((values.design ?? {}) as object) },
      animations: { ...DEFAULT_ANIMATIONS, ...((values.animations ?? {}) as object) },
      navigation: { ...DEFAULT_NAVIGATION, ...((values.navigation ?? {}) as object) },
      website: { ...DEFAULT_WEBSITE, ...((values.website ?? {}) as object) },
      storage: { ...DEFAULT_STORAGE, ...((values.storage ?? {}) as object) },
      security: { ...DEFAULT_SECURITY, ...((values.security ?? {}) as object) },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
});

export async function saveSettings(key: keyof SiteSettings | "activeTheme", value: unknown) {
  await db
    .insert(settings)
    .values({ key, value: value as never, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: settings.key,
      set: { value: value as never, updatedAt: sql`now()` },
    });
}

export async function resetTheme() {
  await saveSettings("theme", DEFAULT_THEMES);
}
