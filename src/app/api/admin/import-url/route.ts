import { NextResponse } from "next/server";
import { db } from "@/db";
import { uploadJobs } from "@/db/schema";
import { isAdmin } from "@/lib/auth";
import { assertSameOrigin, probeExternalUrl } from "@/lib/security";
import { getSettings } from "@/lib/settings";
import { audit } from "@/lib/data";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  try {
    const body = (await request.json()) as { url?: string; purpose?: string };
    const settings = await getSettings();
    const purpose = body.purpose || "other";
    const limits: Record<string, keyof typeof settings.storage> = {
      apk: "apkMaxMb", gameApk: "gameApkMaxMb", obb: "obbMaxMb", zip: "zipMaxMb",
      image: "imageMaxMb", screenshot: "screenshotMaxMb", banner: "bannerMaxMb", other: "otherMaxMb",
    };
    const limitMb = Number(settings.storage[limits[purpose] || "otherMaxMb"]) || 1;
    const probe = await probeExternalUrl(body.url || "", limitMb * 1024 * 1024);
    if (["image", "banner", "screenshot"].includes(purpose) && !["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"].includes(probe.mime)) {
      throw new Error("The remote file is not a supported image.");
    }
    if (["apk", "gameApk", "obb", "zip"].includes(purpose) && !["application/vnd.android.package-archive", "application/octet-stream", "application/zip", "application/x-zip-compressed"].includes(probe.mime)) {
      throw new Error("The remote file has an unsupported content type.");
    }
    const finalUrl = probe.finalUrl;
    await db.insert(uploadJobs).values({
      originalName: decodeURIComponent(new URL(finalUrl).pathname.split("/").pop() || "external-file").slice(0, 240),
      storagePath: finalUrl,
      mimeType: probe.mime.slice(0, 120),
      sizeBytes: probe.contentLength,
      status: "external",
    });
    await audit("external_url_import", { url: finalUrl, purpose });
    return NextResponse.json({ url: finalUrl, mime: probe.mime, contentLength: probe.contentLength });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Import failed" }, { status: 400 });
  }
}
