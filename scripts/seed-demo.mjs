import "dotenv/config";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

// Explicitly run once when a visual preview is wanted. The app never reseeds on page load,
// so deleting a demo through the owner panel is permanent unless this script is run again.
const categoryData = [
  { name: "Photography", nameBn: "ফটোগ্রাফি", slug: "photography", description: "Create and capture", color: "#F57895", kind: "app", order: 1 },
  { name: "Music & Audio", nameBn: "সংগীত ও অডিও", slug: "music-audio", description: "Find your rhythm", color: "#A78BFA", kind: "app", order: 2 },
  { name: "Productivity", nameBn: "প্রোডাক্টিভিটি", slug: "productivity", description: "Make space for ideas", color: "#34D399", kind: "app", order: 3 },
  { name: "Tools", nameBn: "টুলস", slug: "tools", description: "Useful everyday helpers", color: "#38BDF8", kind: "app", order: 4 },
  { name: "Games", nameBn: "গেম", slug: "games", description: "Explore and play", color: "#FB923C", kind: "game", order: 5 },
];

const demos = [
  { slug: "demo-lumina-photos", name: "Lumina Photos", nameBn: "লুমিনা ফটোস", kind: "app", category: "photography", art: "lumina", short: "A little inspiration for your creative moments.", desc: "Demo preview only. This sample listing illustrates what a photography app could look like in TK Store. No application or download file is attached." },
  { slug: "demo-echo-music", name: "Echo Music", nameBn: "ইকো মিউজিক", kind: "app", category: "music-audio", art: "echo", short: "Bring a little more rhythm to your day.", desc: "Demo preview only. This sample listing demonstrates a music app card and detail page. It is not a real downloadable app." },
  { slug: "demo-focus-notes", name: "Focus Notes", nameBn: "ফোকাস নোটস", kind: "app", category: "productivity", art: "focus", short: "A simple space for your next big idea.", desc: "Demo preview only. Explore this sample productivity listing to see how app information appears in the store. There is no downloadable file." },
  { slug: "demo-orbit-tools", name: "Orbit Tools", nameBn: "অরবিট টুলস", kind: "app", category: "tools", art: "orbit", short: "Everyday essentials in one neat space.", desc: "Demo preview only. This is a fictional example of a tools listing, created for previewing the store. It has no download file." },
  { slug: "demo-neon-rally", name: "Neon Rally", nameBn: "নিয়ন র‍্যালি", kind: "game", category: "games", art: "rally", short: "An imagined arcade adventure in neon.", desc: "Demo preview only. This fictional game listing shows how a game page could look. No APK, OBB, or game data is attached." },
  { slug: "demo-pixel-garden", name: "Pixel Garden", nameBn: "পিক্সেল গার্ডেন", kind: "game", category: "games", art: "garden", short: "A peaceful little world to imagine.", desc: "Demo preview only. This fictional game listing is here to preview the design. There is no downloadable game attached." },
];

try {
  for (const category of categoryData) {
    await db.execute(sql`
      insert into categories (name, name_bn, slug, description, color, kind, sort_order)
      values (${category.name}, ${category.nameBn}, ${category.slug}, ${category.description}, ${category.color}, ${category.kind}, ${category.order})
      on conflict (slug) do nothing
    `);
  }
  for (const demo of demos) {
    await db.execute(sql`
      insert into items (slug, kind, name, name_bn, short_description, description, category_id, developer, version,
                         icon_path, banner_path, is_published, is_featured, is_demo, published_at)
      values (${demo.slug}, ${demo.kind}, ${demo.name}, ${demo.nameBn}, ${demo.short}, ${demo.desc},
              (select id from categories where slug = ${demo.category}), 'TK Store Demo', 'Preview',
              ${`/demo/${demo.art}-icon.svg`}, ${`/demo/${demo.art}-banner.svg`}, true, true, true, now())
      on conflict (slug) do nothing
    `);
  }
  for (const banner of [
    { slug: "demo-lumina-photos", title: "A little space to create.", subtitle: "Take a look around with this sample app preview.", art: "lumina", priority: 20 },
    { slug: "demo-neon-rally", title: "Find your next adventure.", subtitle: "Explore a sample game in your new digital space.", art: "rally", priority: 10 },
  ]) {
    await db.execute(sql`
      insert into banners (item_id, title, subtitle, image_path, priority, is_active)
      select id, ${banner.title}, ${banner.subtitle}, ${`/demo/${banner.art}-banner.svg`}, ${banner.priority}, true
      from items where slug = ${banner.slug} and is_demo = true
      and not exists (select 1 from banners where banners.item_id = items.id and banners.title = ${banner.title})
    `);
  }
  console.log("Added marked preview-only demo records; no download files or statistics were fabricated.");
} finally {
  await pool.end();
}
