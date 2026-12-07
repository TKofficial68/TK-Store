import { cookies } from "next/headers";
import { getFirebaseAdminAuth, getOwnerUid, isFirebaseAdminConfigured } from "@/lib/firebase-admin";

export const ADMIN_COOKIE = "tk_firebase_session";
export const SESSION_DURATION_MS = 12 * 60 * 60 * 1000;

export interface OwnerSession {
  uid: string;
  email: string;
  role: "owner";
}

export function sessionCookieOptions() {
  return {
    httpOnly: true as const,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_DURATION_MS / 1000,
  };
}

export async function getSession(): Promise<OwnerSession | null> {
  if (!isFirebaseAdminConfigured()) return null;
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token || token.length > 8192) return null;
  try {
    const decoded = await getFirebaseAdminAuth().verifySessionCookie(token, true);
    if (decoded.uid !== getOwnerUid() || decoded.owner !== true) return null;
    return { uid: decoded.uid, email: decoded.email || "Owner", role: "owner" };
  } catch {
    return null;
  }
}

export async function isAdmin() {
  return (await getSession()) !== null;
}
