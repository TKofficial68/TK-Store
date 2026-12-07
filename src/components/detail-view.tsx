"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  CalendarDays, CheckCircle2, Download, ExternalLink, FileArchive, Heart, Mail, Send, X,
  Monitor, Package, Share2, ShieldCheck, Star, Tag, UserRound,
} from "lucide-react";
import { GetButton } from "@/components/get-button";
import { ItemCard } from "@/components/item-card";
import { useStore } from "@/components/providers";
import { formatBytes, formatDate, itemHref } from "@/lib/utils";
import { t } from "@/lib/i18n";
import type { Category, Item, VersionRow } from "@/db/schema";

function InfoRow({ icon: Icon, label, value }: { icon: typeof Tag; label: string; value: string }) {
  return (
    <div className="info-row">
      <span className="info-icon"><Icon size={17} /></span>
      <span className="info-label">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function DetailView({
  item,
  category,
  versions,
  related,
  rating,
  forcedVersionId,
}: {
  item: Item;
  category: Category | null;
  versions: VersionRow[];
  related: Item[];
  rating: { average: number; total: number } | null;
  forcedVersionId?: number;
}) {
  const { locale, wishlist, toggleWishlist, addRecent } = useStore();
  const [shareUrl, setShareUrl] = useState("");
  const saved = wishlist.includes(item.slug);
  const href = itemHref(item.kind, item.slug);
  const current = forcedVersionId
    ? versions.find((version) => version.id === forcedVersionId) ?? versions.find((version) => version.isCurrent) ?? versions[0]
    : versions.find((version) => version.isCurrent) ?? versions[0];
  const extras = versions.filter((version) => ["obb", "zip", "data"].includes(version.kind));

  useEffect(() => {
    addRecent({ slug: item.slug, at: Date.now(), kind: item.kind, name: item.name });
  }, [item.slug, item.kind, item.name, addRecent]);

  const share = () => setShareUrl(`${window.location.origin}${href}`);

  useEffect(() => {
    if (!shareUrl) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setShareUrl(""); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [shareUrl]);

  return (
    <div className="page-container detail-page">
      <nav className="breadcrumbs">
        <Link href="/">{t(locale, "home")}</Link><span>/</span>
        <Link href={item.kind === "game" ? "/games" : item.kind === "file" ? "/downloads" : "/apps"}>
          {item.kind === "game" ? t(locale, "games") : item.kind === "file" ? t(locale, "files") : t(locale, "apps")}
        </Link><span>/</span><span>{item.name}</span>
      </nav>

      <section className="detail-hero">
        <div className={`detail-banner ${item.bannerPath ? "" : "neutral"}`} style={item.bannerPath ? { backgroundImage: `url(${item.bannerPath})` } : undefined}>
          <div className="detail-banner-shine" />
        </div>
        <div className="detail-hero-body">
          <div className="detail-icon icon-3d hero-icon">
            {item.iconPath ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.iconPath} alt={`${item.name} icon`} />
            ) : (
              <span>{item.name.slice(0, 2).toUpperCase()}</span>
            )}
          </div>
          <div className="detail-heading">
            <div className="detail-badges">
              <span className="kind-pill">{item.kind}</span>
              {item.isDemo ? <span className="demo-pill">{locale === "bn" ? "ডেমো · শুধু প্রিভিউ" : "DEMO · PREVIEW ONLY"}</span> : <span className="free-badge">100% FREE</span>}
              {item.isFeatured && !item.isDemo ? <span className="featured-pill">✦ Featured</span> : null}
            </div>
            <h1>{locale === "bn" && item.nameBn ? item.nameBn : item.name}</h1>
            <p>{item.shortDescription}</p>
            <div className="detail-inline-meta">
              <span><UserRound size={15} /> {item.developer}</span>
              {!item.isDemo ? <span><Tag size={15} /> v{item.version}</span> : null}
              {!item.isDemo && item.downloadCount > 0 ? <span><Download size={15} /> {item.downloadCount.toLocaleString()}</span> : null}
              {rating ? <span><Star size={15} fill="currentColor" /> {rating.average.toFixed(1)} ({rating.total})</span> : null}
            </div>
          </div>
          <div className="detail-primary-actions">
            {item.isDemo ? <span className="demo-notice-inline">{locale === "bn" ? "শুধু দেখার জন্য" : "Preview only"}</span> : <GetButton slug={item.slug} kind={item.kind} name={item.name} versionId={current?.id} />}
            <button className="soft-action" onClick={share} aria-label={t(locale, "share")}><Share2 size={18} /></button>
            <button className={`soft-action ${saved ? "saved" : ""}`} onClick={() => toggleWishlist(item.slug)} aria-label={t(locale, "addWishlist")}>
              <Heart size={18} fill={saved ? "currentColor" : "none"} />
            </button>
          </div>
        </div>
      </section>

      <div className="detail-layout">
        <div className="detail-main-column">
          <section className="content-card">
            <h2>About {item.name}</h2>
            <p className="long-text">{item.description || item.shortDescription || "No description supplied by the owner."}</p>
          </section>

          {item.screenshotPaths.length ? (
            <section className="content-card">
              <h2>Screenshots</h2>
              <div className="screenshot-grid">
                {item.screenshotPaths.map((path, index) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={`${path}-${index}`} src={path} alt={`${item.name} screenshot ${index + 1}`} loading="lazy" />
                ))}
              </div>
            </section>
          ) : null}

          {item.whatsNew ? (
            <section className="content-card"><h2>{t(locale, "whatsNew")}</h2><p className="long-text">{item.whatsNew}</p></section>
          ) : null}

          {item.requirements || item.androidCompatibility || item.installInstructions ? (
            <section className="content-card">
              <h2>{t(locale, "requirements")}</h2>
              {item.androidCompatibility ? <p className="long-text">Android: {item.androidCompatibility}</p> : null}
              {item.requirements ? <p className="long-text">{item.requirements}</p> : null}
              {item.installInstructions ? (
                <div className="instruction-box"><strong>{t(locale, "install")}</strong><p className="long-text">{item.installInstructions}</p></div>
              ) : null}
            </section>
          ) : null}

          {extras.length ? (
            <section className="content-card">
              <h2>{item.kind === "game" ? "Game data & OBB" : "Additional files"}</h2>
              <div className="version-list">
                {extras.map((version) => (
                  <div className="version-row" key={version.id}>
                    <FileArchive size={18} />
                    <div><strong>{version.label || version.kind.toUpperCase()}</strong><span>v{version.version} · {formatBytes(version.fileSizeBytes)}</span></div>
                    {version.installInstructions ? <small>{version.installInstructions}</small> : null}
                    {!item.isDemo ? <GetButton slug={item.slug} kind={item.kind} name={`${item.name} ${version.label || version.kind.toUpperCase()}`} versionId={version.id} compact /> : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {versions.length > 1 ? (
            <section className="content-card">
              <h2>Versions</h2>
              <div className="version-list">
                {versions.map((version) => (
                  <div className="version-row" key={version.id}>
                    <Package size={18} />
                    <div><strong>v{version.version}</strong><span>{formatBytes(version.fileSizeBytes)} · {formatDate(version.createdAt)}</span></div>
                    {version.isCurrent ? <span className="current-tag">Current</span> : (
                      <GetButton slug={item.slug} kind={item.kind} name={`${item.name} v${version.version}`} versionId={version.id} compact />
                    )}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {!item.isDemo ? <ReviewForm slug={item.slug} /> : null}
        </div>

        <aside className="detail-side-column">
          <section className="content-card spec-card">
            <h2>Information</h2>
            <InfoRow icon={Tag} label={t(locale, "category")} value={locale === "bn" && category?.nameBn ? category.nameBn : category?.name || "—"} />
            {current?.hostingProvider ? <InfoRow icon={ExternalLink} label="File host" value={current.hostingProvider} /> : null}
            {!item.isDemo ? <InfoRow icon={Monitor} label="Compatibility" value={item.androidCompatibility || "Not specified"} /> : null}
            {!item.isDemo ? <InfoRow icon={Package} label={t(locale, "size")} value={formatBytes(item.fileSizeBytes)} /> : null}
            {!item.isDemo ? <InfoRow icon={CalendarDays} label={t(locale, "released")} value={formatDate(item.releaseDate || item.publishedAt)} /> : null}
            <InfoRow icon={CalendarDays} label={t(locale, "updated")} value={formatDate(item.updatedAt)} />
            {item.permissions ? <InfoRow icon={ShieldCheck} label={t(locale, "permissions")} value={item.permissions} /> : null}
            {current?.sha256 ? (
              <div className="hash-box"><ShieldCheck size={16} /><div><strong>{t(locale, "verifiedHash")}</strong><code>{current.sha256}</code></div></div>
            ) : null}
            {item.officialWebsite ? (
              <a className="official-link" href={item.officialWebsite} target="_blank" rel="noreferrer noopener">
                {t(locale, "externalLink")} <ExternalLink size={15} />
              </a>
            ) : null}
          </section>

          <section className="content-card download-card-side">
            <CheckCircle2 size={26} />
            {item.isDemo ? (
              <><h3>{locale === "bn" ? "ডেমো প্রিভিউ" : "Demo preview"}</h3><p>{locale === "bn" ? "এটি শুধু ডিজাইন দেখার জন্য একটি নমুনা। কোনো ডাউনলোড ফাইল নেই।" : "This is a sample listing for viewing the design. No download file is attached."}</p></>
            ) : (
              <><h3>{t(locale, "free")}</h3><p>No account, no payment, no subscription. Downloads are tracked only when initiated.</p><GetButton slug={item.slug} kind={item.kind} name={item.name} versionId={current?.id} /></>
            )}
          </section>
        </aside>
      </div>

      {shareUrl ? (
        <div className="share-layer" onClick={(event) => { if (event.target === event.currentTarget) setShareUrl(""); }}>
          <section className="share-panel" role="dialog" aria-modal="true" aria-labelledby="share-heading">
            <button className="share-close" onClick={() => setShareUrl("")} aria-label="Close"><X size={18} /></button>
            <span className="section-kicker">TK STORE</span>
            <h2 id="share-heading">{locale === "bn" ? "শেয়ার করুন" : "Share this page"}</h2>
            <p>{locale === "bn" ? "পছন্দের মাধ্যমে শেয়ার করুন।" : "Choose how you would like to share this page."}</p>
            <a href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(item.name)}`} target="_blank" rel="noopener noreferrer" onClick={() => setShareUrl("")}><Send size={17} /> Telegram <ExternalLink size={14} /></a>
            <a href={`mailto:?subject=${encodeURIComponent(item.name)}&body=${encodeURIComponent(shareUrl)}`} onClick={() => setShareUrl("")}><Mail size={17} /> Email <ExternalLink size={14} /></a>
          </section>
        </div>
      ) : null}
      {related.length ? (
        <section className="section-block">
          <div className="section-head"><h2>{t(locale, "related")}</h2></div>
          <div className="item-grid">
            {related.map((entry) => <ItemCard key={entry.id} item={entry} categoryName={category?.name} />)}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function ReviewForm({ slug }: { slug: string }) {
  const { locale, notify } = useStore();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const response = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, rating, comment }),
    });
    const data = (await response.json()) as { message?: string; error?: string };
    notify(response.ok ? data.message || "Review submitted" : data.error || "Could not submit", response.ok ? "success" : "error");
    if (response.ok) setComment("");
    setBusy(false);
  };

  return (
    <section className="content-card review-card">
      <h2>Rate this item</h2>
      <p className="muted">{t(locale, "noRatings")}</p>
      <form onSubmit={submit}>
        <div className="stars">
          {[1, 2, 3, 4, 5].map((value) => (
            <button type="button" key={value} onClick={() => setRating(value)} aria-label={`${value} stars`}>
              <Star size={22} fill={value <= rating ? "currentColor" : "none"} />
            </button>
          ))}
        </div>
        <textarea value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Your review" required minLength={3} maxLength={2000} />
        <button className="primary-button" disabled={busy}>Submit review</button>
      </form>
    </section>
  );
}
