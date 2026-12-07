"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { requestOwnerPasswordReset, authErrorMessage } from "@/lib/firebase-auth";
import { isFirebaseClientConfigured } from "@/lib/firebase";

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const configured = isFirebaseClientConfigured();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") || "");
    setBusy(true);
    setError("");
    try {
      await requestOwnerPasswordReset(email);
      setSent(true);
    } catch (cause) {
      setError(authErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="admin-login-page"><div className="login-card">
      <h1>Reset password</h1>
      <p>Firebase Authentication sends a password reset email to the owner account.</p>
      {!configured ? <p className="login-error" role="alert">Firebase is not configured yet.</p> : null}
      {sent ? <p className="status-pill" role="status">If this account exists, a password reset email has been sent.</p> : (
        <form className="support-form" onSubmit={submit}>
          <input name="email" type="email" placeholder="Owner email" aria-label="Owner email" required />
          {error ? <p className="login-error" role="alert">{error}</p> : null}
          <button className="primary-button" disabled={busy || !configured}>{busy ? "Sending…" : "Send reset email"}</button>
        </form>
      )}
      <Link href="/admin/login" className="section-link" style={{ marginTop: 18, display: "inline-block" }}>← Back to login</Link>
    </div></div>
  );
}
