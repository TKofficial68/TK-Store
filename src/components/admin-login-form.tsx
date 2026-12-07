"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LockKeyhole, Mail, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { signInOwner, authErrorMessage } from "@/lib/firebase-auth";
import { isFirebaseClientConfigured } from "@/lib/firebase";

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const configured = isFirebaseClientConfigured();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signInOwner(email, password);
      router.replace("/admin/dashboard");
      router.refresh();
    } catch (cause) {
      setError(authErrorMessage(cause));
      setBusy(false);
    }
  };

  return (
    <div className="admin-login-page">
      <div className="login-card">
        <BrandLogo />
        <h1>Owner access</h1>
        <p>Private Firebase sign-in for the authorized owner. Public registration is disabled.</p>
        {!configured ? <p className="login-error" role="alert">Firebase is not configured yet. Add the Firebase web and server environment variables, then redeploy.</p> : null}
        <form onSubmit={submit}>
          <div className="form-field"><label htmlFor="owner-email"><Mail size={12} /> Email</label><input id="owner-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" /></div>
          <div className="form-field"><label htmlFor="owner-password"><LockKeyhole size={12} /> Password</label><input id="owner-password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" /></div>
          {error ? <p className="login-error" role="alert">{error}</p> : null}
          <button className="primary-button" style={{ width: "100%", marginTop: 10 }} disabled={busy || !configured}>{busy ? "Verifying…" : "Sign in"} <ArrowRight size={15} /></button>
        </form>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16 }}><Link href="/" className="section-link">← Store</Link><Link href="/admin/forgot-password" className="section-link">Forgot password?</Link></div>
      </div>
    </div>
  );
}
