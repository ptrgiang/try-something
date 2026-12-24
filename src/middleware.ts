import { defineMiddleware } from "astro:middleware";
import { env } from "cloudflare:workers";
import { getSessionUser } from "./lib/auth";

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);
const PRIVATE_PREFIXES = ["/feedback", "/admin", "/me", "/submit", "/login", "/api", "/digest"];
const NO_EDGE_CACHE_PREFIXES = ["/discover", "/surprise", "/logout", "/tried"];

export const onRequest = defineMiddleware(async (context, next) => {
  const { request, url, locals } = context;
  // One crawlable host: www and plain http answer with a redirect, not a second copy of the page. Loopback stays
  // http for the dev and e2e servers.
  const www = url.hostname === "www.trysometh.ing";
  if (www || (url.protocol === "http:" && !LOOPBACK.has(url.hostname))) {
    return Response.redirect(`https://${www ? "trysometh.ing" : url.host}${url.pathname}${url.search}`, 301);
  }
  locals.user = null;
  if (!url.pathname.startsWith("/api/auth")) {
    try {
      locals.user = await getSessionUser(env, request.headers);
    } catch (err) {
      console.error("session lookup failed", err);
    }
  }

  let response = await next();
  try {
    response.headers.set("x-ts", "1");
    response.headers.delete("x-ts");
  } catch {
    // Some responses (e.g. Response.redirect) have immutable headers.
    response = new Response(response.body, response);
  }
  const headers = response.headers;
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "strict-origin-when-cross-origin");
  headers.set("x-frame-options", "DENY");
  headers.set("permissions-policy", "camera=(), microphone=(), geolocation=(), interest-cohort=()");
  if (url.protocol === "https:") headers.set("strict-transport-security", "max-age=31536000; includeSubDomains");
  if (PRIVATE_PREFIXES.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`))) {
    headers.set("x-robots-tag", "noindex, nofollow");
    if (!headers.has("cache-control")) headers.set("cache-control", "private, no-store");
  }
  if (locals.user && !headers.has("cache-control")) headers.set("cache-control", "private, no-store");
  const hasSessionCookie = (request.headers.get("cookie") ?? "").includes("better-auth.session_token");
  const isDynamic = NO_EDGE_CACHE_PREFIXES.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`));
  if (
    request.method === "GET" &&
    response.status === 200 &&
    !locals.user &&
    !hasSessionCookie &&
    !isDynamic &&
    !headers.has("cache-control") &&
    !headers.has("set-cookie") &&
    (headers.get("content-type") ?? "").includes("text/html")
  ) {
    // Cache anonymous catalog HTML at the edge while browsers still revalidate on reload.
    headers.set("cache-control", "public, max-age=0, s-maxage=300, stale-while-revalidate=3600");
    headers.append("vary", "Cookie");
  }
  return response;
});
