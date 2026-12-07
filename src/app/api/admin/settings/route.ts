import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/security";
import { audit } from "@/lib/data";
import { getSettings, saveSettings, resetTheme } from "@/lib/settings";
import { validateSetting } from "@/lib/settings-validation";
import type { SiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

const ALLOWED = new Set<keyof SiteSettings>([
  "theme",
  "activeTheme",
  "design",
  "animations",
  "navigation",
  "website",
  "storage",
  "security",
]);

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await getSettings());
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  if (Number(request.headers.get("content-length") || 0) > 262144) return NextResponse.json({ error: "Settings request is too large." }, { status: 413 });
  let body: { key?: string; value?: unknown; resetTheme?: boolean };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  if (body.resetTheme) {
    await resetTheme();
    await audit("theme_reset");
    return NextResponse.json({ ok: true });
  }
  if (!body.key || !ALLOWED.has(body.key as keyof SiteSettings) || body.value === undefined) {
    return NextResponse.json({ error: "Invalid setting" }, { status: 400 });
  }
  try { validateSetting(body.key as keyof SiteSettings, body.value); }
  catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid setting" }, { status: 400 }); }
  try {
    await saveSettings(body.key as keyof SiteSettings, body.value);
    await audit("settings_update", { key: body.key });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not save settings. Please retry." }, { status: 500 });
  }
}
