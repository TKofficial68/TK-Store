export type ThemeName = "emerald" | "ocean" | "royal" | "dark";

export interface ThemeConfig {
  name: string;
  primary: string;
  secondary: string;
  background: string;
  surface: string;
  card: string;
  text: string;
  muted: string;
  border: string;
  shadow: string;
  glow: string;
  buttonStyle: "pill" | "rounded" | "square";
  navStyle: "glass" | "solid" | "floating";
  gradient: string;
  typography: {
    sans: string;
    serif: string;
    bengali: string;
  };
}

export const DEFAULT_THEMES: Record<ThemeName, ThemeConfig> = {
  emerald: {
    name: "Emerald Soft",
    primary: "#10B981",
    secondary: "#047857",
    background: "#F4F8F5",
    surface: "#FFFFFF",
    card: "rgba(255,255,255,0.82)",
    text: "#172B24",
    muted: "#75877D",
    border: "#E2ECE5",
    shadow: "0 18px 50px rgba(16,185,129,0.12)",
    glow: "0 0 32px rgba(16,185,129,0.32)",
    buttonStyle: "pill",
    navStyle: "glass",
    gradient: "linear-gradient(130deg,#ECFDF5 0%,#D1FAE5 48%,#F4F8F5 100%)",
    typography: {
      sans: "'Inter', system-ui, sans-serif",
      serif: "'Playfair Display', Georgia, serif",
      bengali: "'Noto Sans Bengali', 'Hind Siliguri', sans-serif",
    },
  },
  ocean: {
    name: "Ocean Blue",
    primary: "#0EA5E9",
    secondary: "#0369A1",
    background: "#F2F8FC",
    surface: "#FFFFFF",
    card: "rgba(255,255,255,0.84)",
    text: "#102A43",
    muted: "#6B8497",
    border: "#DBEAF3",
    shadow: "0 18px 50px rgba(14,165,233,0.15)",
    glow: "0 0 32px rgba(14,165,233,0.34)",
    buttonStyle: "pill",
    navStyle: "glass",
    gradient: "linear-gradient(130deg,#E0F2FE 0%,#BAE6FD 48%,#F2F8FC 100%)",
    typography: {
      sans: "'Inter', system-ui, sans-serif",
      serif: "'Playfair Display', Georgia, serif",
      bengali: "'Noto Sans Bengali', 'Hind Siliguri', sans-serif",
    },
  },
  royal: {
    name: "Royal Violet",
    primary: "#8B5CF6",
    secondary: "#6D28D9",
    background: "#F7F5FC",
    surface: "#FFFFFF",
    card: "rgba(255,255,255,0.84)",
    text: "#241A3A",
    muted: "#7B6E93",
    border: "#E9E2F5",
    shadow: "0 18px 50px rgba(139,92,246,0.16)",
    glow: "0 0 34px rgba(139,92,246,0.36)",
    buttonStyle: "pill",
    navStyle: "floating",
    gradient: "linear-gradient(130deg,#EDE9FE 0%,#DDD6FE 48%,#F7F5FC 100%)",
    typography: {
      sans: "'Inter', system-ui, sans-serif",
      serif: "'Playfair Display', Georgia, serif",
      bengali: "'Noto Sans Bengali', 'Hind Siliguri', sans-serif",
    },
  },
  dark: {
    name: "Dark Neon",
    primary: "#34D399",
    secondary: "#A78BFA",
    background: "#080D13",
    surface: "#111A24",
    card: "rgba(20,31,43,0.82)",
    text: "#E8FFF4",
    muted: "#8FA8A0",
    border: "rgba(120,180,160,0.18)",
    shadow: "0 20px 60px rgba(0,0,0,0.5)",
    glow: "0 0 34px rgba(52,211,153,0.42)",
    buttonStyle: "rounded",
    navStyle: "floating",
    gradient: "linear-gradient(130deg,#0B1A1A 0%,#131A2D 52%,#080D13 100%)",
    typography: {
      sans: "'Inter', system-ui, sans-serif",
      serif: "'Playfair Display', Georgia, serif",
      bengali: "'Noto Sans Bengali', 'Hind Siliguri', sans-serif",
    },
  },
};

export const THEME_NAMES = Object.keys(DEFAULT_THEMES) as ThemeName[];

export const DEFAULT_DESIGN = {
  radius: 24,
  cardStyle: "glass" as "glass" | "solid" | "soft",
  iconStyle: "3d" as "3d" | "flat" | "soft",
  headerStyle: "glass" as "glass" | "solid",
  heroStyle: "split" as "split" | "centered",
  showGlow: true,
  showGrid: true,
};

export const DEFAULT_ANIMATIONS = {
  pageTransitions: true,
  cardHover: true,
  bannerSlider: true,
  reducedMotionRespect: true,
  sliderIntervalMs: 6500,
  logoEntrance: true,
  buttonPress: true,
};

export const DEFAULT_NAVIGATION = {
  showHome: true,
  showApps: true,
  showGames: true,
  showDownloads: true,
  showCategories: true,
  showWishlist: true,
  showRecent: true,
  showHistory: true,
  showSupport: true,
  bottomNav: true,
};

export const DEFAULT_WEBSITE = {
  siteName: "TK Store",
  tagline: "Your favorite apps, games and digital downloads, all in one place.",
  taglineBn: "আপনার পছন্দের অ্যাপ, গেম ও ডিজিটাল ডাউনলোড, সব এক জায়গায়।",
  description: "TK Store — a curated marketplace for free apps, games and digital downloads.",
  supportEmail: "tkofficial68@gmail.com",
  website: "",
  facebook: "",
  youtube: "",
  telegram: "https://t.me/tkParsonalChatBot",
  faq: [{ question: "Is TK Store free?", answer: "Yes. Every download on TK Store is free." }],
  seoTitle: "TK Store — Free apps, games and digital files",
  seoDescription: "Browse free apps, games and digital files curated by TK Official.",
};

export const DEFAULT_STORAGE = {
  apkMaxMb: 200,
  gameApkMaxMb: 2048,
  obbMaxMb: 4096,
  zipMaxMb: 2048,
  imageMaxMb: 8,
  screenshotMaxMb: 12,
  bannerMaxMb: 12,
  otherMaxMb: 512,
};

export const DEFAULT_SECURITY = {
  allowedDomains: "github.com,fdroid.org,play.google.com,archive.org,tkstore.app",
  enforceHttps: true,
  blockPrivateIps: true,
  maxRequestsPerMinute: 60,
  malwareScannerEndpoint: "",
};

export function themeToCssVars(theme: ThemeConfig): Record<string, string> {
  return {
    "--primary": theme.primary,
    "--secondary": theme.secondary,
    "--background": theme.background,
    "--surface": theme.surface,
    "--card": theme.card,
    "--text": theme.text,
    "--muted": theme.muted,
    "--border": theme.border,
    "--shadow": theme.shadow,
    "--glow": theme.glow,
    "--gradient": theme.gradient,
    "--font-sans": theme.typography.sans,
    "--font-serif": theme.typography.serif,
    "--font-bengali": theme.typography.bengali,
  };
}
