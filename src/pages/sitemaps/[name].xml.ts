import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { sitemapEntries } from "../../lib/db";
import { pageUrls, SITEMAPS, urlsetXml, xmlResponse, type SitemapName, type SitemapUrl } from "../../lib/sitemap";
import { toolImageSrc } from "../../lib/tool-image";
import { CATEGORIES } from "../../lib/validation";

export const GET: APIRoute = async ({ params }) => {
  const name = params.name as SitemapName;
  if (!SITEMAPS.includes(name)) return new Response("Not found", { status: 404 });
  const entries = await sitemapEntries(env.DB);
  const { tools, tags } = entries;
  const urls: Record<SitemapName, () => SitemapUrl[]> = {
    pages: () => pageUrls(entries, CATEGORIES.map((c) => c.id), __PAGE_COMMITS__),
    tools: () =>
      tools.map((t) => {
        const cover = toolImageSrc(t);
        return { loc: `/tools/${t.slug}`, lastmod: t.updated_at, images: cover ? [{ loc: cover, title: t.name }] : [] };
      }),
    tags: () => tags.map((t) => ({ loc: `/tags/${t.tag}`, lastmod: t.updated_at })),
  };
  return xmlResponse(urlsetXml(urls[name]()));
};
