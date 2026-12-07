"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Locale } from "@/lib/i18n";
import { THEME_NAMES, themeToCssVars, type ThemeConfig, type ThemeName } from "@/lib/theme";
import type { SiteSettings } from "@/lib/settings";

export interface RecentEntry {
  slug: string;
  at: number;
  kind?: string;
  name?: string;
}

export interface HistoryEntry {
  slug: string;
  version: string;
  at: number;
  name?: string;
}

interface StoreContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  themeName: ThemeName;
  setThemeName: (theme: ThemeName) => void;
  theme: ThemeConfig;
  settings: SiteSettings;
  wishlist: string[];
  toggleWishlist: (slug: string) => void;
  recent: RecentEntry[];
  addRecent: (entry: RecentEntry) => void;
  history: HistoryEntry[];
  addHistory: (entry: HistoryEntry) => void;
  notify: (message: string, tone?: "success" | "error" | "info") => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const THEME_KEY = "tk_theme_v2";

function readJson(key: string): unknown {
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Browsing still works when private mode or storage restrictions block persistence.
  }
}

function safeEntries<T extends { slug: string }>(value: unknown): T[] {
  return Array.isArray(value)
    ? value.filter((entry) => entry && typeof entry === "object" && typeof entry.slug === "string")
    : [];
}

export function StoreProviders({ children, settings }: { children: ReactNode; settings: SiteSettings }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [themeName, setThemeNameState] = useState<ThemeName>(settings.activeTheme);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [recent, setRecent] = useState<RecentEntry[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const storedLocale = readJson("tk_locale");
      const storedTheme = readJson(THEME_KEY);
      const storedWishlist = readJson("tk_wishlist");
      const storedRecent = safeEntries<RecentEntry>(readJson("tk_recent"));
      const storedHistory = safeEntries<HistoryEntry>(readJson("tk_history"));
      if (storedLocale === "en" || storedLocale === "bn") setLocaleState(storedLocale);
      if (typeof storedTheme === "string" && THEME_NAMES.includes(storedTheme as ThemeName)) {
        setThemeNameState(storedTheme as ThemeName);
      }
      if (Array.isArray(storedWishlist)) {
        setWishlist(storedWishlist.filter((entry): entry is string => typeof entry === "string"));
      }
      // Retain an item that a child page may have recorded during initial hydration.
      setRecent((current) => [...current, ...storedRecent.filter((entry) => !current.some((item) => item.slug === entry.slug))].slice(0, 40));
      setHistory(storedHistory.slice(0, 60));
      setReady(true);
    });

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    return () => {
      active = false;
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const theme = settings.theme[themeName] ?? settings.theme.dark;

  useEffect(() => {
    const root = document.documentElement;
    for (const [key, value] of Object.entries(themeToCssVars(theme))) root.style.setProperty(key, value);
    root.dataset.theme = themeName;
    root.dataset.buttonStyle = theme.buttonStyle;
    root.dataset.navStyle = theme.navStyle;
    root.dataset.cardStyle = settings.design.cardStyle;
    root.dataset.iconStyle = settings.design.iconStyle;
    root.dataset.headerStyle = settings.design.headerStyle;
    root.dataset.heroStyle = settings.design.heroStyle;
    root.dataset.showGlow = String(settings.design.showGlow);
    root.dataset.showGrid = String(settings.design.showGrid);
    root.dataset.cardHover = String(settings.animations.cardHover);
    root.dataset.logoEntrance = String(settings.animations.logoEntrance);
    root.dataset.buttonPress = String(settings.animations.buttonPress);
    root.style.setProperty("--radius", `${Math.min(48, Math.max(4, Number(settings.design.radius) || 24))}px`);
    root.classList.toggle("dark-theme", themeName === "dark");
    root.lang = locale;
    if (ready) {
      writeJson(THEME_KEY, themeName);
      writeJson("tk_locale", locale);
    }
  }, [theme, themeName, locale, ready, settings.design, settings.animations]);

  useEffect(() => { if (ready) writeJson("tk_wishlist", wishlist); }, [wishlist, ready]);
  useEffect(() => { if (ready) writeJson("tk_recent", recent.slice(0, 40)); }, [recent, ready]);
  useEffect(() => { if (ready) writeJson("tk_history", history.slice(0, 60)); }, [history, ready]);

  const notify = useCallback((message: string, tone: "success" | "error" | "info" = "success") => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, tone });
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);
  const toggleWishlist = useCallback((slug: string) => {
    setWishlist((current) => current.includes(slug) ? current.filter((item) => item !== slug) : [slug, ...current]);
  }, []);
  // Stable callbacks prevent the detail-page effect from updating state indefinitely.
  const addRecent = useCallback((entry: RecentEntry) => {
    setRecent((current) => [entry, ...current.filter((item) => item.slug !== entry.slug)].slice(0, 40));
  }, []);
  const addHistory = useCallback((entry: HistoryEntry) => {
    setHistory((current) => [entry, ...current].slice(0, 60));
  }, []);

  const value = useMemo<StoreContextValue>(() => ({
    locale,
    setLocale: setLocaleState,
    themeName,
    setThemeName: setThemeNameState,
    theme,
    settings,
    wishlist,
    toggleWishlist,
    recent,
    addRecent,
    history,
    addHistory,
    notify,
  }), [locale, themeName, theme, settings, wishlist, toggleWishlist, recent, addRecent, history, addHistory, notify]);

  return (
    <StoreContext.Provider value={value}>
      {children}
      {toast ? <div className={`toast toast-${toast.tone}`} role="status">{toast.message}</div> : null}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside StoreProviders");
  return context;
}
