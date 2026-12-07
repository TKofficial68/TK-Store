import { chromium } from "playwright";
import { strict as assert } from "node:assert";
import { readFileSync, existsSync } from "node:fs";
import dotenv from "dotenv";

const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const localEnv = existsSync(".env.local") ? dotenv.parse(readFileSync(".env.local")) : {};
const email = process.env.ADMIN_EMAIL || localEnv.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD || localEnv.ADMIN_PASSWORD;
const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const issues = [];
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await context.newPage();
page.on("pageerror", (error) => issues.push(error.message));

async function choose(target, label, value) {
  await target.getByRole("combobox", { name: label }).first().click();
  await target.locator(`.store-menu-option[data-value="${value}"]`).click();
}

try {
  const started = Date.now();
  await page.goto(base, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".item-card");
  await page.waitForTimeout(250);
  console.log(`Homepage DOM ready in ${Date.now() - started}ms`);
  assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
  assert.match(await page.title(), /TK Store/);
  assert.equal(await page.locator(".brand-lockup img").first().getAttribute("src"), "/tk-logo.svg");
  assert.ok(await page.locator(".demo-badge").count() >= 4);
  assert.equal(await page.locator("select").count(), 0, "Public controls must not use native selects");

  const protection = await page.evaluate(() => {
    const heading = document.querySelector(".hero-copy h1");
    const image = document.querySelector(".brand-lockup img");
    const input = document.querySelector(".header-search input");
    const make = (name) => new Event(name, { bubbles: true, cancelable: true });
    return {
      copyBlocked: !heading.dispatchEvent(make("copy")),
      cutBlocked: !heading.dispatchEvent(make("cut")),
      contextBlocked: !heading.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })),
      dragBlocked: !image.dispatchEvent(make("dragstart")),
      editableAllowed: input.dispatchEvent(make("copy")),
      selectStyle: getComputedStyle(heading).userSelect,
    };
  });
  assert.deepEqual(protection, { copyBlocked: true, cutBlocked: true, contextBlocked: true, dragBlocked: true, editableAllowed: true, selectStyle: "none" });

  const demoStart = await context.request.post(`${base}/api/downloads/demo-lumina-photos/start`, { data: {} });
  assert.equal(demoStart.status(), 409);
  assert.equal((await context.request.get(`${base}/api/admin/items`)).status(), 401);
  assert.equal((await context.request.post(`${base}/api/requests`, { headers: { Origin: "https://foreign.example" }, data: { name: "Test", email: "test@example.com", message: "test" } })).status(), 403);

  await page.locator('a.card-banner-link[href="/app/demo-lumina-photos"]').first().click();
  await page.waitForURL("**/app/demo-lumina-photos");
  await page.getByText("DEMO · PREVIEW ONLY").waitFor();
  await page.waitForTimeout(500);
  assert.equal(await page.locator(".get-button").count(), 0);
  assert.equal(await page.getByRole("button", { name: /copy link/i }).count(), 0);
  await page.getByRole("button", { name: "Share" }).click();
  await page.getByRole("dialog", { name: "Share this page" }).waitFor();
  assert.ok(await page.getByRole("dialog").getByRole("link", { name: /Telegram/ }).count());
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("dialog").count(), 0);
  await page.goBack();
  await page.locator('a[href="/category/photography"]').first().click();
  await page.getByRole("heading", { name: "Photography" }).waitFor();
  await page.goBack();
  await page.waitForURL(base + "/");
  await page.goForward();
  await page.waitForURL("**/category/photography");

  await page.goto(`${base}/apps`);
  await page.waitForSelector(".item-card");
  await choose(page, "Sort items", "name");
  const names = (await page.locator(".item-card .card-title").allInnerTexts()).map((name) => name.trim());
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
  const firstCard = page.locator(".item-card").first();
  const firstName = (await firstCard.locator(".card-title").innerText()).trim();
  await firstCard.locator(".wish-button").click();
  await page.goto(`${base}/wishlist`);
  await page.getByText(firstName, { exact: true }).waitFor();
  await page.reload();
  await page.getByText(firstName, { exact: true }).waitFor();

  await choose(page, "Theme", "ocean");
  await page.waitForFunction(() => document.documentElement.dataset.theme === "ocean");
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "ocean");
  for (const theme of ["emerald", "royal", "dark"]) {
    await choose(page, "Theme", theme);
    await page.waitForFunction((value) => document.documentElement.dataset.theme === value, theme);
  }
  const themeControl = page.getByRole("combobox", { name: "Theme" }).first();
  await themeControl.focus();
  await page.keyboard.press("ArrowDown");
  await page.getByRole("listbox", { name: "Theme" }).waitFor();
  await page.waitForTimeout(60);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.documentElement.dataset.theme === "emerald");
  await choose(page, "Theme", "dark");
  await page.getByRole("combobox", { name: "Theme" }).first().click();
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("listbox", { name: "Theme" }).count(), 0);
  await choose(page, "Language", "bn");
  await page.waitForFunction(() => document.documentElement.lang === "bn");
  await choose(page, "ভাষা", "en");
  await page.waitForFunction(() => document.documentElement.lang === "en");

  await page.goto(`${base}/search?q=Lumina`);
  await page.locator('.header-search input').fill("Echo");
  await page.locator('.header-search input').press("Enter");
  await page.waitForURL("**/search?q=Echo");
  await page.getByText("Echo Music", { exact: true }).first().waitFor();
  await page.locator(".route-progress").waitFor({ state: "hidden", timeout: 5000 });

  const mobileContext = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  const mobile = await mobileContext.newPage();
  mobile.on("pageerror", (error) => issues.push(error.message));
  await mobile.goto(base, { waitUntil: "domcontentloaded" });
  await mobile.waitForSelector(".item-card");
  await mobile.getByRole("combobox", { name: "Theme" }).click();
  assert.equal(await mobile.locator("select").count(), 0);
  await mobile.getByRole("listbox", { name: "Theme" }).waitFor();
  await mobile.getByRole("option", { name: "Ocean Blue" }).click();
  await mobile.waitForFunction(() => document.documentElement.dataset.theme === "ocean");
  await choose(mobile, "Theme", "dark");
  await mobile.getByRole("navigation", { name: "Mobile navigation" }).getByRole("link", { name: "Profile" }).click();
  await mobile.waitForURL("**/more");
  assert.ok(await mobile.locator('a[href="mailto:tkofficial68@gmail.com"]').count());
  assert.ok(await mobile.locator('a[href="https://t.me/tkParsonalChatBot"]').count());
  for (const path of ["/", "/home", "/apps", "/games", "/downloads", "/downloads/apps", "/downloads/games", "/categories", "/category/photography", "/search?q=Echo", "/wishlist", "/recent", "/history", "/support", "/about", "/privacy", "/terms", "/app/demo-lumina-photos", "/game/demo-neon-rally", "/more"]) {
    await mobile.setViewportSize({ width: 320, height: 720 });
    const response = await mobile.goto(`${base}${path}`, { waitUntil: "domcontentloaded" });
    assert.ok(response && response.status() < 400, `${path}: ${response?.status()}`);
    const sizes = await mobile.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));
    assert.ok(sizes.scroll <= sizes.width + 1, `${path} overflows at 320px: ${JSON.stringify(sizes)}`);
    assert.equal(await mobile.locator("select").count(), 0, `${path} contains a native select`);
  }

  const testEmail = `qa-${Date.now()}@example.test`;
  await page.goto(`${base}/support`);
  const faq = page.locator('.faq-item button').first();
  if (await faq.count()) {
    await faq.click();
    assert.equal(await faq.getAttribute('aria-expanded'), 'true');
    await faq.click();
    assert.equal(await faq.getAttribute('aria-expanded'), 'false');
  }
  await page.locator('input[name="name"]').fill("QA test");
  await page.locator('input[name="email"]').fill(testEmail);
  await page.locator('textarea[name="message"]').fill("Temporary support form test");
  await page.getByRole("button", { name: /send request/i }).click();
  await page.getByText("Thanks — your request was received.").waitFor();
  assert.equal(await page.locator('input[name="name"]').inputValue(), "");

  if (email && password) {
    await page.goto(`${base}/admin/login`);
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.getByRole("button", { name: /sign in/i }).click();
    await page.waitForURL("**/admin/dashboard", { timeout: 15000 });
    const settingsResponse = await context.request.get(`${base}/api/admin/settings`);
    const savedSettings = await settingsResponse.json();
    try {
      const changed = { ...savedSettings.design, radius: 18, cardStyle: "solid", iconStyle: "flat", showGlow: false, showGrid: false };
      assert.equal((await context.request.post(`${base}/api/admin/settings`, { data: { key: "design", value: changed } })).status(), 200);
      await page.goto(base);
      await page.waitForFunction(() => document.documentElement.dataset.cardStyle === "solid");
      assert.equal(await page.locator('html').getAttribute('data-icon-style'), 'flat');
      assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue('--radius')), '18px');
    } finally {
      await context.request.post(`${base}/api/admin/settings`, { data: { key: "design", value: savedSettings.design } });
    }
    const notificationTitle = `QA announcement ${Date.now()}`;
    const notificationResponse = await context.request.post(`${base}/api/admin/notifications`, { data: { title: notificationTitle, body: "Temporary notification" } });
    assert.equal(notificationResponse.status(), 201);
    const notification = await notificationResponse.json();
    try {
      await page.goto(base);
      await page.getByText(notificationTitle, { exact: true }).waitFor();
      await page.getByRole('button', { name: 'Dismiss notification' }).click();
      assert.equal(await page.getByText(notificationTitle, { exact: true }).count(), 0);
    } finally {
      await context.request.delete(`${base}/api/admin/messages/notifications/${notification.id}`);
    }
    for (const section of ["dashboard", "apps", "games", "uploads", "versions", "categories", "banners", "themes", "design", "animations", "navigation", "storage", "analytics", "security", "backup", "settings", "logs", "downloads", "reviews", "requests", "notifications", "language", "seo", "faq", "social", "deletion-jobs"]) {
      const response = await page.goto(`${base}/admin/${section}`, { waitUntil: "domcontentloaded" });
      assert.ok(response && response.status() < 400, `Admin ${section}: ${response?.status()}`);
      assert.equal(await page.locator("select").count(), 0, `Admin ${section} contains native select`);
    }
    await page.goto(`${base}/admin/apps`);
    await choose(page, "Kind", "game");
    assert.match(await page.getByRole("combobox", { name: "Kind" }).innerText(), /Game/);
    await choose(page, "Kind", "app");
    await page.goto(`${base}/admin/themes`);
    await choose(page, "Button style", "rounded");
    assert.match(await page.getByRole("combobox", { name: "Button style" }).innerText(), /Rounded/);
    await page.getByRole("combobox", { name: "Primary color" }).click();
    await page.locator('.store-menu-option[data-value="#0EA5E9"]').click();
    assert.equal(await page.locator(".color-field input[type=text]").first().inputValue(), "#0EA5E9");
    await page.goto(`${base}/admin/requests`);
    const requestRow = page.locator("tr").filter({ hasText: testEmail });
    await requestRow.locator("button.danger").click();
    await requestRow.waitFor({ state: "hidden" });

    const slug = `qa-download-${Date.now()}`;
    let itemId = null;
    let objectPath = null;
    try {
      const createdResponse = await context.request.post(`${base}/api/admin/items`, { data: { name: "Temporary QA file", slug, kind: "file", version: "1.0", isDemo: false, isPublished: true } });
      assert.equal(createdResponse.status(), 201, await createdResponse.text());
      const created = await createdResponse.json();
      itemId = created.id;
      const bytes = Buffer.from("TK Store download verification test\n");
      const upload = await context.request.post(`${base}/api/admin/upload`, { multipart: { purpose: "other", file: { name: "qa.txt", mimeType: "text/plain", buffer: bytes } } });
      assert.equal(upload.status(), 200, await upload.text());
      const uploaded = await upload.json();
      objectPath = uploaded.storagePath;
      const version = await context.request.post(`${base}/api/admin/versions`, { data: { itemId, version: "1.0", kind: "data", storagePath: objectPath, mode: "history", isCurrent: true } });
      assert.equal(version.status(), 201, await version.text());
      await page.goto(`${base}/file/${slug}/latest`);
      const get = page.locator(".detail-primary-actions .get-button");
      const box = await get.boundingBox();
      assert.ok(box);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(1300);
      await page.mouse.up();
      await page.getByText("Content copying is disabled").waitFor();
      let records = await (await context.request.get(`${base}/api/admin/items?kind=file`)).json();
      assert.equal(records.find((item) => item.id === itemId).downloadCount, 0, "Long press must not initiate a download");
      const [download] = await Promise.all([page.waitForEvent("download", { timeout: 15000 }), get.click()]);
      assert.deepEqual(readFileSync(await download.path()), bytes);
      await page.waitForTimeout(300);
      records = await (await context.request.get(`${base}/api/admin/items?kind=file`)).json();
      assert.equal(records.find((item) => item.id === itemId).downloadCount, 1);
    } finally {
      if (itemId) {
        const remove = await context.request.delete(`${base}/api/admin/items/${itemId}`, { data: { confirm: "DELETE" } });
        const result = await remove.json();
        assert.equal(result.ok, true, "Temporary record and storage object should be deleted");
        assert.equal((await context.request.get(`${base}/file/${slug}/latest`)).status(), 404);
        if (objectPath) assert.equal((await context.request.get(`${base}${objectPath}`)).status(), 404);
      }
    }

    for (const badUrl of ["http://github.com/robots.txt", "https://127.0.0.1/private", "https://example.com/"]) {
      const blocked = await context.request.post(`${base}/api/admin/import-url`, { data: { url: badUrl, purpose: "other" } });
      assert.equal(blocked.status(), 400, `Unsafe import should be blocked: ${badUrl}`);
    }
    const imported = await context.request.post(`${base}/api/admin/import-url`, { data: { url: "https://github.com/robots.txt", purpose: "other" }, timeout: 20000 });
    assert.equal(imported.status(), 200, `Allowlisted HTTPS import failed: ${await imported.text()}`);
    assert.ok((await imported.json()).contentLength > 0);

    let gameId = null;
    const gamePaths = [];
    try {
      const gameSlug = `qa-game-${Date.now()}`;
      const response = await context.request.post(`${base}/api/admin/items`, { data: { name: "Temporary QA game", slug: gameSlug, kind: "game", packageName: "com.tk.qa", isPublished: true } });
      assert.equal(response.status(), 201, await response.text());
      gameId = (await response.json()).id;
      const zip = Buffer.from("UEsFBgAAAAAAAAAAAAAAAAAAAAAAAA==", "base64");
      async function uploadArchive(name, purpose, mimeType) {
        const result = await context.request.post(`${base}/api/admin/upload`, { multipart: { purpose, file: { name, mimeType, buffer: zip } } });
        assert.equal(result.status(), 200, await result.text());
        const path = (await result.json()).storagePath;
        gamePaths.push(path);
        return path;
      }
      const oldApk = await uploadArchive("old.apk", "gameApk", "application/vnd.android.package-archive");
      const apkResponse = await context.request.post(`${base}/api/admin/versions`, { data: { itemId: gameId, version: "1.0", kind: "apk", storagePath: oldApk, packageName: "com.tk.qa", mode: "replace" } });
      assert.equal(apkResponse.status(), 201, await apkResponse.text());
      const oldVersion = await apkResponse.json();
      const obbPath = await uploadArchive("data.obb", "obb", "application/octet-stream");
      const obbResponse = await context.request.post(`${base}/api/admin/versions`, { data: { itemId: gameId, version: "1.0", kind: "obb", storagePath: obbPath, mode: "replace", isCurrent: true } });
      assert.equal(obbResponse.status(), 201, await obbResponse.text());
      const obb = await obbResponse.json();
      assert.equal(obb.isCurrent, false, "OBB must not replace the main APK");
      const currentBefore = await context.request.post(`${base}/api/downloads/${gameSlug}/start`, { data: {} });
      assert.equal((await currentBefore.json()).versionId, oldVersion.id);
      const newApk = await uploadArchive("new.apk", "gameApk", "application/vnd.android.package-archive");
      const mismatch = await context.request.post(`${base}/api/admin/versions`, { data: { itemId: gameId, version: "2.0", kind: "apk", storagePath: newApk, packageName: "wrong.package", mode: "replace" } });
      assert.equal(mismatch.status(), 400, "Mismatched package must not replace the old APK");
      assert.equal((await context.request.get(`${base}${oldApk}`)).status(), 200);
      const replacement = await context.request.post(`${base}/api/admin/versions`, { data: { itemId: gameId, version: "2.0", kind: "apk", storagePath: newApk, packageName: "com.tk.qa", mode: "replace" } });
      assert.equal(replacement.status(), 201, await replacement.text());
      assert.equal((await context.request.get(`${base}${oldApk}`)).status(), 404, "Old APK should be removed after activation");
      assert.equal((await context.request.get(`${base}${obbPath}`)).status(), 200, "OBB should survive APK replacement");
      const extra = await context.request.post(`${base}/api/downloads/${gameSlug}/start`, { data: { versionId: obb.id } });
      assert.equal(extra.status(), 200, "Additional OBB download should work");
    } finally {
      if (gameId) {
        const removed = await context.request.delete(`${base}/api/admin/items/${gameId}`, { data: { confirm: "DELETE" } });
        assert.equal((await removed.json()).ok, true);
        for (const path of gamePaths) assert.equal((await context.request.get(`${base}${path}`)).status(), 404);
      }
    }
  } else {
    console.log("Owner and upload/download tests skipped: ADMIN_EMAIL/ADMIN_PASSWORD are not configured.");
  }

  assert.deepEqual(issues, [], `Browser page errors: ${issues.join("; ")}`);
  console.log("PASS: custom controls, copy deterrents, themes, navigation, support, mobile layouts, admin routes, real upload/download and deletion.");
} finally {
  await browser.close();
}
