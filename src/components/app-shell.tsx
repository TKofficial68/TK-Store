"use client";

import { StoreSelect } from "@/components/store-select";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode, type FormEvent } from "react";
import {
  Home, Grid2X2, Gamepad2, Heart, UserRound, Search, Download, Palette, Languages,
  Clock3, History, LifeBuoy, Info, ShieldCheck, FileText, Menu, X, ArrowUpRight,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ContentProtection } from "@/components/content-protection";
import { useStore } from "@/components/providers";
import { DEVELOPER_EMAIL, DEVELOPER_NAME, DEVELOPER_TELEGRAM } from "@/lib/brand";
import { THEME_NAMES } from "@/lib/theme";
import { t, type TranslationKey } from "@/lib/i18n";

const navItems: { href: string; label: TranslationKey; icon: typeof Home }[] = [
  { href: "/", label: "home", icon: Home },
  { href: "/apps", label: "apps", icon: Grid2X2 },
  { href: "/games", label: "games", icon: Gamepad2 },
  { href: "/wishlist", label: "wishlist", icon: Heart },
  { href: "/more", label: "profile", icon: UserRound },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();
  const router = useRouter();
  const { locale, setLocale, themeName, setThemeName, settings } = useStore();
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [navigating, setNavigating] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => { setNavigating(false); setMenuOpen(false); }, 0);
    return () => window.clearTimeout(timer);
  }, [pathname, searchKey]);
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") as HTMLAnchorElement | null : null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      try {
        const next = new URL(anchor.href, window.location.href);
        if (next.origin === window.location.origin && (next.pathname !== window.location.pathname || next.search !== window.location.search)) setNavigating(true);
      } catch { /* Ignore non-web links. */ }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  useEffect(() => {
    if (!navigating) return;
    const timeout = window.setTimeout(() => setNavigating(false), 8000);
    return () => window.clearTimeout(timeout);
  }, [navigating]);
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) return <>{children}</>;

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const target = query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/search";
    if (`${window.location.pathname}${window.location.search}` !== target) setNavigating(true);
    router.push(target);
    setMenuOpen(false);
  };

  const nav = settings.navigation;
  const bottomVisibility: Record<string, boolean> = { "/": nav.showHome, "/apps": nav.showApps, "/games": nav.showGames, "/wishlist": nav.showWishlist, "/more": true };
  const links = [
    nav.showHome ? { href: "/", label: "home" as const } : null,
    nav.showApps ? { href: "/apps", label: "apps" as const } : null,
    nav.showGames ? { href: "/games", label: "games" as const } : null,
    nav.showDownloads ? { href: "/downloads", label: "downloads" as const } : null,
    nav.showCategories ? { href: "/categories", label: "categories" as const } : null,
    nav.showSupport ? { href: "/support", label: "support" as const } : null,
  ].filter(Boolean) as { href: string; label: TranslationKey }[];

  return (
    <div className="site-shell">
      <ContentProtection />
      {navigating ? <div className="route-progress" role="status" aria-label={t(locale, "loading")}><span /></div> : null}
      <header className="site-header glass-panel">
        <div className="header-inner">
          <BrandLogo />
          <nav className="desktop-nav" aria-label="Main navigation">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className={`nav-link ${pathname === link.href || (link.href === "/" && pathname === "/home") ? "active" : ""}`}>
                {t(locale, link.label)}
              </Link>
            ))}
          </nav>
          <form className="header-search" onSubmit={submitSearch} role="search">
            <Search size={17} aria-hidden="true" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t(locale, "search")} aria-label={t(locale, "search")} />
            <kbd>↵</kbd>
          </form>
          <div className="header-actions">
            <StoreSelect compact icon={<Palette size={16} />} value={themeName} onChange={(event) => setThemeName(event.target.value as typeof themeName)} aria-label={t(locale, "theme")}>
              {THEME_NAMES.map((name) => <option key={name} value={name}>{t(locale, name as TranslationKey)}</option>)}
            </StoreSelect>
            <StoreSelect compact icon={<Languages size={16} />} value={locale} onChange={(event) => setLocale(event.target.value as "en" | "bn")} aria-label={t(locale, "language")}>
              <option value="en">English</option><option value="bn">বাংলা</option>
            </StoreSelect>
            <Link href="/more" className="profile-chip" aria-label={t(locale, "profile")}><UserRound size={17} /></Link>
            <button className="menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu" aria-expanded={menuOpen}>
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {menuOpen ? (
          <div className="mobile-menu glass-panel">
            {links.map((link) => <Link key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>{t(locale, link.label)}</Link>)}
            <Link href="/more" onClick={() => setMenuOpen(false)}>{t(locale, "profile")}</Link>
          </div>
        ) : null}
      </header>

      <main className="site-main">
        <div key={pathname} className={settings.animations.pageTransitions ? "page-transition" : undefined}>{children}</div>
      </main>

      <footer className="site-footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <BrandLogo />
            <p>{locale === "bn" ? settings.website.taglineBn : settings.website.tagline}</p>
            <span className="free-badge">✦ {t(locale, "free")}</span>
          </div>
          <div>
            <h4>{t(locale, "downloads")}</h4>
            <Link href="/downloads/apps">{t(locale, "apps")}</Link>
            <Link href="/downloads/games">{t(locale, "games")}</Link>
            <Link href="/categories">{t(locale, "categories")}</Link>
            <Link href="/history">{t(locale, "history")}</Link>
          </div>
          <div>
            <h4>{t(locale, "more")}</h4>
            <Link href="/about">{t(locale, "about")}</Link>
            <Link href="/support">{t(locale, "support")}</Link>
            <Link href="/privacy">{t(locale, "privacy")}</Link>
            <Link href="/terms">{t(locale, "terms")}</Link>
          </div>
          <div>
            <h4>{t(locale, "officialLinks")}</h4>
            <a href={`mailto:${DEVELOPER_EMAIL}`}>Email <ArrowUpRight size={12} /></a>
            <a href={settings.website.telegram || DEVELOPER_TELEGRAM} target="_blank" rel="noopener noreferrer">Telegram <ArrowUpRight size={12} /></a>
            {settings.website.website ? <a href={settings.website.website} target="_blank" rel="noopener noreferrer">Website <ArrowUpRight size={12} /></a> : null}
            {settings.website.youtube ? <a href={settings.website.youtube} target="_blank" rel="noreferrer">YouTube</a> : null}
            {settings.website.facebook ? <a href={settings.website.facebook} target="_blank" rel="noreferrer">Facebook</a> : null}
            <Link href="/admin/login">{t(locale, "goToAdmin")}</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} TK Store · {t(locale, "developer")} : <strong>{DEVELOPER_NAME}</strong></p>
          <p>{t(locale, "localDataNote")}</p>
        </div>
      </footer>

      {nav.bottomNav ? (
        <nav className="bottom-nav" aria-label="Mobile navigation">
          {navItems.filter((item) => bottomVisibility[item.href] !== false).map((item) => {
            const Icon = item.icon;
            const active = item.href === "/" ? pathname === "/" || pathname === "/home" : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className={active ? "active" : ""} aria-current={active ? "page" : undefined}>
                <Icon size={20} strokeWidth={1.9} /><span>{t(locale, item.label)}</span>
              </Link>
            );
          })}
        </nav>
      ) : null}
    </div>
  );
}

export function MoreMenuLinks() {
  const { locale, settings } = useStore();
  const nav = settings.navigation;
  return (
    <div className="more-grid">
      {[
        { href: "/recent", label: "recent", icon: Clock3, enabled: nav.showRecent },
        { href: "/history", label: "history", icon: History, enabled: nav.showHistory },
        { href: "/wishlist", label: "wishlist", icon: Heart, enabled: nav.showWishlist },
        { href: "/downloads", label: "downloads", icon: Download, enabled: nav.showDownloads },
        { href: "/support", label: "support", icon: LifeBuoy, enabled: nav.showSupport },
        { href: "/about", label: "about", icon: Info, enabled: true },
        { href: "/privacy", label: "privacy", icon: ShieldCheck, enabled: true },
        { href: "/terms", label: "terms", icon: FileText, enabled: true },
      ].filter((item) => item.enabled).map((item) => <Link key={item.href} href={item.href} className="more-link"><item.icon size={20} /><span>{t(locale, item.label as TranslationKey)}</span><ArrowUpRight className="more-arrow" size={15} /></Link>)}
    </div>
  );
}
