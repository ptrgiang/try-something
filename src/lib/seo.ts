// schema.org JSON-LD for search engines. Every page carries the WebSite and Organization nodes;
// pages add their own nodes, linked to those by @id.

export const SITE = "https://trysometh.ing";
export type LdNode = Record<string, unknown>;

const abs = (path: string) => new URL(path, SITE).toString();
const WEBSITE_ID = `${SITE}/#website`;
const ORG_ID = `${SITE}/#organization`;

const WEBSITE: LdNode = {
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  url: `${SITE}/`,
  name: "Try Something",
  publisher: { "@id": ORG_ID },
  potentialAction: {
    "@type": "SearchAction",
    target: { "@type": "EntryPoint", urlTemplate: `${SITE}/explore?q={search_term_string}` },
    "query-input": "required name=search_term_string",
  },
};

/** Profiles elsewhere that are the same organization; answer engines use them to tell this site from others. */
export const SAME_AS = ["https://github.com/ptrgiang/try-something"];

const ORGANIZATION: LdNode = {
  "@type": "Organization",
  "@id": ORG_ID,
  name: "Try Something",
  url: `${SITE}/`,
  logo: abs("/apple-touch-icon.png"),
  sameAs: SAME_AS,
};

const BRAND_SUFFIX = " - Try Something";
/** Search results cut titles near 60 characters. */
export const TITLE_MAX = 60;
/** Search results cut descriptions near 160 characters. */
export const DESCRIPTION_MAX = 160;

/**
 * Catalog pages (a tool, tag, category or collection) spend the whole title on their own words; every other
 * page always carries the brand. Deciding by kind of page, not by length, keeps the suffix predictable.
 */
export function pageTitle(title?: string | null, brand = true): string {
  if (!title) return "Try Something - Discover tools worth trying";
  return brand ? title + BRAND_SUFFIX : title;
}

/** Ends text with a full stop unless it already ends a sentence, so joined fields read as sentences. */
export const endSentence = (text: string) => {
  const t = text.trim();
  return !t || /[.!?…]["”')]?$/.test(t) ? t : `${t}.`;
};

/** A meta description that fits a search result: whole sentences if they say enough, else cut at a clause or word. */
export function metaDescription(text: string, max = DESCRIPTION_MAX): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  let out = "";
  for (const s of t.split(/(?<=[.!?])\s+/)) {
    const next = out ? `${out} ${s}` : s;
    if (next.length > max) break;
    out = next;
  }
  if (out.length >= max / 2) return out;
  const room = t.slice(0, max - 1);
  const clause = Math.max(room.lastIndexOf(", "), room.lastIndexOf("; "), room.lastIndexOf(": "));
  const cut = clause >= max * 0.6 ? clause : room.lastIndexOf(" ");
  return `${room.slice(0, cut).replace(/[\s,;:–—-]+$/, "")}…`;
}

/** Title for a list page: the heading with how many there are, losing words before it would be cut off. */
export function countedTitle(heading: string, count: number): string {
  const options = [`${heading}: ${count} to try in your browser`, `${heading}: ${count} to try`];
  return options.find((t) => t.length <= TITLE_MAX) ?? heading;
}

// Where a tagline can be shortened and still read as a whole, best first: before a new clause, before a
// trailing detail, then before "and", which as often joins two nouns ("animation and sound kit") as two clauses.
// "of", "to" and "into" are left out: what they start usually completes the phrase ("Turn X into Y").
const CLAUSE_WORDS = new Set(["that", "which", "where", "when", "but", "so", "then", "while", "before", "after", "until", "without", "—", "–", "-"]);
const DETAIL_WORDS = new Set(["for", "with", "in", "on", "at", "by", "from", "using", "via", "around", "across", "about", "through"]);
const JOIN_WORDS = new Set(["and"]);
const DANGLING = new Set(["a", "an", "the", "to", "of", "as", "your", "my", "its", "their", "and", "or"]);

/** Shorter forms of a tagline, best first; never one that stops partway through a list ("water, fire"). */
export function taglineCuts(tagline: string): string[] {
  const text = tagline.trim().replace(/[.!]+$/, "");
  const words = text.split(/\s+/);
  const lower = words.map((w) => w.toLowerCase());
  const tiers: string[][] = [[], [], []];
  for (let i = words.length - 1; i >= 3; i--) {
    const last = words[i - 1];
    if (DANGLING.has(lower[i - 1]) || words[i - 2].endsWith(",")) continue;
    let tier = CLAUSE_WORDS.has(lower[i]) ? 0 : DETAIL_WORDS.has(lower[i]) ? 1 : JOIN_WORDS.has(lower[i]) ? 2 : -1;
    if (/[;:]$/.test(last)) tier = 0;
    if (last.endsWith(",")) {
      const join = (w = "") => w === "and" || w === "or";
      const listGoesOn = words[i].endsWith(",") || join(lower[i + 1]) || (join(lower[i]) && words.slice(0, i - 1).some((w) => w.endsWith(",")));
      tier = listGoesOn ? -1 : 0;
    }
    if (tier >= 0) tiers[tier].push(words.slice(0, i).join(" ").replace(/[,;:]$/, ""));
  }
  return [text, ...tiers.flat()];
}

