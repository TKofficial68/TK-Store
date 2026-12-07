import { NextResponse } from "next/server";
import { getAppCheck } from "firebase-admin/app-check";
import { ADMIN_COOKIE, SESSION_DURATION_MS, sessionCookieOptions } from "@/lib/auth";
import { getFirebaseAdminApp, getFirebaseAdminAuth, getOwnerUid, isFirebaseAdminConfigured } from "@/lib/firebase-admin";
import { assertSameOrigin } from "@/lib/security";
import { consumeRateLimit, requestIp } from "@/lib/rate-limit";
import { audit } from "@/lib/data";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!request.headers.get("origin") || !assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json({ error: "Firebase owner authentication is not configured. Set the Firebase project, server credentials and owner UID." }, { status: 503 });
  }
  try {
    const limit = await consumeRateLimit("owner-session", requestIp(request), 10, 15 * 60 * 1000);
    if (!limit.allowed) return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429, headers: { "Retry-After": String(limit.retryAfter) } });
    if (Number(request.headers.get("content-length") || 0) > 16384) return NextResponse.json({ error: "Request too large" }, { status: 413 });
    const body = (await request.json()) as { idToken?: unknown };
    if (typeof body.idToken !== "string" || !body.idToken || body.idToken.length > 8192) return NextResponse.json({ error: "A Firebase ID token is required." }, { status: 400 });
    if (process.env.FIREBASE_APP_CHECK_ENFORCE_BACKEND === "true") {
      const token = request.headers.get("x-firebase-appcheck");
      if (!token) return NextResponse.json({ error: "App Check token required." }, { status: 401 });
      await getAppCheck(getFirebaseAdminApp()).verifyToken(token);
    }
    const auth = getFirebaseAdminAuth();
    const decoded = await auth.verifyIdToken(body.idToken, true);
    if (decoded.uid !== getOwnerUid() || decoded.owner !== true) return NextResponse.json({ error: "This account is not the authorized owner." }, { status: 403 });
    const ageSeconds = Math.floor(Date.now() / 1000) - decoded.auth_time;
    if (ageSeconds < 0 || ageSeconds > 300) return NextResponse.json({ error: "Please sign in again before creating a session." }, { status: 401 });
    const sessionCookie = await auth.createSessionCookie(body.idToken, { expiresIn: SESSION_DURATION_MS });
    await audit("admin_login", { uid: decoded.uid }, decoded.email || decoded.uid);
    const response = NextResponse.json({ ok: true });
    response.cookies.set(ADMIN_COOKIE, sessionCookie, sessionCookieOptions());
    return response;
  } catch (error) {
    console.error("Firebase session login failed", error instanceof Error ? error.name : "unknown error");
    return NextResponse.json({ error: "Authentication failed or the session service is unavailable." }, { status: 401 });
  }
}
