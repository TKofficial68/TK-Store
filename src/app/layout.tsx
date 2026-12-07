import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";
import "./globals.css";
import { StoreProviders } from "@/components/providers";
import { AppShell } from "@/components/app-shell";
import { getSettings } from "@/lib/settings";
import { themeToCssVars } from "@/lib/theme";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { website } = await getSettings();
  const siteName = website.siteName || "TK Store";
  const title = website.seoTitle || `${siteName} — Free apps, games and digital files`;
  const description = website.seoDescription || "Discover free apps, games and digital downloads.";
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    title: { default: title, template: `%s · ${siteName}` },
    description,
    applicationName: siteName,
    manifest: "/manifest.webmanifest",
    icons: { icon: "/tk-logo.svg", apple: "/tk-logo.svg" },
    openGraph: { type: "website", siteName, title, description },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#080D13" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const settings = await getSettings();
  const activeTheme = settings.theme[settings.activeTheme];
  const radius = Math.min(48, Math.max(4, Number(settings.design.radius) || 24));
  return (
    <html
      lang="en"
      data-theme={settings.activeTheme}
      data-button-style={activeTheme.buttonStyle}
      data-nav-style={activeTheme.navStyle}
      data-card-style={settings.design.cardStyle}
      data-icon-style={settings.design.iconStyle}
      data-header-style={settings.design.headerStyle}
      data-hero-style={settings.design.heroStyle}
      data-show-glow={String(settings.design.showGlow)}
      data-show-grid={String(settings.design.showGrid)}
      data-card-hover={String(settings.animations.cardHover)}
      data-logo-entrance={String(settings.animations.logoEntrance)}
      data-button-press={String(settings.animations.buttonPress)}
      className={settings.activeTheme === "dark" ? "dark-theme" : undefined}
      style={{ ...themeToCssVars(activeTheme), "--radius": `${radius}px` } as CSSProperties}
      suppressHydrationWarning
    >
      <body><StoreProviders settings={settings}><AppShell>{children}</AppShell></StoreProviders></body>
    </html>
  );
}
