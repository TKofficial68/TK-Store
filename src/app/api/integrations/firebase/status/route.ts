import { NextResponse } from "next/server";
import { isFirebaseAdminConfigured } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const clientConfigured = Boolean(process.env.NEXT_PUBLIC_FIREBASE_API_KEY && process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN && process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID && process.env.NEXT_PUBLIC_FIREBASE_APP_ID);
  const serverConfigured = isFirebaseAdminConfigured();
  return NextResponse.json({
    authentication: { clientConfigured, serverConfigured, liveConnectionVerified: false },
    database: { active: "postgresql", firestoreMigrationComplete: false },
    storage: { newFiles: "external-https", firebaseStorageEnabled: false },
  }, { headers: { "Cache-Control": "no-store" } });
}
