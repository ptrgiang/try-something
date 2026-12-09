import { expect, test, type Page } from "@playwright/test";
import { cleanup, createUser, sql, sqlJson, type TestUser } from "./helpers";

let submitter: TestUser;
let moderator: TestUser;

test.beforeAll(async () => {
  cleanup();
  submitter = await createUser("e2e-submitter", "Sam Submitter", "user");
  moderator = await createUser("e2e-moderator", "Mo Moderator", "moderator");
});

test.afterAll(() => cleanup());

async function signIn(page: Page, user: TestUser) {
  await page.context().clearCookies();
  await page.context().addCookies([{ ...user.cookie, httpOnly: true, sameSite: "Lax" }]);
}

async function waitForTurnstile(page: Page) {
  await expect(page.locator('[name="cf-turnstile-response"]')).toHaveValue(/.+/, { timeout: 20_000 });
}

const XSS = `<img src=x onerror="window.__xss=1">`;

async function pngFromBrowser(page: Page, width: number, height: number): Promise<Buffer> {
  const dataUrl = await page.evaluate(([w, h]) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d")!;
    g.fillStyle = "#ff6a45";
    g.fillRect(0, 0, w, h);
    return c.toDataURL("image/png");
  }, [width, height]);
  return Buffer.from(dataUrl.split(",")[1], "base64");
}

test.describe.configure({ mode: "serial" });

test("visitor can discover, search, surprise and save without signing in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Discover tools worth");
  await expect(page.locator(".grid .card")).toHaveCount(12);
  await page.getByRole("searchbox", { name: "Search tools" }).fill("json");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/explore\?q=json/);
  // Name matches rank above tools that only mention the term.
  await expect(page.locator(".grid .card h2").first()).toHaveText("JSON Crack");

  // Each word matches on its own, through synonyms: SVGOMG says "Shrink SVG files", not "compress".
  await page.goto("/explore?q=compress+svg");
  await expect(page.locator(".grid .card h2")).toHaveText(["SVGOMG"]);
  await page.goto("/explore?q=json");

  await page.locator(".card .save-btn").first().click();
  await expect(page.locator(".card .save-btn").first()).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.locator(".card .save-btn").first()).toHaveAttribute("aria-pressed", "true");

  const res = await page.goto("/surprise");
  expect(res?.status()).toBe(200);
  await expect(page).toHaveURL(/\/tools\/[a-z0-9-]+$/);
  const tryLink = page.getByRole("link", { name: /Try it on/ });
  await expect(tryLink).toHaveAttribute("target", "_blank");
  await expect(tryLink).toHaveAttribute("rel", /noopener/);
});

test("anonymous submit is gated and protected pages redirect to login", async ({ page }) => {
  await page.goto("/submit");
  await expect(page.getByRole("link", { name: "Sign in to continue" })).toBeVisible();
  await page.goto("/admin/submissions");
  await expect(page).toHaveURL(/\/login\?next=%2Fadmin%2Fsubmissions|\/login\?next=\/admin\/submissions/);
});

test("hearts need an account and update the real count", async ({ page }) => {
  await page.goto("/tools/excalidraw");
  await page.locator(".detail [data-like]").click();
  await expect(page).toHaveURL(/\/login\?next=%2Ftools%2Fexcalidraw/);

  sql(`DELETE FROM tool_like WHERE user_id = '${submitter.id}'`);
  await signIn(page, submitter);
  await page.goto("/tools/excalidraw");
  const heart = page.locator(".detail [data-like]");
  const count = heart.locator("[data-count]");
  const before = Number(await count.getAttribute("data-n"));
  // The count updates optimistically; reload only once the server has the heart.
  const saved = page.waitForResponse((r) => r.url().endsWith("/api/likes") && r.request().method() === "POST");
  await heart.click();
  await saved;
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await expect(count).toHaveText(String(before + 1));
  await page.reload();
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await expect(count).toHaveText(String(before + 1));
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", "false");
  await expect.poll(() => sqlJson(`SELECT 1 FROM tool_like WHERE user_id = '${submitter.id}'`).length).toBe(0);
});

test("cross-site form posts are rejected", async ({ request }) => {
  const res = await request.post("/submit", {
    headers: { origin: "https://evil.example", "content-type": "application/x-www-form-urlencoded", cookie: `${submitter.cookie.name}=${submitter.cookie.value}` },
    data: "origin=found&url=https://example.org",
  });
  expect(res.status()).toBe(403);
});

