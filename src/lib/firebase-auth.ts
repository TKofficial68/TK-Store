"use client";

import { inMemoryPersistence, sendPasswordResetEmail, setPersistence, signInWithEmailAndPassword, signOut } from "@firebase/auth";
import { getFirebaseClientAuth, getOptionalAppCheckToken } from "@/lib/firebase";

export async function signInOwner(email: string, password: string) {
  const auth = getFirebaseClientAuth();
  await setPersistence(auth, inMemoryPersistence);
  try {
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    const idToken = await credential.user.getIdToken();
    const appCheckToken = await getOptionalAppCheckToken();
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(appCheckToken ? { "X-Firebase-AppCheck": appCheckToken } : {}) },
      body: JSON.stringify({ idToken }),
      credentials: "same-origin",
    });
    const result = (await response.json()) as { error?: string };
    if (!response.ok) throw new Error(result.error || "Owner authentication failed.");
  } finally {
    await signOut(auth).catch(() => undefined);
  }
}

export async function requestOwnerPasswordReset(email: string) {
  const auth = getFirebaseClientAuth();
  await sendPasswordResetEmail(auth, email.trim());
}

export function authErrorMessage(error: unknown) {
  const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";
  if (["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found", "auth/invalid-email"].includes(code)) return "Invalid email or password.";
  if (code === "auth/too-many-requests") return "Too many attempts. Please try again later.";
  if (code === "auth/network-request-failed") return "Network error. Check your connection and try again.";
  if (code === "auth/operation-not-allowed") return "Email/password sign-in is not enabled in Firebase Authentication.";
  return error instanceof Error ? error.message : "Authentication failed. Please try again.";
}
