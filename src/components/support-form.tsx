"use client";

import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";

export function SupportForm() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setBusy(true);
    setSent(false);
    setError("");
    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "support", name: form.get("name"), email: form.get("email"), message: form.get("message") }),
      });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error || "Could not send your message.");
      }
      formElement.reset();
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="support-form" onSubmit={submit}>
      <input name="name" placeholder="Your name" required maxLength={120} />
      <input name="email" type="email" placeholder="Email address" required maxLength={180} />
      <textarea name="message" placeholder="How can we help?" required maxLength={5000} />
      {error ? <p className="login-error" role="alert">{error}</p> : null}
      {sent ? <p className="status-pill" role="status">Thanks — your request was received.</p> : null}
      <button className="primary-button" disabled={busy} style={{ width: "fit-content" }}><Send size={15} /> {busy ? "Sending…" : "Send request"}</button>
    </form>
  );
}
