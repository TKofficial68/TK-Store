import { NextResponse } from "next/server";
import { ADMIN_COOKIE, getSession } from "@/lib/auth";
import { getFirebaseAdminAuth } from "@/lib/firebase-admin";
import { assertSameOrigin } from "@/lib/security";
import { audit } from "@/lib/data";

export async function POST(request: Request) {
  if (!request.headers.get("origin") || !assertSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const session = await getSession();
  let revoked = false;
  if (session) {
    try {
      await getFirebaseAdminAuth().revokeRefreshTokens(session.uid);
      revoked = true;
      await audit("admin_logout", { uid: session.uid }, session.email);
    } catch { /* Clearing this browser's cookie still logs it out. */ }
  }
  const response = NextResponse.json({ ok: true, revoked });
  response.cookies.set(ADMIN_COOKIE, "", { path: "/", maxAge: 0, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  return response;
}
