import { expect, test } from "@playwright/test";
import { BASE, createUser, sql, sqlJson } from "./helpers";

test.describe.configure({ mode: "serial" });

const EMAIL = "e2e-digest@example.com";

test.afterAll(() => {
  sql(`
    DELETE FROM digest_subscriber WHERE email = '${EMAIL}';
    DELETE FROM digest_issue WHERE subject LIKE 'E2E %';
    DELETE FROM moderation_event WHERE actor_id IN ('e2e-g-admin', 'e2e-g-mod');
    DELETE FROM "user" WHERE id IN ('e2e-g-admin', 'e2e-g-mod');
  `);
});

test("visitors can subscribe to weekly picks and unsubscribe in one click", async ({ page, request }) => {
  sql(`DELETE FROM digest_subscriber WHERE email = '${EMAIL}'; DELETE FROM app_rate_limit WHERE key LIKE 'digest:%';`);
  const cross = await request.post("/api/digest", {
    headers: { origin: "https://evil.example" },
    data: { email: EMAIL },
  });
  expect(cross.status()).toBe(403);

  await page.goto("/");
  const section = page.getByRole("region", { name: "5 things worth trying, once a week" });
  await section.getByLabel("Email address").fill(EMAIL);
  await section.getByRole("button", { name: "Subscribe" }).click();
  await expect(section.getByRole("status")).toContainText("You're on the list");

  const [sub] = sqlJson<{ token: string; status: string }>(`SELECT token, status FROM digest_subscriber WHERE email = '${EMAIL}'`);
  expect(sub.status).toBe("active");

  await page.goto(`/digest/unsubscribe?token=${encodeURIComponent(sub.token)}`);
  await page.getByRole("button", { name: "Confirm unsubscribe" }).click();
  await expect(page.getByRole("status")).toContainText("removed your address");
  expect(sqlJson<{ status: string }>(`SELECT status FROM digest_subscriber WHERE email = '${EMAIL}'`)[0].status).toBe("unsubscribed");
});

test("alias tag URLs 301-redirect to canonical tags and admins can merge tags", async ({ page }) => {
  const res = await page.request.get("/tags/drawings", { maxRedirects: 0 });
  expect(res.status()).toBe(301);
  expect(res.headers().location).toMatch(/\/tags\/drawing$/);

  const mod = await createUser("e2e-g-mod", "Merge Mod", "moderator");
  const before = sqlJson<{ tags: string }>(`SELECT tags FROM tool WHERE id = 'seed-kleki'`)[0].tags;
  sql(`UPDATE tool SET tags = '["e2e-old-tag","drawing"]' WHERE id = 'seed-kleki';`);
  try {
    await page.context().addCookies([{ ...mod.cookie, httpOnly: true, sameSite: "Lax" }]);
    await page.goto("/admin/tags");
    await page.getByLabel("Merge #e2e-old-tag into").fill("e2e-new-tag");
    await page.locator("#tag-e2e-old-tag").getByRole("button", { name: "Merge" }).click();
    await expect(page.getByRole("status")).toContainText("Merged #e2e-old-tag into #e2e-new-tag");
    const after = sqlJson<{ tags: string }>(`SELECT tags FROM tool WHERE id = 'seed-kleki'`)[0].tags;
    expect(JSON.parse(after)).toContain("e2e-new-tag");
    expect(JSON.parse(after)).not.toContain("e2e-old-tag");
  } finally {
    sql(`UPDATE tool SET tags = '${before.replace(/'/g, "''")}' WHERE id = 'seed-kleki';`);
  }
});

test("anonymous catalog pages carry edge cache headers while signed-in pages stay private", async ({ page }) => {
  const anon = await page.request.get(`${BASE}/explore`);
  expect(anon.status()).toBe(200);
  expect(anon.headers()["cache-control"]).toContain("s-maxage=300");
  expect(anon.headers().vary).toContain("Cookie");

  const admin = await createUser("e2e-g-admin", "Cache Admin", "admin");
  await page.context().addCookies([{ ...admin.cookie, httpOnly: true, sameSite: "Lax" }]);
  const authed = await page.goto("/explore");
  expect(authed?.headers()["cache-control"]).toContain("private, no-store");
});

test("maker pages stay out of the discovery funnel", async ({ page }) => {
  sql(`DELETE FROM visit_day; DELETE FROM funnel_source_daily WHERE source = 'e2e-maker-src'; DELETE FROM app_rate_limit WHERE key LIKE 'pv%';`);
  await page.context().clearCookies();
  await page.goto("/makers?utm_source=e2e-maker-src");
  await page.waitForTimeout(800);
  const rows = sqlJson<{ visits: number }>(`SELECT visits FROM funnel_source_daily WHERE source = 'e2e-maker-src'`);
  expect(rows).toEqual([]);
});
