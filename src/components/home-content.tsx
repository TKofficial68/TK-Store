"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, Sparkles, ShieldCheck, Globe2, Camera, Headphones, NotebookPen, Wrench, Gamepad2, Layers, Bell, X } from "lucide-react";
import { BannerSlider } from "@/components/banner-slider";
import { ItemCard } from "@/components/item-card";
import { DeveloperCard } from "@/components/developer-card";
import { useStore } from "@/components/providers";
import { t, type TranslationKey } from "@/lib/i18n";
import type { BannerWithItem } from "@/lib/data";
import type { Category, Item } from "@/db/schema";

const categoryIcons: Record<string, typeof Camera> = {
  photography: Camera,
  "music-audio": Headphones,
  productivity: NotebookPen,
  tools: Wrench,
  games: Gamepad2,
};

function Section({ title, kicker, items, categories, href, quietEmpty = false }: { title: TranslationKey; kicker: string; items: Item[]; categories: Category[]; href: string; quietEmpty?: boolean }) {
  const { locale } = useStore();
  const map = new Map(categories.map((category) => [category.id, locale === "bn" && category.nameBn ? category.nameBn : category.name]));
  return (
    <section className="section-block">
      <div className="section-head">
        <div><span className="section-kicker">{kicker}</span><h2>{t(locale, title)}</h2></div>
        <Link href={href} className="section-link">{t(locale, "browseAll")} <ArrowUpRight size={15} /></Link>
      </div>
      {items.length ? (
        <div className="item-grid">{items.map((item) => <ItemCard key={item.id} item={item} categoryName={map.get(item.categoryId ?? -1)} />)}</div>
      ) : (
        <div className={`section-empty ${quietEmpty ? "quiet" : ""}`}><Sparkles size={17} /><span>{locale === "bn" ? "নতুন আইটেম শীঘ্রই এখানে দেখা যাবে।" : "New discoveries will appear here when they are published."}</span></div>
      )}
    </section>
  );
}

interface HomeContentProps {
  banners: BannerWithItem[];
  categories: Category[];
  featuredApps: Item[];
  trendingApps: Item[];
  featuredGames: Item[];
  latest: Item[];
  popularApps: Item[];
  popularGames: Item[];
  recentlyAdded: Item[];
  recommended: Item[];
  announcements: { id: number; title: string; body: string }[];
}

