"use client";

import Link from "next/link";
import { Heart, ArrowUpRight, Eye } from "lucide-react";
import { GetButton } from "@/components/get-button";
import { useStore } from "@/components/providers";
import { formatBytes, itemHref } from "@/lib/utils";
import { t } from "@/lib/i18n";
import type { Item } from "@/db/schema";

export function ItemCard({ item, categoryName }: { item: Item; categoryName?: string }) {
  const { locale, wishlist, toggleWishlist } = useStore();
  const saved = wishlist.includes(item.slug);
  const href = itemHref(item.kind, item.slug);
  const background = item.bannerPath ? { backgroundImage: `url(${item.bannerPath})` } : {};


  return (
    <article className="item-card soft-card">
      <div className={`card-banner ${item.bannerPath ? "has-image" : "neutral"}`} style={background}>
        <div className="banner-sheen" />
        <Link href={href} prefetch={false} className="card-banner-link" aria-label={`${item.name} — ${t(locale, "details")}`} />
        {item.isDemo ? <span className="demo-badge">{locale === "bn" ? "ডেমো" : "DEMO"}</span> : null}
        <button className={`wish-button ${saved ? "saved" : ""}`} onClick={() => toggleWishlist(item.slug)} aria-label={saved ? t(locale, "removeWishlist") : t(locale, "addWishlist")}>
          <Heart size={16} fill={saved ? "currentColor" : "none"} />
        </button>
        <div className="card-icon icon-3d">
          {item.iconPath ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.iconPath} alt="" loading="lazy" />
          ) : <span>{item.name.slice(0, 2).toUpperCase()}</span>}
        </div>
        <span className="kind-pill">{item.kind === "game" ? t(locale, "games") : item.kind === "file" ? t(locale, "files") : t(locale, "apps")}</span>
      </div>
      <div className="card-body">
        <div className="card-title-row">
          <Link href={href} prefetch={false} className="card-title">{locale === "bn" && item.nameBn ? item.nameBn : item.name}</Link>
        </div>
        <p className="card-meta">
          <span>{categoryName || t(locale, "category")}</span><span>·</span>
          {item.isDemo ? <span>{locale === "bn" ? "শুধু প্রিভিউ" : "Preview only"}</span> : <><span>v{item.version}</span><span>·</span><span>{formatBytes(item.fileSizeBytes)}</span></>}
        </p>
        <p className="card-desc">{item.shortDescription || item.description.slice(0, 110) || "—"}</p>
        <div className="card-actions">
          {item.isDemo ? (
            <Link href={href} prefetch={false} className="preview-button"><Eye size={15} /> {locale === "bn" ? "প্রিভিউ" : "Preview"}</Link>
          ) : <GetButton slug={item.slug} kind={item.kind} name={item.name} compact />}
          <Link href={href} prefetch={false} className="details-button">{t(locale, "details")} <ArrowUpRight size={15} /></Link>
        </div>
      </div>
    </article>
  );
}
