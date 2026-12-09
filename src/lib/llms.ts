// /llms.txt: a plain Markdown map of the site for language models and answer engines (llmstxt.org).

import { metaDescription, SAME_AS, SITE, tagHeading } from "./seo";

export interface LlmsInput {
  toolCount: number;
  categories: readonly { id: string; label: string; blurb: string }[];
  collections: { slug: string; title: string; description: string; tool_count: number }[];
  tags: { tag: string; title: string | null; n: number }[];
}

const url = (path: string) => new URL(path, SITE).toString();
const line = (text: string) => text.replace(/\s+/g, " ").trim();

export function llmsTxt({ toolCount, categories, collections, tags }: LlmsInput): string {
  const listed = collections.filter((c) => c.tool_count > 0);
  return [
    "# Try Something",
    "",
    `> Try Something (${url("/")}) is an open-source directory of ${toolCount} web tools, browser games, interactive explainers and small web apps that each do something you can try in about 30 seconds in a browser, with no install.`,
    "",
    "Anyone can submit a tool, as its maker or as a fan who found it. An editor opens every link, does the 30-second try and checks the description before a listing is published. A tool is listed only if the first try needs no account, download or payment and the link is the product's official site. Listings, rankings and featured spots are never sold; Trending and Popular are computed from views, \"Try it\" clicks, hearts and saves.",
    "",
    "Each tool page says what the tool does, what to try first, its price and whether it needs an account, and who made and who submitted it.",
    "",
    "## Browse",
    "",
    `- [Explore all tools](${url("/explore")}): every published tool, editor picks first.`,
    ...categories.map((c) => `- [${c.label} tools](${url(`/explore/${c.id}`)}): ${line(c.blurb)}`),
    `- [Discover](${url("/discover")}): three picks at a time, chosen by mood.`,
    "",
    "## Collections",
    "",
    `Hand-picked sets of tools to try together. All collections: ${url("/collections")}`,
    "",
    ...listed.map((c) => `- [${line(c.title)}](${url(`/collections/${c.slug}`)}): ${c.tool_count} ${c.tool_count === 1 ? "tool" : "tools"}.${c.description ? ` ${metaDescription(line(c.description))}` : ""}`),
    "",
    "## Topics",
    "",
    ...tags.map((t) => `- [${line(t.title ?? tagHeading(t.tag))}](${url(`/tags/${t.tag}`)}): ${t.n} tools.`),
    "",
    "## For makers",
    "",
    `- [List your tool](${url("/makers")}): free listing with human review, credit with a link back, visit numbers and a badge.`,
    "",
    "## Optional",
    "",
    `- [About](${url("/about")}): how listings are reviewed and sorted.`,
    `- [New tools (RSS)](${url("/feed.xml")})`,
    ...SAME_AS.filter((s) => s.startsWith("https://github.com/")).map((s) => `- [Source code](${s}): MIT licensed.`),
    "",
  ].join("\n");
}