export function HomeContent({ banners, categories, featuredApps, trendingApps, featuredGames, latest, popularApps, popularGames, recentlyAdded, recommended, announcements }: HomeContentProps) {
  const { locale, settings } = useStore();
  const [dismissed, setDismissed] = useState<number[]>([]);
  const bn = locale === "bn";
  const hasDemo = [...featuredApps, ...featuredGames, ...latest].some((item) => item.isDemo);
  return (
    <div className="home-page">
      <div className="welcome-line"><span><span className="live-dot" /> {bn ? "আপনার ডিজিটাল জগতে স্বাগতম" : "WELCOME TO YOUR DIGITAL SPACE"}</span><span>{bn ? "TK Store-এ তৈরি" : "MADE FOR DISCOVERY"} ✦</span></div>
      {announcements.filter((entry) => !dismissed.includes(entry.id)).map((entry) => (
        <div className="announcement" key={entry.id} role="status"><Bell size={17} /><div><strong>{entry.title}</strong>{entry.body ? <span>{entry.body}</span> : null}</div><button type="button" onClick={() => setDismissed((ids) => [...ids, entry.id])} aria-label={locale === "bn" ? "বন্ধ করুন" : "Dismiss notification"}><X size={16} /></button></div>
      ))}
      <section className="hero-wrap">
        <div className="hero-copy">
          <div className="hero-content">
            <span className="hero-pill"><Sparkles size={14} /> {bn ? "সবার জন্য বিনামূল্যে" : "A LITTLE SOMETHING FOR EVERYONE"}</span>
            <h1>{bn ? <>নতুন কিছু <em>আবিষ্কার করুন।</em></> : <>Discover your next <em>favorite.</em></>}</h1>
            <p>{bn ? settings.website.taglineBn : settings.website.tagline}</p>
            <div className="hero-actions">
              <Link href="/apps" className="primary-button">{bn ? "অ্যাপ দেখুন" : "Explore apps"} <ArrowRight size={16} /></Link>
              <Link href="/games" className="hero-secondary-button">{bn ? "গেম দেখুন" : "Browse games"} <ArrowUpRight size={15} /></Link>
            </div>
            <div className="hero-trust">
              <span><ShieldCheck size={15} /> {bn ? "গেস্ট অ্যাক্সেস" : "Guest access"}</span>
              <span><Sparkles size={15} /> {bn ? "বিনামূল্যে" : "Always free"}</span>
              <span><Globe2 size={15} /> EN + বাংলা</span>
            </div>
          </div>
        </div>
        <BannerSlider banners={banners} intervalMs={settings.animations.sliderIntervalMs} />
      </section>
      {hasDemo ? <div className="demo-disclosure"><span className="demo-disclosure-dot" />{bn ? "DEMO লেখা আইটেমগুলো শুধু ডিজাইন দেখার নমুনা, এগুলোর ডাউনলোড নেই।" : "Items marked DEMO are sample previews only and do not contain download files."}</div> : null}

      <Section title="featuredApps" kicker={bn ? "পছন্দের সংগ্রহ" : "HANDPICKED FOR YOU"} items={featuredApps} categories={categories} href="/apps" />

      <Section title="trendingApps" kicker={bn ? "ট্রেন্ডিং" : "TRENDING NOW"} items={trendingApps} categories={categories} href="/apps" quietEmpty />

      <section className="section-block">
        <div className="section-head"><div><span className="section-kicker">{bn ? "পছন্দের বিভাগ" : "FIND YOUR CORNER"}</span><h2>{t(locale, "categories")}</h2></div><Link href="/categories" className="section-link">{t(locale, "browseAll")} <ArrowUpRight size={15} /></Link></div>
        {categories.length ? (
          <div className="category-grid">
            {categories.map((category) => {
              const Icon = categoryIcons[category.slug] || Layers;
              return <Link href={`/category/${category.slug}`} prefetch={false} key={category.id} className="category-card soft-card"><span className="category-orb" style={{ backgroundColor: category.color }}><Icon size={21} /></span><div><strong>{bn && category.nameBn ? category.nameBn : category.name}</strong><small>{category.description || (bn ? "সব দেখুন" : "Explore collection")}</small></div><ArrowUpRight size={17} /></Link>;
            })}
          </div>
        ) : <div className="section-empty"><Layers size={17} />{bn ? "এখনো কোনো বিভাগ নেই।" : "No categories yet."}</div>}
      </section>

      <Section title="featuredGames" kicker={bn ? "খেলার সময়" : "READY, SET, PLAY"} items={featuredGames} categories={categories} href="/games" />
      <Section title="latestUpdates" kicker={bn ? "নতুন কিছু দেখুন" : "FRESH FROM THE STORE"} items={latest.slice(0, 4)} categories={categories} href="/downloads" />
      <div className="popular-sections">
        <Section title="popularApps" kicker={bn ? "জনপ্রিয়" : "WHAT'S POPULAR"} items={popularApps.filter((item) => !item.isDemo && item.downloadCount > 0).slice(0, 4)} categories={categories} href="/downloads/apps" quietEmpty />
        <Section title="popularGames" kicker={bn ? "জনপ্রিয়" : "WHAT'S POPULAR"} items={popularGames.filter((item) => !item.isDemo && item.downloadCount > 0).slice(0, 4)} categories={categories} href="/downloads/games" quietEmpty />
      </div>
      <Section title="recentlyAdded" kicker={bn ? "সর্বশেষ সংযোজন" : "JUST ARRIVED"} items={recentlyAdded.slice(0, 4)} categories={categories} href="/downloads" />
      <Section title="recommended" kicker={bn ? "আপনার জন্য" : "MORE TO EXPLORE"} items={recommended.filter((item) => !item.isDemo)} categories={categories} href="/downloads" quietEmpty />
      <div className="section-block home-developer"><DeveloperCard variant="home" /></div>
    </div>
  );
}
