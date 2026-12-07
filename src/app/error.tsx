"use client";

import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";
import { useEffect } from "react";

export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("TK Store page error:", error); }, [error]);
  return (
    <div className="page-container">
      <div className="empty-state">
        <div className="empty-orb"><AlertCircle size={30} /></div>
        <h3>This page couldn&apos;t load</h3>
        <p>Please try again. Your browser preferences and saved items have not been removed.</p>
        <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 18, flexWrap: "wrap" }}>
          <button className="primary-button" onClick={reset}><RefreshCw size={15} /> Try again</button>
          <Link href="/" className="secondary-button">Back to home</Link>
        </div>
      </div>
    </div>
  );
}
