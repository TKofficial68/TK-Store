# TK Store

TK Store is a guest-only storefront for free apps, games and digital files. Dark Neon is the default theme; guests can still select one of four themes and switch between English and Bengali. The Android/APK mark is an SVG recreation of the supplied logo artwork. Developer: **Mr TK** · [Email](mailto:tkofficial68@gmail.com) · [Telegram](https://t.me/tkParsonalChatBot).

## Demo listings

The six fictional listings are clearly marked **DEMO / Preview only**. They have no APK, no invented download statistics, and cannot start a download or accept ratings. They are real records in the current database, so the owner can delete them individually in **Admin → Apps** or **Admin → Games**. They do not come back automatically after deletion.

To add these samples to a fresh local database intentionally, run `node scripts/seed-demo.mjs` once after applying the schema. Do not run it again after deleting samples unless you want to restore them.

## Local setup

1. Install packages with `npm install`.
2. Provide a PostgreSQL `DATABASE_URL` in `.env` and apply the schema with `npx drizzle-kit push`.
3. Set `ADMIN_EMAIL`, `ADMIN_PASSWORD` and a long random `ADMIN_SESSION_SECRET` in `.env.local` (see `.env.example`). A private local credential file was generated for this preview; it is excluded from source control. Open it locally to view or rotate the initial owner password.
4. Start with `npm run dev`. The owner sign-in is `/admin/login`.

## Controls, performance and content protection

Theme, language, sorting and admin choices use TK Store's own touch- and keyboard-accessible menus. Uploads necessarily use the browser/operating system file chooser. Public text selection, normal copy/cut, context menus and image dragging are restricted; form fields remain editable. These measures deter casual copying, but no website can prevent screenshots, developer tools, or downloading content already delivered to a browser. Explicit copy-link controls were removed to follow the owner's no-copy request.

The home catalog is fetched in one bounded query rather than separate catalog requests, repeated card prefetching is disabled, and expensive per-card blur effects are reduced on mobile. Downloads over 128 MB are sent directly to the browser rather than buffered fully in memory; their completion cannot be verified by the page.

## Important deployment limitations

The current implementation uses **PostgreSQL via Drizzle**, server-side signed owner sessions, and **local disk storage**, because no Firebase project or credentials were provided to the runtime. It does **not** currently use Firestore, Firebase Authentication, or Firebase Cloud Storage. Local disk storage is not durable on Vercel and large uploads should not be deployed this way. The Firebase rules, indexes, and migration checklist are in `docs/firebase.md`; Firebase resources and the corresponding server integration must be configured and tested before claiming Firebase support or production readiness.

For Vercel, configure a durable database, a proper object-storage upload/delivery implementation, an owner authentication provider, and all required secrets in Vercel environment variables. Do not commit `.env.local` or expose server secrets in `NEXT_PUBLIC_` variables.

## Verification

```bash
npx next typegen
npm exec tsc -- --noEmit --pretty false
npm run build
```

`scripts/seed-demo.mjs` is optional and intentionally manual. The guest wishlist, recent views, local history, language, and theme are stored in the visitor's browser and may be lost if site data is cleared.
