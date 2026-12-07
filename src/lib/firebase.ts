"use client";

import { getApps, initializeApp, type FirebaseApp } from "@firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "@firebase/auth";
import { getToken, initializeAppCheck, ReCaptchaEnterpriseProvider, type AppCheck } from "@firebase/app-check";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

let appCheckInitialized = false;
let appCheck: AppCheck | null = null;
let authEmulatorConnected = false;

export function isFirebaseClientConfigured() {
  return Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);
}

export function getFirebaseClientApp(): FirebaseApp {
  if (!isFirebaseClientConfigured()) throw new Error("Firebase web configuration is missing. Set the NEXT_PUBLIC_FIREBASE_* environment variables.");
  const app = getApps().find((entry) => entry.name === "tk-store") ?? initializeApp(config, "tk-store");
  if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_ENABLED === "true" && !appCheckInitialized) {
    const siteKey = process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY;
    if (!siteKey) throw new Error("App Check is enabled, but its reCAPTCHA Enterprise site key is missing.");
    appCheck = initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(siteKey), isTokenAutoRefreshEnabled: true });
    appCheckInitialized = true;
  }
  return app;
}

export function getFirebaseClientAuth(): Auth {
  const auth = getAuth(getFirebaseClientApp());
  const emulatorUrl = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR_URL;
  if (process.env.NODE_ENV !== "production" && emulatorUrl && !authEmulatorConnected) {
    connectAuthEmulator(auth, emulatorUrl, { disableWarnings: true });
    authEmulatorConnected = true;
  }
  return auth;
}

export async function getOptionalAppCheckToken() {
  if (process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_ENABLED !== "true") return null;
  getFirebaseClientApp();
  if (!appCheck) throw new Error("App Check is not initialized in this browser.");
  return (await getToken(appCheck, false)).token;
}
