"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, Eye } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { GetButton } from "@/components/get-button";
import { useStore } from "@/components/providers";
import { t } from "@/lib/i18n";
import { formatBytes, itemHref } from "@/lib/utils";

interface SliderBanner {
  id: number;
  title: string;
  subtitle: string | null;
  imagePath: string | null;
  item: {
    slug: string;
    kind: string;
    name: string;
    shortDescription: string;
    version: string;
    fileSizeBytes: number;
    iconPath: string | null;
    bannerPath: string | null;
    isDemo: boolean;
  } | null;
}

export function BannerSlider({ banners, intervalMs }: { banners: SliderBanner[]; intervalMs: number }) {
  const { locale, settings } = useStore();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const touchStart = useRef<number | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [banners.length]);

  useEffect(() => {
    const update = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    if (banners.length < 2 || paused || hovered || focused || !visible || !tabVisible || !settings.animations.bannerSlider) return;
    const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced && settings.animations.reducedMotionRespect) return;
    const id = window.setInterval(() => setIndex((value) => (value + 1) % banners.length), Math.max(3000, intervalMs || 6500));
    return () => window.clearInterval(id);
  }, [banners.length, paused, hovered, focused, visible, tabVisible, intervalMs, settings.animations.bannerSlider, settings.animations.reducedMotionRespect]);

  if (!banners.length) return <EmptyState title={t(locale, "noBanners")} description={t(locale, "noBannersText")} />;

  const go = (direction: number) => setIndex((value) => (value + direction + banners.length) % banners.length);
  const current = banners[index] ?? banners[0];
  const href = current.item ? itemHref(current.item.kind, current.item.slug) : "/downloads";

  return (
    <div
      className="banner-slider"
      ref={root}
      data-in-view={visible && tabVisible}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return;
        const delta = event.changedTouches[0].clientX - touchStart.current;
        if (Math.abs(delta) > 45) go(delta > 0 ? -1 : 1);
        touchStart.current = null;
      }}
    >
      <div
        className={`slider-surface ${current.imagePath || current.item?.bannerPath ? "has-image" : ""}`}
        style={{ backgroundImage: current.imagePath ? `url(${current.imagePath})` : current.item?.bannerPath ? `url(${current.item.bannerPath})` : undefined }}
        key={current.id}
      >
        <div className="slider-glow" />
        <div className="slider-copy">
          <span className="slider-eyebrow">✦ {current.item?.isDemo ? (locale === "bn" ? "ডেমো হাইলাইট" : "DEMO HIGHLIGHT") : (locale === "bn" ? "বিশেষ হাইলাইট" : "FEATURED HIGHLIGHT")}</span>
          <h2>{current.title}</h2>
          <p>{current.subtitle || current.item?.shortDescription}</p>
          <div className="slider-meta">
            {current.item?.isDemo ? <span>{locale === "bn" ? "শুধু প্রিভিউ" : "Preview only"}</span> : current.item ? <><span>v{current.item.version}</span><span>{formatBytes(current.item.fileSizeBytes)}</span><span>{t(locale, "free")}</span></> : null}
          </div>
          <div className="slider-actions">
            {current.item ? (
              current.item.isDemo ? <Link href={href} className="preview-button slider-preview"><Eye size={15} /> {locale === "bn" ? "প্রিভিউ দেখুন" : "View preview"}</Link> : <><GetButton slug={current.item.slug} kind={current.item.kind} name={current.item.name} /><Link href={href} className="slider-details">{t(locale, "details")} →</Link></>
            ) : null}
          </div>
        </div>
        <div className="slider-icon-stage" aria-hidden="true">
          <div className="slider-icon-halo" />
          <div className="slider-icon icon-3d large">
            {current.item?.iconPath ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={current.item.iconPath} alt="" />
            ) : <span>{current.title.slice(0, 2).toUpperCase()}</span>}
          </div>
        </div>
      </div>
      {banners.length > 1 ? (
        <div className="slider-controls">
          <button onClick={() => go(-1)} aria-label="Previous banner"><ChevronLeft size={19} /></button>
          <div className="slider-dots">
            {banners.map((banner, dotIndex) => <button key={banner.id} className={dotIndex === index ? "active" : ""} onClick={() => setIndex(dotIndex)} aria-label={`Go to banner ${dotIndex + 1}`} aria-current={dotIndex === index ? "true" : undefined} />)}
          </div>
          <button onClick={() => setPaused(!paused)} aria-label={paused ? t(locale, "play") : t(locale, "pause")}>{paused ? <Play size={17} /> : <Pause size={17} />}</button>
          <button onClick={() => go(1)} aria-label="Next banner"><ChevronRight size={19} /></button>
        </div>
      ) : null}
    </div>
  );
}
