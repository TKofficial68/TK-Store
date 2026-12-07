import dotenv from "dotenv";
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ path: ".env", quiet: true });
const uid = process.env.FIREBASE_ADMIN_UID || process.env.NEXT_PUBLIC_ADMIN_UID;
const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
if (!uid || !projectId) throw new Error("FIREBASE_ADMIN_UID and FIREBASE_PROJECT_ID are required.");
if (process.env.FIREBASE_ADMIN_UID && process.env.NEXT_PUBLIC_ADMIN_UID && process.env.FIREBASE_ADMIN_UID !== process.env.NEXT_PUBLIC_ADMIN_UID) throw new Error("Owner UID environment variables do not match.");
if (process.env.NODE_ENV === "production" && process.env.FIREBASE_AUTH_EMULATOR_HOST) throw new Error("Auth emulator cannot be used in production.");
const emulator = process.env.NODE_ENV !== "production" && process.env.FIREBASE_AUTH_EMULATOR_HOST;
const credential = emulator ? undefined : cert({ projectId, clientEmail: process.env.FIREBASE_CLIENT_EMAIL, privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n") });
const app = initializeApp({ projectId, ...(credential ? { credential } : {}) });
const auth = getAuth(app);
const user = await auth.getUser(uid);
if (!process.argv.includes("--apply")) {
  console.log(`Dry run: found Firebase user ${user.uid}. No claims changed. Use --apply to grant the owner claim.`);
} else {
  await auth.setCustomUserClaims(uid, { ...(user.customClaims || {}), owner: true });
  const updated = await auth.getUser(uid);
  if (updated.customClaims?.owner !== true) throw new Error("Owner claim could not be verified.");
  console.log(`Owner claim verified for Firebase UID ${uid}.`);
}
