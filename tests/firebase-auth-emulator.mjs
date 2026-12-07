import { strict as assert } from "node:assert";
import { initializeApp as initializeAdminApp } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { initializeApp } from "@firebase/app";
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword, signOut } from "@firebase/auth";
import { chromium } from "playwright";
import { mkdir, stat, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import dotenv from "dotenv";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";

dotenv.config({ path: ".env", quiet: true });

if (!process.env.FIREBASE_AUTH_EMULATOR_HOST || process.env.NODE_ENV === "production") throw new Error("This test may only run against the local Firebase Auth emulator.");
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3101";
const projectId = process.env.FIREBASE_PROJECT_ID || "demo-tk-store";
const uid = process.env.FIREBASE_ADMIN_UID || "local-owner-test";
const admin = getAdminAuth(initializeAdminApp({ projectId }, "test-admin"));
const app = initializeApp({ apiKey: "emulator-only", authDomain: "localhost", projectId, appId: "emulator-only" }, "test-client");
const auth = getAuth(app);
connectAuthEmulator(auth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`, { disableWarnings: true });
const ownerEmail = `owner-${Date.now()}@example.test`;
const otherEmail = `other-${Date.now()}@example.test`;
const password = "Local-emulator-only-password-42";
const testIp = `198.18.${Math.floor(Math.random() * 240)}.${Math.floor(Math.random() * 240) + 1}`;
let itemId;
let ownerCookie;
let legacyItemId;
let legacyFile;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const database = drizzle(pool);
async function expectStatus(response, expected, label) {
  if (response.status !== expected) throw new Error(`${label}: expected ${expected}, got ${response.status}: ${await response.text()}`);
}

async function signInToken(email) {
  await signOut(auth).catch(() => undefined);
  const result = await signInWithEmailAndPassword(auth, email, password);
  return result.user.getIdToken(true);
}
async function login(token) {
  return fetch(`${base}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json", origin: base, "x-forwarded-for": testIp, "user-agent": "tk-store-regression" }, body: JSON.stringify({ idToken: token }) });
}
async function api(path, cookie, options = {}) {
  return fetch(`${base}${path}`, { ...options, headers: { origin: base, "x-forwarded-for": testIp, "user-agent": "tk-store-regression", ...(cookie ? { cookie } : {}), ...(options.body ? { "content-type": "application/json" } : {}), ...(options.headers || {}) } });
}

try {
  await admin.createUser({ uid, email: ownerEmail, password });
  const other = await admin.createUser({ email: otherEmail, password });
  await admin.setCustomUserClaims(other.uid, { owner: true });
  assert.equal((await api("/api/admin/items")).status, 401, "Anonymous admin access must fail");
  assert.equal((await login(await signInToken(otherEmail))).status, 403, "A different UID must be rejected even with an owner claim");
  assert.equal((await login(await signInToken(ownerEmail))).status, 403, "Owner UID without claim must be rejected");
  await admin.setCustomUserClaims(uid, { owner: true });
  const response = await login(await signInToken(ownerEmail));
  await expectStatus(response, 200, "Owner login");
  const cookie = response.headers.get("set-cookie")?.split(";")[0];
  ownerCookie = cookie;
  assert.ok(cookie?.startsWith("tk_firebase_session="), "A server-side Firebase session cookie should be set");
  assert.equal((await api("/api/auth/session", cookie)).status, 200);
  assert.equal((await (await api("/api/auth/session", cookie)).json()).authenticated, true);
  const initialSettings = await (await api("/api/admin/settings", cookie)).json();
  const invalidSettings = await api("/api/admin/settings", cookie, { method: "POST", body: JSON.stringify({ key: "design", value: { ...initialSettings.design, radius: -2 } }) });
  assert.equal(invalidSettings.status, 400, "Invalid settings must be rejected");
  assert.equal((await (await api("/api/admin/settings", cookie)).json()).design.radius, initialSettings.design.radius);
  const backup = await api("/api/admin/backup", cookie);
  assert.equal(backup.status, 200);
  const snapshot = await backup.json();
  assert.ok(Array.isArray(snapshot.items) && Array.isArray(snapshot.reviews) && Array.isArray(snapshot.downloadEvents));
  const missingConfirm = await api("/api/admin/backup", cookie, { method: "POST", body: JSON.stringify({ version: 2, items: [] }) });
  assert.equal(missingConfirm.status, 400, "Restore must require explicit confirmation");
  const rollbackSlug = `qa-rollback-${Date.now()}`;
  const invalidBackup = { version: 2, items: [], categories: [{ id: 2000000000, name: "Temporary rollback category", slug: rollbackSlug }], versions: [{ id: 2000000000, itemId: 1999999999, version: "1" }] };
  const rollback = await api("/api/admin/backup", cookie, { method: "POST", headers: { "x-tk-restore-confirm": "RESTORE" }, body: JSON.stringify(invalidBackup) });
  assert.equal(rollback.status, 400, "Conflicting restore should fail");
  const categoryAfterRollback = await (await api("/api/admin/categories", cookie)).json();
  assert.equal(categoryAfterRollback.some((category) => category.slug === rollbackSlug), false, "Failed restore must roll back completely");
  const emptyRestore = await api("/api/admin/backup", cookie, { method: "POST", headers: { "x-tk-restore-confirm": "RESTORE" }, body: JSON.stringify({ version: 2, items: [] }) });
  assert.equal(emptyRestore.status, 200, await emptyRestore.text());
  assert.equal((await api("/api/admin/categories")).status, 401, "Admin category endpoint must be protected");
  let tempCategoryId;
  let tempAppId;
  const pageIds = [];
  try {
    const suffix = Date.now();
    const categorySlug = `qa-category-${suffix}`;
    const appSlug = `qa-app-${suffix}`;
    const categoryResponse = await api("/api/admin/categories", cookie, { method: "POST", body: JSON.stringify({ name: "Temporary QA category", slug: categorySlug, kind: "app" }) });
    await expectStatus(categoryResponse, 201, "Create temporary category");
    tempCategoryId = (await categoryResponse.json()).id;
    const appResponse = await api("/api/admin/items", cookie, { method: "POST", body: JSON.stringify({ name: "Temporary QA application", slug: appSlug, kind: "app", categoryId: tempCategoryId, isPublished: false, isFeatured: true, isTrending: true }) });
    await expectStatus(appResponse, 201, "Create temporary app");
    tempAppId = (await appResponse.json()).id;
    assert.equal((await api(`/app/${appSlug}`)).status, 404, "Draft app must not be public");
    const invalidEdit = await api(`/api/admin/items/${tempAppId}`, cookie, { method: "PATCH", body: JSON.stringify({ name: "" }) });
    assert.equal(invalidEdit.status, 400, "Invalid app edits should fail without a server crash");
    const publish = await api(`/api/admin/items/${tempAppId}`, cookie, { method: "PATCH", body: JSON.stringify({ name: "Temporary QA application updated", isPublished: true }) });
    assert.equal(publish.status, 200);
    const appPage = await api(`/app/${appSlug}`);
    assert.equal(appPage.status, 200);
    assert.match(await appPage.text(), /Temporary QA application updated/);
    const categoryPage = await api(`/category/${categorySlug}`);
    assert.match(await categoryPage.text(), /Temporary QA application updated/);
    const searchPage = await api(`/search?q=${encodeURIComponent("Temporary QA application updated")}`);
    assert.match(await searchPage.text(), /Temporary QA application updated/);
    const review = await api("/api/reviews", null, { method: "POST", body: JSON.stringify({ slug: appSlug, rating: 5, comment: "Temporary QA review" }) });
    assert.equal(review.status, 200);
    const unpublish = await api(`/api/admin/items/${tempAppId}`, cookie, { method: "PATCH", body: JSON.stringify({ isPublished: false }) });
    assert.equal(unpublish.status, 200);
    assert.equal((await api(`/app/${appSlug}`)).status, 404, "Unpublished app must not be public");
  } finally {
    if (tempAppId) await api(`/api/admin/items/${tempAppId}`, cookie, { method: "DELETE", body: JSON.stringify({ confirm: "DELETE" }) }).catch(() => undefined);
    if (tempCategoryId) await api(`/api/admin/categories/${tempCategoryId}`, cookie, { method: "DELETE" }).catch(() => undefined);
  }

  try {
    const legacySlug = `qa-legacy-${Date.now()}`;
    const createdLegacy = await api("/api/admin/items", cookie, { method: "POST", body: JSON.stringify({ name: "Temporary legacy file test", slug: legacySlug, kind: "file", isPublished: false }) });
    await expectStatus(createdLegacy, 201, "Create legacy test item");
    legacyItemId = (await createdLegacy.json()).id;
    const name = `qa-${randomUUID()}.bin`;
    const objectPath = `/api/files/${name}`;
    legacyFile = path.join(process.cwd(), "public", "uploads", name);
    await mkdir(path.dirname(legacyFile), { recursive: true });
    await writeFile(legacyFile, "legacy-download-test", { flag: "wx" });
    const versionRows = await database.execute(sql`insert into versions (item_id, version, kind, storage_path, file_size_bytes, is_current) values (${legacyItemId}, '1.0', 'data', ${objectPath}, 20, true) returning id`);
    const legacyVersionId = Number(versionRows.rows[0].id);
    assert.equal((await api(objectPath)).status, 404, "Draft binary must not be publicly accessible");
    assert.equal((await api(`/uploads/${name}`)).status, 404, "Legacy public folder must redirect to protected delivery");
    assert.equal((await api(`/api/downloads/stream/${legacyVersionId}`)).status, 404, "Draft version must not stream");
    assert.equal((await api(`/api/admin/items/${legacyItemId}`, cookie, { method: "PATCH", body: JSON.stringify({ isPublished: true }) })).status, 200);
    const partial = await api(`/api/downloads/stream/${legacyVersionId}`, null, { headers: { range: "bytes=0-3" } });
    assert.equal(partial.status, 206);
    assert.equal(await partial.text(), "lega");
    assert.equal((await api(`/api/downloads/stream/${legacyVersionId}`, null, { headers: { range: "bytes=9-1" } })).status, 416);
    assert.equal((await api(objectPath)).status, 404, "Published binary must still use the download stream");
    const initiated = await api(`/api/downloads/${legacySlug}/start`, null, { method: "POST", body: "{}" });
    await expectStatus(initiated, 200, "Start legacy transfer");
    const ticket = await initiated.json();
    const completed = await api(`/api/downloads/${legacySlug}/event`, null, { method: "POST", body: JSON.stringify({ eventType: "completed", versionId: legacyVersionId, eventId: ticket.eventId, eventToken: ticket.eventToken }) });
    assert.equal(completed.status, 200);
    const conflict = await api(`/api/downloads/${legacySlug}/event`, null, { method: "POST", body: JSON.stringify({ eventType: "failed", versionId: legacyVersionId, eventId: ticket.eventId, eventToken: ticket.eventToken }) });
    assert.equal(conflict.status, 409);
    const deleted = await api(`/api/admin/items/${legacyItemId}`, cookie, { method: "DELETE", body: JSON.stringify({ confirm: "DELETE" }) });
    assert.equal((await deleted.json()).ok, true);
    legacyItemId = undefined;
    assert.equal(await stat(legacyFile).then(() => true).catch(() => false), false, "Legacy object should be deleted");
    legacyFile = undefined;
  } finally {
    if (legacyItemId) await api(`/api/admin/items/${legacyItemId}`, cookie, { method: "DELETE", body: JSON.stringify({ confirm: "DELETE" }) }).catch(() => undefined);
    if (legacyFile) await unlink(legacyFile).catch(() => undefined);
    legacyItemId = undefined;
    legacyFile = undefined;
  }

  for (const unsafe of ["http://github.com/robots.txt", "https://127.0.0.1/test", "https://example.com/file.apk"]) {
    const blocked = await api("/api/admin/import-url", cookie, { method: "POST", body: JSON.stringify({ url: unsafe, purpose: "other" }) });
    assert.equal(blocked.status, 400, `Unsafe URL must be blocked: ${unsafe}`);
  }
  assert.equal((await api("/api/admin/upload", cookie, { method: "POST" })).status, 410, "New local uploads must be disabled");
  const slug = `qa-firebase-${Date.now()}`;
  const created = await api("/api/admin/items", cookie, { method: "POST", body: JSON.stringify({ name: "Temporary Firebase auth test", slug, kind: "file", isPublished: false, isTrending: false }) });
  await expectStatus(created, 201, "Create temporary item");
  itemId = (await created.json()).id;
  assert.equal((await api(`/file/${slug}/latest`)).status, 404, "Draft must remain private");
  const version = await api("/api/admin/versions", cookie, { method: "POST", body: JSON.stringify({ itemId, version: "1.0", kind: "data", externalUrl: "https://github.com/robots.txt", hostingProvider: "GitHub", mode: "history", isCurrent: true }) });
  await expectStatus(version, 201, "Save external version");
  const linked = await version.json();
  assert.equal(linked.hostingProvider, "GitHub");
  assert.ok(linked.fileSizeBytes > 0);
  const published = await api(`/api/admin/items/${itemId}`, cookie, { method: "PATCH", body: JSON.stringify({ isPublished: true, isTrending: true }) });
  assert.equal(published.status, 200);
  assert.equal((await api(`/file/${slug}/latest`)).status, 200);
  let firstTicket;
  for (let index = 0; index < 2; index++) {
    const start = await api(`/api/downloads/${slug}/start`, null, { method: "POST", body: "{}" });
    await expectStatus(start, 200, "Start download");
    const ticket = await start.json();
    assert.equal(ticket.external, true);
    firstTicket ||= ticket;
  }
  const eventPath = `/api/downloads/${slug}/event`;
  assert.equal((await api(eventPath, null, { method: "POST", body: JSON.stringify({ eventType: "completed", versionId: linked.id }) })).status, 400);
  assert.equal((await api(eventPath, null, { method: "POST", body: JSON.stringify({ eventType: "completed", versionId: linked.id, eventId: firstTicket.eventId, eventToken: "A".repeat(43) }) })).status, 403);
  assert.equal((await api(eventPath, null, { method: "POST", body: JSON.stringify({ eventType: "completed", versionId: linked.id, eventId: firstTicket.eventId, eventToken: firstTicket.eventToken }) })).status, 400, "External completion must not be claimed");
  const failedReport = await api(eventPath, null, { method: "POST", body: JSON.stringify({ eventType: "failed", versionId: linked.id, eventId: firstTicket.eventId, eventToken: firstTicket.eventToken }) });
  assert.equal(failedReport.status, 200);
  const duplicateReport = await api(eventPath, null, { method: "POST", body: JSON.stringify({ eventType: "failed", versionId: linked.id, eventId: firstTicket.eventId, eventToken: firstTicket.eventToken }) });
  assert.equal((await duplicateReport.json()).duplicate, true);
  const itemsResponse = await api("/api/admin/items?kind=file", cookie);
  const records = await itemsResponse.json();
  assert.equal(records.find((item) => item.id === itemId).downloadCount, 1, "Repeated starts within one minute must not inflate the count");

  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const browserErrors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const page = await context.newPage();
    page.on("pageerror", (error) => browserErrors.push(error.message));
    await page.goto(base, { waitUntil: "domcontentloaded" });
    await page.locator(".item-card").first().waitFor();
    await page.waitForFunction(() => document.documentElement.dataset.contentProtection === "active");
    assert.equal(await page.locator("select").count(), 0);
    const blocked = await page.evaluate(() => {
      const heading = document.querySelector(".hero-copy h1");
      const input = document.querySelector(".header-search input");
      return { copy: !heading.dispatchEvent(new Event("copy", { bubbles: true, cancelable: true })), context: !heading.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })), editable: input.dispatchEvent(new Event("copy", { bubbles: true, cancelable: true })) };
    });
    assert.deepEqual(blocked, { copy: true, context: true, editable: true });
    await page.getByRole("combobox", { name: "Theme" }).click();
    await page.getByRole("option", { name: "Ocean Blue" }).click();
    await page.waitForFunction(() => document.documentElement.dataset.theme === "ocean");
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.theme === "ocean");
    await page.getByRole("combobox", { name: "Theme" }).click();
    await page.getByRole("option", { name: "Dark Neon" }).click();
    await page.getByRole("combobox", { name: "Language" }).click();
    await page.getByRole("option", { name: "বাংলা" }).click();
    await page.waitForFunction(() => document.documentElement.lang === "bn");
    await page.getByRole("combobox", { name: "ভাষা" }).click();
    await page.getByRole("option", { name: "English" }).click();
    await page.waitForFunction(() => document.documentElement.lang === "en");
    await page.goto(`${base}/apps`);
    const firstCard = page.locator(".item-card").first();
    const savedName = (await firstCard.locator(".card-title").innerText()).trim();
    await firstCard.locator(".wish-button").click();
    await page.goto(`${base}/wishlist`);
    await page.getByText(savedName, { exact: true }).waitFor();
    await page.goto(`${base}/search?q=Lumina`);
    await page.locator(".header-search input").fill("Echo");
    await page.locator(".header-search input").press("Enter");
    await page.waitForURL("**/search?q=Echo");
    await page.getByText("Echo Music", { exact: true }).first().waitFor();
    await page.locator(".route-progress").waitFor({ state: "hidden", timeout: 5000 });

    await page.goto(`${base}/admin/forgot-password`);
    await page.locator('input[name="email"]').fill(ownerEmail);
    await page.getByRole("button", { name: "Send reset email" }).click();
    await page.getByText(/password reset email has been sent/i).waitFor();
    await page.goto(`${base}/admin/login`);
    await page.locator('input[type="email"]').fill(ownerEmail);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL("**/admin/dashboard", { timeout: 20000 });
    for (const section of ["dashboard", "apps", "games", "uploads", "versions", "categories", "banners", "themes", "design", "animations", "navigation", "storage", "analytics", "security", "backup", "settings", "logs", "downloads", "reviews", "requests", "notifications", "language", "seo", "faq", "social", "deletion-jobs"]) {
      const result = await page.goto(`${base}/admin/${section}`, { waitUntil: "domcontentloaded" });
      assert.ok(result && result.status() < 400, `Admin ${section} should load`);
      assert.equal(await page.locator("select").count(), 0);
    }
    await page.goto(`${base}/admin/versions`);
    await page.getByRole("combobox", { name: "File kind" }).click();
    assert.ok(await page.getByRole("option", { name: "XAPK" }).count());
    assert.ok(await page.getByRole("option", { name: "APKM" }).count());
    await page.getByRole("option", { name: "XAPK" }).click();
    await page.goto(`${base}/file/${slug}/latest`);
    page.on("popup", (popup) => { void popup.close().catch(() => undefined); });
    await page.locator(".detail-primary-actions .get-button").click();
    await page.getByText("Download started").waitFor();
    assert.ok(await page.getByRole("link", { name: "Open download link" }).count());

    const mobileContext = await browser.newContext({ viewport: { width: 320, height: 720 }, isMobile: true, hasTouch: true });
    const mobile = await mobileContext.newPage();
    mobile.on("pageerror", (error) => browserErrors.push(error.message));
    for (const route of ["/", "/apps", "/games", "/downloads", "/categories", "/category/photography", "/search?q=Echo", "/wishlist", "/recent", "/history", "/support", "/about", "/privacy", "/terms", "/app/demo-lumina-photos", "/game/demo-neon-rally", "/more"]) {
      const result = await mobile.goto(`${base}${route}`, { waitUntil: "domcontentloaded" });
      assert.ok(result && result.status() < 400, `${route} should load`);
      const dimensions = await mobile.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));
      assert.ok(dimensions.scroll <= dimensions.width + 1, `${route} overflows at 320px`);
    }
    await mobile.goto(`${base}/more`);
    assert.ok(await mobile.locator('a[href="mailto:tkofficial68@gmail.com"]').count());
    assert.ok(await mobile.locator('a[href="https://t.me/tkParsonalChatBot"]').count());
    await mobile.goto(base);
    await mobile.getByRole("combobox", { name: "Theme" }).click();
    await mobile.getByRole("listbox", { name: "Theme" }).waitFor();
    await mobile.getByRole("option", { name: "Dark Neon" }).click();
    assert.deepEqual(browserErrors, [], `Browser errors: ${browserErrors.join("; ")}`);
  } finally { await browser.close(); }

  const removed = await api(`/api/admin/items/${itemId}`, cookie, { method: "DELETE", body: JSON.stringify({ confirm: "DELETE" }) });
  assert.equal((await removed.json()).ok, true);
  itemId = undefined;
  assert.equal((await api(`/file/${slug}/latest`)).status, 404);
  await new Promise((resolve) => setTimeout(resolve, 1200));
  const logout = await api("/api/auth/logout", cookie, { method: "POST" });
  assert.equal(logout.status, 200);
  assert.equal((await logout.json()).revoked, true);
  assert.equal((await (await api("/api/auth/session", cookie)).json()).authenticated, false, "Revoked session must not remain authenticated");
  console.log("PASS: local Firebase Auth emulator owner UID/claim, revocation, admin CRUD, external URL and download deduplication.");
} finally {
  if (itemId && ownerCookie) await api(`/api/admin/items/${itemId}`, ownerCookie, { method: "DELETE", body: JSON.stringify({ confirm: "DELETE" }) }).catch(() => undefined);
  await signOut(auth).catch(() => undefined);
  await Promise.all([admin.deleteUser(uid).catch(() => undefined), admin.getUserByEmail(otherEmail).then((user) => admin.deleteUser(user.uid)).catch(() => undefined)]);
  await pool.end();
}
