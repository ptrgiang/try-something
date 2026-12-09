import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { sitemapEntries } from "../lib/db";
import { sitemapIndexXml, SITEMAPS, xmlResponse } from "../lib/sitemap";

export const GET: APIRoute = async () => {
  const { tools, collections, tags } = await sitemapEntries(env.DB);
  const newest = (rows: { updated_at: string }[]) => rows.map((r) => r.updated_at).sort().at(-1) ?? null;
  const pages = [newest([...tools, ...collections]), ...Object.values(__PAGE_COMMITS__)].filter(Boolean).sort().at(-1) ?? null;
  const lastmod = { pages, tools: newest(tools), tags: newest(tags) };
  return xmlResponse(sitemapIndexXml(SITEMAPS.map((name) => ({ loc: `/sitemaps/${name}.xml`, lastmod: lastmod[name] }))));
};
