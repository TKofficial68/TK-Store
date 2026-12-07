"use client";

import { useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { Download, X, RotateCcw, CheckCircle2, AlertCircle } from "lucide-react";
import { useStore } from "@/components/providers";
import { t } from "@/lib/i18n";

const currentTimestamp = () => Date.now();

type Phase = "idle" | "starting" | "downloading" | "verifying" | "started" | "completed" | "failed" | "cancelled";

interface StartResponse {
  deliveryUrl: string;
  external: boolean;
  versionId: number;
  version: string;
  fileSizeBytes: number;
  sha256: string | null;
  filename: string;
  eventId: number;
  eventToken: string;
  error?: string;
}

export function GetButton({
  slug,
  name,
  versionId,
  compact = false,
}: {
  slug: string;
  kind: string;
  name: string;
  versionId?: number;
  compact?: boolean;
}) {
  const { locale, notify, addHistory } = useStore();
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [externalFallback, setExternalFallback] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);
  const xhr = useRef<XMLHttpRequest | null>(null);
  const startController = useRef<AbortController | null>(null);
  const cancelled = useRef(false);
  const lastRequest = useRef<{ body: StartResponse; xhrOpen: boolean } | null>(null);

  const sendEvent = async (eventType: string, id?: number) => {
    const ticket = lastRequest.current?.body;
    if (!ticket?.eventId || !ticket.eventToken) return;
    await fetch(`/api/downloads/${slug}/event`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventType, versionId: id, eventId: ticket.eventId, eventToken: ticket.eventToken }),
    }).catch(() => undefined);
  };

  const beginDownload = async () => {
    longPressed.current = false;
    setError("");
    setExternalFallback("");
    lastRequest.current = null;
    setProgress(null);
    setPhase("starting");
    cancelled.current = false;
    const controller = new AbortController();
    startController.current = controller;
    try {
      const response = await fetch(`/api/downloads/${slug}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ versionId }),
        signal: controller.signal,
      });
      const data = (await response.json()) as StartResponse;
      if (!response.ok || !data.deliveryUrl) throw new Error(data.error || "Download could not start.");
      if (cancelled.current) return;
      lastRequest.current = { body: data, xhrOpen: !data.external };
      addHistory({ slug, version: data.version, at: currentTimestamp(), name });
      if (data.external) {
        setExternalFallback(data.deliveryUrl);
        const anchor = document.createElement("a");
        anchor.href = data.deliveryUrl;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        setPhase("started");
        window.setTimeout(() => setPhase((current) => current === "started" ? "idle" : current), 8000);
        return;
      }
      // Large files use the browser's native transfer instead of buffering an entire APK in RAM.
      if (data.fileSizeBytes > 128 * 1024 * 1024) {
        const anchor = document.createElement("a");
        anchor.href = data.deliveryUrl;
        anchor.download = data.filename;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        setPhase("started");
        window.setTimeout(() => setPhase("idle"), 4500);
        return;
      }
      runInternalDownload(data);
    } catch (cause) {
      if (controller.signal.aborted || cancelled.current) return;
      setError(cause instanceof Error ? cause.message : "Download failed.");
      setPhase("failed");
      await sendEvent("failed", versionId);
    } finally {
      if (startController.current === controller) startController.current = null;
    }
  };

  const runInternalDownload = (data: StartResponse) => {
    const request = new XMLHttpRequest();
    xhr.current = request;
    request.open("GET", data.deliveryUrl, true);
    request.responseType = "blob";
    setPhase("downloading");
    request.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        setProgress(Math.min(100, Math.max(0, Math.round((event.loaded / event.total) * 100))));
      } else {
        setProgress(null);
      }
    };
    request.onload = async () => {
      if (cancelled.current) return;
      if (request.status < 200 || request.status >= 300) {
        setError(`Server returned ${request.status}.`);
        setPhase("failed");
        void sendEvent("failed", data.versionId);
        return;
      }
      setPhase("verifying");
      const blob = request.response as Blob;
      if (data.sha256 && crypto.subtle) {
        try {
          const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
          if (cancelled.current) return;
          const actual = Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
          if (actual !== data.sha256.toLowerCase()) {
            setError("Integrity check failed: the received file does not match the stored hash.");
            setPhase("failed");
            void sendEvent("failed", data.versionId);
            return;
          }
        } catch {
          // Verification unavailable in this browser; continue without claiming verification.
        }
      }
      if (cancelled.current) return;
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = data.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
      void sendEvent("completed", data.versionId);
      setProgress(100);
      setPhase("completed");
      window.setTimeout(() => setPhase("idle"), 2400);
    };
    request.onerror = () => {
      setError("Network error. Check your connection and retry.");
      setPhase("failed");
      void sendEvent("failed", data.versionId);
    };
    request.onabort = () => {
      setPhase("cancelled");
      void sendEvent("cancelled", data.versionId);
    };
    request.send();
  };

  const cancel = () => {
    cancelled.current = true;
    startController.current?.abort();
    xhr.current?.abort();
    xhr.current = null;
    setPhase("cancelled");
    window.setTimeout(() => setPhase("idle"), 1800);
  };

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    longPressed.current = false;
    timer.current = setTimeout(() => {
      longPressed.current = true;
      notify(locale === "bn" ? "কনটেন্ট কপি করা বন্ধ আছে" : "Content copying is disabled", "info");
    }, 1200);
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };
  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (longPressed.current) {
      longPressed.current = false;
      return;
    }
    void beginDownload();
  };

  const active = phase !== "idle";
  return (
    <>
      <button
        type="button"
        className={`get-button ${compact ? "compact" : ""} ${active ? "busy" : ""}`}
        onClick={onClick}
        onPointerDown={onPointerDown}
        onPointerUp={clearTimer}
        onPointerCancel={clearTimer}
        onPointerLeave={clearTimer}
        onContextMenu={(event) => event.preventDefault()}
        aria-label={`${t(locale, "get")} ${name}`}
      >
        <Download size={compact ? 15 : 17} strokeWidth={2.2} />
        <span>{t(locale, "get")}</span>
      </button>

      {active ? (
        <div className="download-overlay" role="dialog" aria-modal="true" aria-label="Download status">
          <div className="download-card">
            <button className="cancel-circle" onClick={cancel} aria-label={t(locale, "cancel")}>
              <X size={19} />
            </button>
            <div className="download-mark"><Download size={30} /></div>
            <p className="download-label">
              {phase === "starting" ? t(locale, "loading") : phase === "downloading" ? "Downloading" : phase === "verifying" ? "Verifying" : phase === "started" ? t(locale, "downloadStarted") : phase === "completed" ? t(locale, "completed") : phase === "failed" ? t(locale, "failed") : t(locale, "cancelled")}
            </p>
            <h3>{name}</h3>
            <div className={`progress-capsule ${phase}`}>
              <div className="progress-fill" style={{ width: `${progress ?? (phase === "completed" ? 100 : 0)}%` }}>
                <span className="progress-wave" />
              </div>
              <span className="progress-value">
                {progress !== null ? `${progress}%` : phase === "completed" ? <CheckCircle2 size={17} /> : phase === "failed" ? <AlertCircle size={17} /> : "—"}
              </span>
            </div>
            <p className="download-detail">
              {phase === "completed"
                ? "File received. Your browser will handle saving it."
                : phase === "started"
                  ? "The browser started the transfer. Completion cannot be verified here."
                : phase === "failed"
                  ? error
                  : progress === null
                    ? "Native transfer — exact progress is not exposed."
                    : "Transferring file bytes…"}
            </p>
            {phase === "started" && externalFallback ? (
              <div className="download-actions"><a href={externalFallback} target="_blank" rel="noopener noreferrer" className="secondary-button">Open download link</a></div>
            ) : null}
            {phase === "failed" || phase === "cancelled" ? (
              <div className="download-actions">
                <button onClick={() => void beginDownload()}><RotateCcw size={15} /> {t(locale, "retry")}</button>
                <button onClick={() => setPhase("idle")}>Close</button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
