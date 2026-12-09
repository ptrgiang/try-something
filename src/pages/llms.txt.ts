import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { countTools, listCollections, sitemapEntries } from "../lib/db";
import { llmsTxt } from "../lib/llms";
import { CATEGORIES } from "../lib/validation";

export const GET: APIRoute = async () => {
  const [toolCount, collections, { tags }] = await Promise.all([countTools(env.DB, {}), listCollections(env.DB), sitemapEntries(env.DB)]);
  return new Response(llmsTxt({ toolCount, categories: CATEGORIES, collections, tags }), {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
};
