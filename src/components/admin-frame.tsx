"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  LayoutDashboard, Grid2X2, Gamepad2, FolderUp, Layers3, Images, Palette, Paintbrush,
  Sparkles, Navigation, HardDrive, BarChart3, ShieldCheck, Database, ScrollText, Settings2,
  Download, Star, Inbox, Bell, Languages, Search, FileText, Share2, LogOut, RefreshCw,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

const groups: { title: string; links: { href: string; label: string; icon: typeof LayoutDashboard }[] }[] = [
  {
    title: "Overview",
    links: [{ href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    title: "Content",
    links: [
      { href: "/admin/apps", label: "Apps", icon: Grid2X2 },
      { href: "/admin/games", label: "Games", icon: Gamepad2 },
      { href: "/admin/uploads", label: "Digital files", icon: FolderUp },
      { href: "/admin/versions", label: "Versions", icon: Layers3 },
      { href: "/admin/categories", label: "Categories", icon: Layers3 },
      { href: "/admin/banners", label: "Banners", icon: Images },
    ],
  },
  {
    title: "Experience",
    links: [
      { href: "/admin/themes", label: "Themes", icon: Palette },
      { href: "/admin/design", label: "Design", icon: Paintbrush },
      { href: "/admin/animations", label: "Animations", icon: Sparkles },
      { href: "/admin/navigation", label: "Navigation", icon: Navigation },
      { href: "/admin/language", label: "Languages", icon: Languages },
      { href: "/admin/seo", label: "SEO", icon: Search },
      { href: "/admin/faq", label: "FAQ", icon: FileText },
      { href: "/admin/social", label: "Social links", icon: Share2 },
    ],
  },
  {
    title: "Operations",
    links: [
      { href: "/admin/downloads", label: "Downloads", icon: Download },
      { href: "/admin/reviews", label: "Reviews", icon: Star },
      { href: "/admin/requests", label: "Requests", icon: Inbox },
      { href: "/admin/notifications", label: "Notifications", icon: Bell },
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/admin/storage", label: "Storage limits", icon: HardDrive },
      { href: "/admin/security", label: "Security", icon: ShieldCheck },
      { href: "/admin/backup", label: "Backup", icon: Database },
      { href: "/admin/settings", label: "Website", icon: Settings2 },
      { href: "/admin/logs", label: "Activity logs", icon: ScrollText },
    ],
  },
];

export function AdminFrame({ children, email }: { children: ReactNode; email: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    let active = true;
    const checkSession = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/auth/session", { cache: "no-store" });
        const result = (await response.json()) as { authenticated?: boolean };
        if (active && response.ok && result.authenticated === false) { router.replace("/admin/login"); router.refresh(); }
      } catch { /* Temporary network issues do not fabricate a logout. */ }
    };
    const timer = window.setInterval(checkSession, 5 * 60 * 1000);
    document.addEventListener("visibilitychange", checkSession);
    return () => { active = false; window.clearInterval(timer); document.removeEventListener("visibilitychange", checkSession); };
  }, [router]);

  const logout = async () => {
    setLogoutError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout failed. Please try again.");
      router.replace("/admin/login");
      router.refresh();
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "Logout failed.");
    }
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <BrandLogo />
        {groups.map((group) => (
          <div key={group.title}>
            <p className="admin-group">{group.title}</p>
            {group.links.map((link) => {
              const Icon = link.icon;
              return (
                <Link key={link.href} href={link.href} className={`admin-nav-link ${pathname === link.href ? "active" : ""}`} title={link.label}>
                  <Icon size={16} />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </aside>
      <div className="admin-main">
        <div className="admin-topbar">
          <div>
            <span className="eyebrow">PRIVATE OWNER PANEL</span>
            <p className="muted" style={{ margin: 0, fontSize: 12 }}>Signed in as {email}</p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Link href="/" className="secondary-button">View store</Link>
            <button className="secondary-button" onClick={logout}><LogOut size={15} /> Log out</button>
          </div>
        </div>
        {logoutError ? <p className="login-error" role="alert">{logoutError}</p> : null}
        {children}
      </div>
    </div>
  );
}

export function RefreshHint() {
  return <RefreshCw size={14} />;
}