/**
 * Title for a tool page: "Name: tagline", shortened at a clause or detail to fit a search result, else what
 * kind of tool it is, saying "free" only when an editor checked it.
 */
export function toolTitle(name: string, tagline: string, noun: string, free: boolean): string {
  const kind = `${free ? "free " : ""}${noun}`;
  const options = [...taglineCuts(tagline).map((t) => `${name}: ${t}`), `${name}: ${kind} to try in 30 seconds`, `${name}: ${kind}`, `${name}: ${noun}`];
  return options.find((t) => t.length <= TITLE_MAX) ?? name;
}

const ACRONYMS = new Set(["3d", "ai", "api", "css", "html", "json", "pdf", "svg", "ui", "ux"]);

/** Heading for a tag page no editor has titled: "open-source" becomes "Open source tools". */
export function tagHeading(tag: string): string {
  const text = tag
    .split("-")
    .map((w) => (ACRONYMS.has(w) ? w.toUpperCase() : w))
    .join(" ");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} tools`;
}

// Rules are prefix matches: "/me" would also block /media (tool covers), so directories end in "/".
const DISALLOW = ["/admin", "/api/", "/me/", "/login", "/submit", "/surprise", "/feedback", "/digest/"];

/** Only the production host is indexable; previews and workers.dev stay out of search. */
export function robotsTxt(production: boolean): string {
  if (!production) return "User-agent: *\nDisallow: /\n";
  return `User-agent: *\n${DISALLOW.map((p) => `Disallow: ${p}`).join("\n")}\nSitemap: ${SITE}/sitemap.xml\n`;
}

export function siteGraph(nodes: LdNode[] = []): LdNode {
  return { "@context": "https://schema.org", "@graph": [WEBSITE, ORGANIZATION, ...nodes] };
}

/** A list page (tag, category, collection) and the tools on it, in display order. */
export function collectionLd(page: {
  path: string;
  name: string;
  description?: string | null;
  published?: string | null;
  modified?: string | null;
  tools: { slug: string; name: string }[];
}): LdNode {
  return {
    "@type": "CollectionPage",
    "@id": `${abs(page.path)}#page`,
    url: abs(page.path),
    name: page.name,
    ...(page.description ? { description: page.description } : {}),
    ...(page.published ? { datePublished: page.published } : {}),
    ...(page.modified ? { dateModified: page.modified } : {}),
    isPartOf: { "@id": WEBSITE_ID },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: page.tools.length,
      itemListElement: page.tools.map((t, i) => ({ "@type": "ListItem", position: i + 1, url: abs(`/tools/${t.slug}`), name: t.name })),
    },
  };
}

/** The /collections index: a list of collection pages rather than of tools. */
export function collectionIndexLd(page: { path: string; name: string; description: string; items: { path: string; name: string }[] }): LdNode {
  return {
    "@type": "CollectionPage",
    "@id": `${abs(page.path)}#page`,
    url: abs(page.path),
    name: page.name,
    description: page.description,
    isPartOf: { "@id": WEBSITE_ID },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: page.items.length,
      itemListElement: page.items.map((c, i) => ({ "@type": "ListItem", position: i + 1, url: abs(c.path), name: c.name })),
    },
  };
}

/** The listing page itself, with its dates; `about` points at the page's WebApplication node. */
export function toolPageLd(page: { path: string; name: string; description: string; published: string; modified: string; about: string }): LdNode {
  return {
    "@type": "WebPage",
    "@id": `${abs(page.path)}#page`,
    url: abs(page.path),
    name: page.name,
    description: page.description,
    isPartOf: { "@id": WEBSITE_ID },
    datePublished: page.published,
    dateModified: page.modified,
    mainEntity: { "@id": page.about },
  };
}

/** Breadcrumbs below Home, e.g. Explore › Design › Excalidraw. */
export function crumbsLd(items: { name: string; path: string }[]): LdNode {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...items].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: abs(c.path) })),
  };
}

export function profileLd(p: { path: string; name: string; handle: string; description?: string | null; image?: string | null }): LdNode {
  return {
    "@type": "ProfilePage",
    "@id": `${abs(p.path)}#page`,
    url: abs(p.path),
    isPartOf: { "@id": WEBSITE_ID },
    mainEntity: {
      "@type": "Person",
      name: p.name,
      alternateName: `@${p.handle}`,
      url: abs(p.path),
      ...(p.description ? { description: p.description } : {}),
      ...(p.image ? { image: abs(p.image) } : {}),
    },
  };
}

/** Serialized for a <script type="application/ld+json">; "<" is escaped so text can't close the tag. */
export const ldJson = (graph: LdNode) => JSON.stringify(graph).replace(/</g, "\u003c");