test("full flow: submit → needs changes → resubmit → approve → published", async ({ page }) => {
  // 1. Submitter files a submission (the found-it path), including an XSS payload in text.
  await signIn(page, submitter);
  await page.goto("/submit");
  await page.getByLabel("I found this").check();
  await page.getByLabel("Official URL").fill("https://excalidraw.com/?utm_source=e2e");
  await page.getByLabel("Product name").fill("E2E Sketch Pad");
  await page.getByLabel("One-line description").fill(`A whiteboard ${XSS}`);
  await page.getByLabel(/try in 30 seconds/).fill("Draw a box and an arrow");
  await page.getByLabel("Category").selectOption("create");
  await page.getByLabel(/^Tags/).fill("sketch, e2e");
  await waitForTurnstile(page);
  await page.getByRole("button", { name: "Submit for review" }).click();

  // Duplicate of an editorial seed (excalidraw.com) must be refused.
  await expect(page.getByText("already listed at /tools/excalidraw")).toBeVisible();

  // The form keeps the user's values after a server-side error; fix the URL and retry.
  await expect(page.getByLabel("Product name")).toHaveValue("E2E Sketch Pad");
  await page.getByLabel("Official URL").fill("https://excalidraw.com/e2e-unique-board");
  await waitForTurnstile(page);
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page).toHaveURL(/\/me\/submissions\?submitted=/);
  await expect(page.getByRole("status")).toContainText("pending review");
  await expect(page.locator("tbody tr").first()).toContainText("Pending");

  const [{ id }] = sqlJson<{ id: string }>("SELECT id FROM submission WHERE name = 'E2E Sketch Pad'");

  // 2. Not public yet, and a normal user can't reach admin.
  expect((await page.goto("/tools/e2e-sketch-pad"))?.status()).toBe(404);
  expect((await page.goto("/admin/submissions"))?.status()).toBe(403);
  expect((await page.goto(`/admin/submissions/${id}`))?.status()).toBe(403);

  // 3. Moderator requests changes with a reason.
  await signIn(page, moderator);
  await page.goto("/admin/submissions");
  await page.getByRole("link", { name: "E2E Sketch Pad" }).click();
  await expect(page.getByText("Submitted by a discoverer")).toBeVisible();
  await page.getByRole("button", { name: "Start review" }).click();
  await expect(page.getByRole("status")).toContainText("start review");
  await page.getByRole("button", { name: "Request changes" }).click();
  await expect(page.getByRole("alert")).toContainText("Add a reason");
  await page.getByLabel(/Reason/).fill("Please describe what the board does in plain words.");
  await page.getByRole("button", { name: "Request changes" }).click();
  await expect(page.locator(".status").first()).toHaveText("Needs changes");

  // 4. Another user cannot open someone else's submission.
  expect((await page.goto(`/me/submissions/${id}`))?.status()).toBe(404);

  // 5. Submitter sees the note, edits, resubmits.
  await signIn(page, submitter);
  await page.goto("/me/submissions");
  // The bell counts the review once, and opening the list clears it.
  await expect(page.getByRole("link", { name: "Notifications, 1 unread" })).toBeVisible();
  await page.getByRole("link", { name: "Notifications, 1 unread" }).click();
  await expect(page.locator(".notif.is-unread")).toHaveCount(1);
  await expect(page.locator(".notif").first()).toContainText("E2E Sketch Pad needs changes");
  await expect(page.locator(".notif").first()).toContainText("Please describe what the board does");
  await expect(page.getByRole("link", { name: "Notifications", exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator(".notif.is-unread")).toHaveCount(0);
  await page.goto("/me/submissions");
  await expect(page.locator("tbody")).toContainText("Please describe what the board does");
  await page.getByRole("link", { name: "Edit & resubmit" }).click();
  await page.getByLabel("One-line description").fill(`A hand-drawn style whiteboard ${XSS}`);
  // Adds a cover: resized in the browser, refused until the rights box is ticked.
  await page.getByLabel(/^Cover image/).setInputFiles({ name: "board.png", mimeType: "image/png", buffer: await pngFromBrowser(page, 900, 500) });
  await expect(page.locator("[data-cover-preview]")).toBeVisible();
  await waitForTurnstile(page);
  await page.getByRole("button", { name: "Save & resubmit for review" }).click();
  await expect(page.locator("[data-cover-error]")).toContainText("Confirm you may share this image");
  await page.getByLabel(/I have the right to share this image/).check();
  await page.getByRole("button", { name: "Save & resubmit for review" }).click();
  await expect(page.locator("tbody tr").first()).toContainText("Pending");
  expect(sqlJson<{ k: string }>(`SELECT image_key AS k FROM submission WHERE id = '${id}'`)[0].k).toMatch(/^sub\/.+\.(webp|jpg)$/);
  // Private until published: signed-out visitors can't see the upload.
  expect((await page.request.get(`/media/submission/${id}`)).status()).toBe(200);
  await page.context().clearCookies();
  expect((await page.request.get(`/media/submission/${id}`)).status()).toBe(404);

  // 6. Moderator approves and publishes.
  await signIn(page, moderator);
  await page.goto(`/admin/submissions/${id}`);
  await expect(page.getByAltText("Uploaded cover for E2E Sketch Pad")).toBeVisible();
  await expect(page.getByLabel("Publish with the uploaded cover")).toBeChecked();
  await page.getByRole("button", { name: "Approve & publish" }).click();
  await expect(page.getByRole("status")).toContainText("Published at /tools/e2e-sketch-pad");
  await expect(page.getByText(/Possible duplicate/)).toHaveCount(0);
  await expect(page.locator(".timeline li")).toHaveCount(5);
  await signIn(page, submitter);
  await page.goto("/me/submissions");
  const banner = page.locator(".celebrate");
  await expect(banner).toContainText("E2E Sketch Pad is live!");
  await expect(banner.getByRole("button", { name: "Share" })).toHaveAttribute("data-share", "/tools/e2e-sketch-pad");
  // A found tool has no badge page.
  await expect(banner.getByRole("link", { name: "Get a badge" })).toHaveCount(0);
  await page.goto("/me/notifications");
  await expect(banner).toContainText("E2E Sketch Pad is live!");
  await page.getByRole("link", { name: /E2E Sketch Pad is live/ }).click();
  await expect(page).toHaveURL(/\/tools\/e2e-sketch-pad$/);

  // 7. Public detail page renders, with escaped user text and discoverer credit.
  await page.context().clearCookies();
  const res = await page.goto("/tools/e2e-sketch-pad");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("E2E Sketch Pad");
  await expect(page.getByRole("link", { name: /^Try it on/ })).toHaveAttribute("href", /\?utm_source=trysometh\.ing&utm_medium=referral$/);
  await expect(page.locator(".lede").first()).toContainText("<img src=x");
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
  await expect(page.locator(".credits")).toContainText("Discovered by Sam Submitter");
  await expect(page.locator(".art-note")).toContainText("Cover image provided by the person who submitted");
  const [{ toolId }] = sqlJson<{ toolId: string }>("SELECT id AS toolId FROM tool WHERE slug = 'e2e-sketch-pad'");
  const cover = await page.request.get(`/media/tool/${toolId}`);
  expect(cover.status()).toBe(200);
  expect(cover.headers()["content-type"]).toMatch(/^image\/(webp|jpeg)$/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://trysometh.ing/tools/e2e-sketch-pad");
  const index = await (await page.request.get("/sitemap.xml")).text();
  expect(index).toContain("<sitemapindex");
  const sitemap = await (await page.request.get("/sitemaps/tools.xml")).text();
  expect(sitemap).toContain("/tools/e2e-sketch-pad");
  expect(sitemap).toContain(`<image:loc>https://trysometh.ing/media/tool/${toolId}</image:loc>`);
  const llms = await page.request.get("/llms.txt");
  expect(llms.headers()["content-type"]).toMatch(/^text\/plain/);
  expect(await llms.text()).toMatch(/^# Try Something\n\n> /);
  expect((await page.request.get("/favicon.ico")).status()).toBe(200);
});

test("moderator cannot approve their own submission", async ({ page }) => {
  await signIn(page, moderator);
  await page.goto("/submit");
  await page.getByLabel("I made this").check();
  await page.getByLabel("Official URL").fill("https://example.org/e2e-own");
  await page.getByLabel("Product name").fill("E2E Own Thing");
  await page.getByLabel("One-line description").fill("Something the moderator made");
  await page.getByLabel(/try in 30 seconds/).fill("Click the big button");
  await page.getByLabel("Category").selectOption("fun");
  await page.getByLabel(/^Tags/).fill("button, e2e");
  await waitForTurnstile(page);
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page).toHaveURL(/\/me\/submissions/);
  const [{ id }] = sqlJson<{ id: string }>("SELECT id FROM submission WHERE name = 'E2E Own Thing'");
  await page.goto(`/admin/submissions/${id}`);
  await expect(page.getByText("another moderator has to review it")).toBeVisible();
  await expect(page.getByRole("button", { name: "Approve & publish" })).toHaveCount(0);
  // Tampered form post is still refused server-side.
  const res = await page.request.post(`/admin/submissions/${id}`, {
    headers: { origin: new URL(page.url()).origin },
    form: { action: "approve", reason: "" },
  });
  expect(res.status()).toBe(403);
});

test("admin can approve their own submission", async ({ page }) => {
  const admin = await createUser("e2e-admin", "Ada Admin", "admin");
  await signIn(page, admin);
  await page.goto("/submit");
  await page.getByLabel("I made this").check();
  await page.getByLabel("Official URL").fill("https://example.org/e2e-admin-own");
  await page.getByLabel("Product name").fill("E2E Admin Thing");
  await page.getByLabel("One-line description").fill("Something the admin made");
  await page.getByLabel(/try in 30 seconds/).fill("Click the big button");
  await page.getByLabel("Category").selectOption("fun");
  await page.getByLabel(/^Tags/).fill("button, e2e");
  await waitForTurnstile(page);
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page).toHaveURL(/\/me\/submissions/);
  const [{ id }] = sqlJson<{ id: string }>("SELECT id FROM submission WHERE name = 'E2E Admin Thing'");
  await page.goto(`/admin/submissions/${id}`);
  await expect(page.getByText("As an admin you can review it yourself")).toBeVisible();
  await page.getByRole("button", { name: "Approve & publish" }).click();
  await expect(page.getByText(/Published at \/tools\//)).toBeVisible();
  const [row] = sqlJson<{ status: string; by: string }>(
    `SELECT t.status, t.submitted_by AS by FROM tool t JOIN submission s ON s.tool_id = t.id WHERE s.id = '${id}'`,
  );
  expect(row).toEqual({ status: "published", by: "e2e-admin" });
});

test("listing checks warn before the post, clear as the text is fixed, and can be sent as is", async ({ page }) => {
  await signIn(page, submitter);
  await page.goto("/submit");
  await page.getByLabel("I made this").check();
  await page.getByLabel("Official URL").fill("https://example.org/e2e-lint");
  await page.getByLabel("Product name").fill("E2E Lint Pad");
  const tagline = page.getByLabel("One-line description");
  await tagline.fill("Free sketch pad: draw, erase, export");
  await tagline.blur();
  await expect(page.locator("#tagline-warning")).toContainText('Leave out "free"');
  await expect(page.locator("#tagline-warning")).toContainText("one plain sentence");
  await page.getByLabel(/try in 30 seconds/).fill("Draw a circle and erase half of it.");
  await page.getByLabel("Category").selectOption("create");
  await waitForTurnstile(page);

  const count = () => sqlJson<{ n: number }>("SELECT COUNT(*) AS n FROM submission WHERE name = 'E2E Lint Pad'")[0].n;
  await page.getByRole("button", { name: "Submit for review" }).click();
  const summary = page.locator("[data-warning-summary]");
  await expect(summary).toBeFocused();
  await expect(summary).toContainText("One-line description");
  await expect(summary).toContainText("Tags");
  await expect(page).toHaveURL(/\/submit$/);
  expect(count()).toBe(0);

  // Fixing the text clears its warning while typing; the summary keeps what's left.
  await tagline.fill("Draw on a blank page and export it as a PNG.");
  await expect(page.locator("#tagline-warning")).toBeHidden();
  await expect(summary).not.toContainText("One-line description");
  await expect(summary).toContainText("Tags");

  await page.getByRole("button", { name: "Send as is" }).click();
  await expect(page).toHaveURL(/\/me\/submissions\?submitted=/);
  expect(count()).toBe(1);
});

test("a post that skipped the browser's checks gets them from the server", async ({ page }) => {
  await signIn(page, submitter);
  await page.goto("/submit");
  const form = {
    origin: "found",
    url: "https://example.org/e2e-lint-nojs",
    name: "E2E NoJS | Best Pad",
    tagline: "Free online pad, no sign-up",
    tryThis: "Draw a circle and erase half of it.",
    category: "create",
    tags: "",
  };
  const res = await page.request.post("/submit", { headers: { origin: new URL(page.url()).origin }, multipart: form });
  expect(res.status()).toBe(400);
  const html = await res.text();
  expect(html).toContain("Editors usually ask for a change here.");
  expect(html).toContain("Use just the product name");
  expect(html).toContain("Add two or three tags");
  // Refused before the bot check, so nothing is stored and no rate-limit slot is spent.
  expect(sqlJson<{ n: number }>("SELECT COUNT(*) AS n FROM submission WHERE url = 'https://example.org/e2e-lint-nojs'")[0].n).toBe(0);
});

test("over-long text stays whole, is flagged, and blocks the post instead of being cut", async ({ page }) => {
  await signIn(page, submitter);
  await page.goto("/submit");
  const tryThis = page.getByLabel(/try in 30 seconds/);
  const long = "Open it and let the reef settle, then tap the water to drop some food. ".repeat(4).trim();
  await tryThis.fill(long);
  await expect(tryThis).toHaveValue(long);
  await expect(page.locator("#tryThis + .char-count")).toHaveText(`${long.length} / 200 · ${long.length - 200} over`);
  await expect(tryThis).toHaveAttribute("aria-invalid", "true");

  const before = sqlJson<{ n: number }>("SELECT COUNT(*) AS n FROM submission")[0].n;
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(tryThis).toBeFocused();
  await expect(page).toHaveURL(/\/submit$/);
  expect(sqlJson<{ n: number }>("SELECT COUNT(*) AS n FROM submission")[0].n).toBe(before);

  await tryThis.fill("Tap the water to drop some food.");
  await expect(page.locator("#tryThis + .char-count")).toHaveText("32 / 200");
  await expect(tryThis).not.toHaveAttribute("aria-invalid", "true");
});

test("the submit page lists the common fixes and says what the picked category is for", async ({ page }) => {
  await signIn(page, submitter);
  await page.goto("/submit");
  const checklist = page.getByRole("list", { name: "Before you send" });
  await expect(checklist).toContainText("no account, credits or payment");
  await expect(checklist).toContainText("Build is for developer tools");
  await expect(checklist).toContainText('No "free", sign-up or pricing');

  const hint = page.locator("#category-hint");
  await expect(hint).toHaveText("Pick what it is. Build is for developer tools; games go in Play.");
  await page.getByLabel("Category").selectOption("build");
  await expect(hint).toContainText("Developer tools");
  await page.getByLabel("Category").selectOption("");
  await expect(hint).toHaveText("Pick what it is. Build is for developer tools; games go in Play.");

  // On a phone the checklist comes before the form, where it can still help.
  await page.setViewportSize({ width: 375, height: 800 });
  const listTop = (await checklist.boundingBox())!.y;
  const formTop = (await page.locator("[data-submission-form]").boundingBox())!.y;
  expect(listTop).toBeLessThan(formTop);
});

test("a person with three open submissions is told before filling in the form", async ({ page }) => {
  const busy = await createUser("e2e-busy", "Bea Busy", "user");
  const now = new Date().toISOString();
  sql(
    ["pending", "in_review", "needs_changes"]
      .map(
        (status, i) => `INSERT INTO submission (id, user_id, origin, url, canonical_key, name, tagline, try_this, category, status, created_at, updated_at)
          VALUES ('e2e-busy-${i}', '${busy.id}', 'made', 'https://example.com/busy-${i}', 'example.com/busy-${i}', 'E2E Busy ${i}', 'One of several open ones.', 'Click the thing.', 'play', '${status}', '${now}', '${now}');`,
      )
      .join(" "),
  );
  await signIn(page, busy);
  await page.goto("/submit");
  await expect(page.locator(".submit-limit .notice")).toContainText("You have 3 submissions waiting");
  await expect(page.getByRole("button", { name: "Submit for review" })).toHaveCount(0);

  sql(`UPDATE submission SET status = 'rejected' WHERE id = 'e2e-busy-0'`);
  await page.reload();
  await expect(page.getByRole("button", { name: "Submit for review" })).toBeVisible();
});
