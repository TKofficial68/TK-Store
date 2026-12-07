import { DEFAULT_ANIMATIONS, DEFAULT_DESIGN, DEFAULT_NAVIGATION, DEFAULT_SECURITY, DEFAULT_STORAGE, DEFAULT_WEBSITE, THEME_NAMES } from "@/lib/theme";
import type { SiteSettings } from "@/lib/settings";

function record(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${label} must be an object.`);
  return value as Record<string, unknown>;
}
function string(value: unknown, label: string, max = 500, required = false) {
  if (typeof value !== "string" || value.length > max || (required && !value.trim())) throw new Error(`${label} must be ${required ? "a non-empty string" : "a string"} up to ${max} characters.`);
  return value;
}
function booleanFields(value: Record<string, unknown>, defaults: Record<string, unknown>, omit: string[] = []) {
  for (const [key, defaultValue] of Object.entries(defaults)) {
    if (typeof defaultValue === "boolean" && !omit.includes(key) && typeof value[key] !== "boolean") throw new Error(`${key} must be enabled or disabled.`);
  }
}
function oneOf(value: unknown, options: readonly string[], label: string) {
  if (typeof value !== "string" || !options.includes(value)) throw new Error(`Invalid ${label}.`);
}
function number(value: unknown, label: string, min: number, max: number) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) throw new Error(`${label} must be an integer between ${min} and ${max}.`);
}
function safeCss(value: unknown, label: string, max = 500) {
  const text = string(value, label, max, true);
  if (/[;{}<>\\]/.test(text) || /(?:url\s*\(|expression\s*\(|@import)/i.test(text)) throw new Error(`${label} contains unsafe CSS.`);
}
function color(value: unknown, label: string) {
  const text = string(value, label, 120, true);
  if (!/^(?:#[\da-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%]+\)|transparent)$/i.test(text)) throw new Error(`${label} must be a hex, RGB or HSL color.`);
}
function httpsUrl(value: unknown, label: string) {
  const text = string(value, label, 2048);
  if (!text) return;
  try {
    const url = new URL(text);
    if (url.protocol !== "https:" || url.username || url.password) throw new Error();
  } catch { throw new Error(`${label} must be a valid HTTPS URL.`); }
}

export function validateSetting(key: keyof SiteSettings, raw: unknown) {
  if (key === "activeTheme") { oneOf(raw, THEME_NAMES, "active theme"); return; }
  const value = record(raw, key);
  if (key === "theme") {
    for (const name of THEME_NAMES) {
      const theme = record(value[name], `${name} theme`);
      string(theme.name, `${name} name`, 100, true);
      for (const field of ["primary", "secondary", "background", "surface", "card", "text", "muted", "border"]) color(theme[field], `${name} ${field}`);
      for (const field of ["shadow", "glow", "gradient"]) safeCss(theme[field], `${name} ${field}`);
      oneOf(theme.buttonStyle, ["pill", "rounded", "square"], "button style");
      oneOf(theme.navStyle, ["glass", "solid", "floating"], "navigation style");
      const typography = record(theme.typography, `${name} typography`);
      for (const field of ["sans", "serif", "bengali"]) safeCss(typography[field], `${name} ${field} font`, 250);
    }
  } else if (key === "design") {
    number(value.radius, "Radius", 4, 48);
    oneOf(value.cardStyle, ["glass", "solid", "soft"], "card style");
    oneOf(value.iconStyle, ["3d", "flat", "soft"], "icon style");
    oneOf(value.headerStyle, ["glass", "solid"], "header style");
    oneOf(value.heroStyle, ["split", "centered"], "hero style");
    booleanFields(value, DEFAULT_DESIGN);
  } else if (key === "animations") {
    booleanFields(value, DEFAULT_ANIMATIONS);
    number(value.sliderIntervalMs, "Slider interval", 3000, 120000);
  } else if (key === "navigation") {
    booleanFields(value, DEFAULT_NAVIGATION);
  } else if (key === "storage") {
    for (const field of Object.keys(DEFAULT_STORAGE)) number(value[field], field, 1, 16384);
  } else if (key === "security") {
    const domains = string(value.allowedDomains, "Allowed domains", 4000, true).split(",").map((domain) => domain.trim()).filter(Boolean);
    if (!domains.length || domains.length > 100 || domains.some((domain) => !/^(?=.{1,253}$)(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,63}$/i.test(domain))) throw new Error("Allowed domains must be comma-separated hostnames without protocols or IP addresses.");
    booleanFields(value, DEFAULT_SECURITY);
    if (value.maxRequestsPerMinute !== undefined) number(value.maxRequestsPerMinute, "Request limit", 1, 10000);
    if (value.malwareScannerEndpoint !== undefined) httpsUrl(value.malwareScannerEndpoint, "Scanner endpoint");
  } else if (key === "website") {
    for (const field of Object.keys(DEFAULT_WEBSITE).filter((field) => field !== "faq")) string(value[field], field, field.includes("Description") || field === "description" ? 3000 : 2048, field === "siteName");
    if (value.supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value.supportEmail))) throw new Error("Support email is invalid.");
    for (const field of ["website", "facebook", "youtube", "telegram"]) httpsUrl(value[field], field);
    if (!Array.isArray(value.faq) || value.faq.length > 50) throw new Error("FAQ must contain at most 50 entries.");
    for (const entry of value.faq) { const row = record(entry, "FAQ entry"); string(row.question, "FAQ question", 300, true); string(row.answer, "FAQ answer", 5000, true); }
  }
}
