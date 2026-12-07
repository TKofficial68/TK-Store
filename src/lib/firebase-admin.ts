import "server-only";
import { applicationDefault, cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";

export function getOwnerUid() {
  const privateUid = process.env.FIREBASE_ADMIN_UID?.trim() || "";
  const publicUid = process.env.NEXT_PUBLIC_ADMIN_UID?.trim() || "";
  if (privateUid && publicUid && privateUid !== publicUid) return "";
  return privateUid || publicUid;
}

export function isFirebaseAdminConfigured() {
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const publicProject = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (projectId && publicProject && projectId !== publicProject) return false;
  if (process.env.NODE_ENV === "production" && process.env.FIREBASE_AUTH_EMULATOR_HOST) return false;
  const hasEmulator = process.env.NODE_ENV !== "production" && Boolean(process.env.FIREBASE_AUTH_EMULATOR_HOST);
  const hasServiceAccount = Boolean(process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY);
  const hasApplicationDefault = Boolean(process.env.GOOGLE_APPLICATION_CREDENTIALS);
  return Boolean(projectId && getOwnerUid() && (hasEmulator || hasServiceAccount || hasApplicationDefault));
}

export function getFirebaseAdminApp(): App {
  if (!isFirebaseAdminConfigured()) throw new Error("Firebase Admin is not configured. Set the project ID, service-account credentials and the owner's Firebase UID.");
  const existing = getApps().find((app) => app.name === "tk-store-admin");
  if (existing) return existing;
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (process.env.NODE_ENV !== "production" && process.env.FIREBASE_AUTH_EMULATOR_HOST) return initializeApp({ projectId }, "tk-store-admin");
  const credential = clientEmail && privateKey ? cert({ projectId, clientEmail, privateKey }) : applicationDefault();
  return initializeApp({ credential, projectId }, "tk-store-admin");
}

export function getFirebaseAdminAuth(): Auth {
  return getAuth(getFirebaseAdminApp());
}
