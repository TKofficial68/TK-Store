import Link from "next/link";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="brand-lockup" aria-label="TK Store home">
      <span className="logo-stage" aria-hidden="true">
        {/* The artwork follows the Android/APK logo supplied by TK Official. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/tk-logo.svg" className="logo-svg" alt="" />
      </span>
      {!compact ? (
        <span className="logo-words">
          <strong>TK <span>Store</span></strong>
          <em>YOUR DIGITAL SPACE</em>
        </span>
      ) : null}
    </Link>
  );
}
