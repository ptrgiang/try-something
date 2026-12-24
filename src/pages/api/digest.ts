import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { subscribeDigest } from "../../lib/db";
import { rateLimit } from "../../lib/rate-limit";
import { clientKey, isSameOrigin } from "../../lib/util";
import { cleanEmail } from "../../lib/validation";

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });

export const POST: APIRoute = async ({ request }) => {
  if (!isSameOrigin(request)) return json({ error: "Cross-site requests are not allowed." }, 403);
  let emailRaw: unknown = "";
  let trap = "";
  const ct = request.headers.get("content-type") ?? "";
  if (ct.includes("application/json")) {
    const body = (await request.json().catch(() => null)) as { email?: unknown; company?: unknown } | null;
    emailRaw = body?.email;
    trap = typeof body?.company === "string" ? body.company.trim() : "";
  } else {
    const form = await request.formData().catch(() => null);
    emailRaw = form?.get("email");
    trap = String(form?.get("company") ?? "").trim();
  }
  // Honeypot: bots that fill hidden fields get a quiet success without touching D1.
  if (trap) return json({ ok: true, message: "You're on the list! One short email a week, unsubscribe anytime." });

  const ip = clientKey(request.headers.get("cf-connecting-ip"));
  if (!(await rateLimit(env.DB, `digest:${ip}`, 10, 3600))) {
    return json({ error: "Too many attempts. Try again in an hour." }, 429);
  }
  const email = cleanEmail(emailRaw);
  if (!email) return json({ error: "Enter a valid email address." }, 400);

  await subscribeDigest(env.DB, email);
  return json({ ok: true, message: "You're on the list! One short email a week, unsubscribe anytime." });
};
