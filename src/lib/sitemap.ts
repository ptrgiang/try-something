// XML for /sitemap.xml (an index) and the per-type sitemaps under /sitemaps/. Tool sitemaps list each
// cover as an image, so covers can show up in image search linked to the tool page.

import { SITE } from "./seo";

export interface SitemapUrl {
  loc: string; // site path
  lastmod?: string | null;
  images?: { loc: string; title?: string }[];
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const abs = (path: string) => esc(new URL(path, SITE).toString());
const day = (iso?: string | null) => (iso ? `<lastmod>${esc(iso.slice(0, 10))}</lastmod>` : "");

export function urlsetXml(urls: SitemapUrl[]): string {
  const hasImages = urls.some((u) => u.images?.length);
  const body = urls
    .map((u) => {
      const images = (u.images ?? [])
        .map((i) => `<image:image><image:loc>${abs(i.loc)}</image:loc>${i.title ? `<image:title>${esc(i.title)}</image:title>` : ""}</image:image>`)
        .join("");
      return `  <url><loc>${abs(u.loc)}</loc>${day(u.lastmod)}${images}</url>`;
    })
    .join("\n");
  const ns = `xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${hasImages ? ` xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"` : ""}`;
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset ${ns}>\n${body}\n</urlset>\n`;
}

export function sitemapIndexXml(maps: { loc: string; lastmod?: string | null }[]): string {
  const body = maps.map((m) => `  <sitemap><loc>${abs(m.loc)}</loc>${day(m.lastmod)}</sitemap>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}

const latest = (dates: (string | null | undefined)[]) => dates.filter((d): d is string => Boolean(d)).sort().at(-1) ?? null;

/**
 * Pages other than tools and tags, each dated by what it shows: list pages by their newest tool or collection,
 * pages written in code by their last commit (`committed`, keyed by path).
 */
export function pageUrls(
  entries: { tools: { category: string; updated_at: string }[]; collections: { slug: string; updated_at: string }[] },
  categories: string[],
  committed: Record<string, string | null>,
): SitemapUrl[] {
  const newestTool = latest(entries.tools.map((t) => t.updated_at));
  return [
    { loc: "/", lastmod: newestTool },
    { loc: "/explore", lastmod: newestTool },
    ...categories.map((c) => ({ loc: `/explore/${c}`, lastmod: latest(entries.tools.filter((t) => t.category === c).map((t) => t.updated_at)) })),
    { loc: "/collections", lastmod: latest(entries.collections.map((c) => c.updated_at)) },
    ...entries.collections.map((c) => ({ loc: `/collections/${c.slug}`, lastmod: c.updated_at })),
    { loc: "/discover", lastmod: committed["/discover"] },
    { loc: "/about", lastmod: committed["/about"] },
    { loc: "/contribute", lastmod: committed["/contribute"] },
    // The makers page shows recent listings as examples.
    { loc: "/makers", lastmod: latest([committed["/makers"], newestTool]) },
  ];
}

export const SITEMAPS = ["pages", "tools", "tags"] as const;
export type SitemapName = (typeof SITEMAPS)[number];

export const xmlResponse = (xml: string) =>
  new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=900" } });
