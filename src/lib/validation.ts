// Server-side validation for submission input. All user text is stored as plain text and
// escaped on render; nothing here is ever injected as HTML.

import { assertPublicHttpUrl, canonicalKey, cleanUrl, parseUserUrl, UnsafeUrlError } from "./url";

export const CATEGORIES = [
  { id: "create", label: "Create", noun: "creative tool", like: "Tools", blurb: "Draw, compose, generate and make things right in your browser." },
  { id: "build", label: "Build", noun: "developer tool", like: "Tools", blurb: "Developer tools for code, data and the web that work without an install." },
  { id: "play", label: "Play", noun: "browser game", like: "Games", blurb: "Small games and toys you can start playing in a few seconds." },
  { id: "learn", label: "Learn", noun: "interactive explainer", like: "Sites", blurb: "Interactive explainers and playgrounds that teach by doing." },
  { id: "design", label: "Design", noun: "design tool", like: "Tools", blurb: "Generators and tools for colors, shapes, type and images." },
  { id: "productivity", label: "Productivity", noun: "productivity tool", like: "Tools", blurb: "Focused little apps for timers, notes, to-dos and getting things done." },
  { id: "utilities", label: "Utilities", noun: "web utility", like: "Tools", blurb: "Handy single-purpose helpers that convert, compress, share and fix files in a click." },
  { id: "business", label: "Business", noun: "business tool", like: "Tools", blurb: "Tools for running a small business or side project: invoices, pitches, branding and numbers." },
  { id: "fun", label: "Fun", noun: "web toy", like: "Sites", blurb: "Delightful odds and ends of the web, worth a minute of your time." },
] as const;
export type Category = (typeof CATEGORIES)[number]["id"];
export const CATEGORY_IDS: readonly string[] = CATEGORIES.map((c) => c.id);

export interface SubmissionInput {
  origin: "made" | "found";
  url: string;
  canonicalKey: string;
  name: string;
  tagline: string;
  tryThis: string;
  why: string;
  category: Category;
  tags: string[];
  makerName: string | null;
  makerUrl: string | null;
}

export type FieldErrors = Partial<Record<keyof SubmissionInput | "form" | "cover", string>>;

export function plainText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value
    .normalize("NFC")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f‪-‮⁦-⁩]/g, "")
    .replace(/[ \t]+/g, " ")
    .trim()
    .slice(0, max);
}

/** Character limits for listing text, shared by the forms' counters and the server. */
export const TEXT_LIMITS = { name: 60, tagline: 120, tryThis: 200, why: 400, makerName: 80, note: 300 } as const;

/**
 * Cleaned text that is refused, not cut, when it runs past the limit: a sentence chopped
 * mid-word was being published as-is. The full text comes back so the form can show it.
 */
function limitedText(value: unknown, field: keyof typeof TEXT_LIMITS, errors: Record<string, string>): string {
  const text = plainText(value, Infinity);
  const max = TEXT_LIMITS[field];
  if (text.length > max) errors[field] = `Keep this to ${max} characters or fewer (it's ${text.length} now).`;
  return text;
}

/** Singular/plural duplicates folded into one canonical tag so search pages don't split or cannibalize each other. */
export const TAG_ALIASES: Record<string, string> = {
  image: "images",
  converter: "converters",
  games: "game",
  toys: "toy",
  calculators: "calculator",
  photos: "photo",
  videos: "video",
  sounds: "sound",
  drawings: "drawing",
  printables: "printable",
};

export const canonicalTag = (tag: string): string => TAG_ALIASES[tag] ?? tag;

/** Cleans a single tag slug without applying alias folding (used by admin merge tools). */
export function cleanTagSlug(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
}

export function parseTags(value: unknown, opts: { canonical?: boolean } = {}): string[] {
  const { canonical = true } = opts;
  const raw = Array.isArray(value) ? value.join(",") : typeof value === "string" ? value : "";
  // Split on commas, hashtags or newlines so multi-word tags like "audio to midi" stay hyphenated instead of creating a stray "to" tag.
  const tags = raw
    .split(/[,#\r\n]+/)
    .map((t) => cleanTagSlug(t))
    .filter((t) => t.length >= 2)
    .map((t) => (canonical ? canonicalTag(t) : t));
  return [...new Set(tags)].slice(0, 5);
}

/** Validates an email address for opt-in subscriptions (never accepts control chars or spaces). */
export function cleanEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length < 5 || email.length > 254) return null;
  return /^[^\s@<>",;:\\]+@[^\s@<>",;:\\]+\.[^\s@<>",;:\\]{2,}$/.test(email) ? email : null;
}

export function validateSubmission(
  data: Record<string, unknown>,
): { ok: true; value: SubmissionInput } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const origin = data.origin === "made" || data.origin === "found" ? data.origin : null;
  if (!origin) errors.origin = "Tell us whether you made this or found it.";

  let url = "";
  let key = "";
  try {
    const parsed = parseUserUrl(String(data.url ?? ""));
    url = cleanUrl(parsed);
    key = canonicalKey(parsed);
  } catch (e) {
    errors.url = e instanceof UnsafeUrlError ? e.message : "Enter a valid https:// URL.";
  }

  const name = limitedText(data.name, "name", errors);
  if (name.length < 2) errors.name = "Add the product name.";
  const tagline = limitedText(data.tagline, "tagline", errors);
  if (tagline.length < 8) errors.tagline = "Add a one-line description (8+ characters).";
  const tryThis = limitedText(data.tryThis, "tryThis", errors);
  if (tryThis.length < 10) errors.tryThis = "Describe what someone can try in 30 seconds.";
  const why = limitedText(data.why, "why", errors);
  const category = CATEGORY_IDS.includes(String(data.category)) ? (String(data.category) as Category) : null;
  if (!category) errors.category = "Pick a category.";
  const tags = parseTags(data.tags);

  const makerName = limitedText(data.makerName, "makerName", errors) || null;
  let makerUrl: string | null = null;
  if (typeof data.makerUrl === "string" && data.makerUrl.trim()) {
    try {
      makerUrl = cleanUrl(parseUserUrl(data.makerUrl));
    } catch {
      errors.makerUrl = "Maker link must be a public https:// URL.";
    }
  }

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: { origin: origin!, url, canonicalKey: key, name, tagline, tryThis, why, category: category!, tags, makerName, makerUrl },
  };
}

export function slugify(name: string): string {
  return (
    name
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "tool"
  );
}

// ---------- Profiles ----------

// Handles live at /users/<handle>; names that read as official or collide with routes are refused.
const RESERVED_HANDLES = new Set([
  "admin", "administrator", "api", "about", "collections", "contribute", "explore", "help", "hello", "login", "logout",
  "me", "media", "mod", "moderator", "null", "official", "privacy", "root", "settings", "staff", "submit", "support",
  "surprise", "team", "terms", "tools", "trysomething", "try-something", "trysometh", "undefined", "users",
]);

export function validateHandle(value: unknown): { ok: true; value: string } | { ok: false; error: string } {
  const handle = typeof value === "string" ? value.trim().toLowerCase().replace(/^@/, "") : "";
  if (!/^[a-z0-9][a-z0-9_-]{1,22}[a-z0-9]$/.test(handle)) {
    return { ok: false, error: "Use 3–24 letters, numbers, - or _, starting and ending with a letter or number." };
  }
  if (RESERVED_HANDLES.has(handle)) return { ok: false, error: "That handle is reserved. Try another one." };
  return { ok: true, value: handle };
}

export interface ProfileInput {
  name: string;
  handle: string;
  bio: string | null;
  website: string | null;
}

export function validateProfile(
  data: Record<string, unknown>,
): { ok: true; value: ProfileInput } | { ok: false; errors: Partial<Record<keyof ProfileInput, string>> } {
  const errors: Partial<Record<keyof ProfileInput, string>> = {};
  const name = plainText(data.name, 50).replace(/\s+/g, " ");
  if (name.length < 1) errors.name = "Add the name you want shown.";
  const handle = validateHandle(data.handle);
  if (!handle.ok) errors.handle = handle.error;
  const bio = plainText(data.bio, 160).replace(/\s+/g, " ") || null;
  let website: string | null = null;
  if (typeof data.website === "string" && data.website.trim()) {
    try {
      website = cleanUrl(parseUserUrl(data.website));
    } catch {
      errors.website = "Website must be a public https:// URL.";
    }
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { name, handle: (handle as { value: string }).value, bio, website } };
}

// ---------- Comments and reports ----------

export const COMMENT_MAX = 1000;

/** Comment text: plain text with line breaks kept (at most one blank line in a row). */
export function commentBody(value: unknown): { ok: true; value: string } | { ok: false; error: string } {
  const body = plainText(typeof value === "string" ? value.replace(/\r\n?/g, "\n") : value, COMMENT_MAX)
    .replace(/[ \t]*\n[ \t]*/g, "\n")
    .replace(/\n{3,}/g, "\n\n");
  if (body.length < 2) return { ok: false, error: "Write a little more." };
  return { ok: true, value: body };
}

export const REPORT_REASONS = [
  { id: "spam", label: "Spam or advertising" },
  { id: "abuse", label: "Harassment or hateful" },
  { id: "misleading", label: "Misleading or unsafe" },
  { id: "broken", label: "Broken or wrong link" },
  { id: "other", label: "Something else" },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]["id"];
export const REPORT_REASON_IDS: readonly string[] = REPORT_REASONS.map((r) => r.id);

export interface ToolUpdateInput {
  note: string;
  tagline: string;
  tryThis: string;
  why: string;
}

/** A maker's product update: what changed, plus the listing text as it should read afterwards. */
export function parseToolUpdate(data: Record<string, unknown>): { ok: true; value: ToolUpdateInput } | { ok: false; errors: Record<string, string>; value: ToolUpdateInput } {
  const errors: Record<string, string> = {};
  const value = {
    note: limitedText(data.note, "note", errors),
    tagline: limitedText(data.tagline, "tagline", errors),
    tryThis: limitedText(data.tryThis, "tryThis", errors),
    why: limitedText(data.why, "why", errors),
  };
  if (value.note.length < 10) errors.note = "Say what changed (10+ characters).";
  if (value.tagline.length < 8) errors.tagline = "Add a one-line description (8+ characters).";
  if (value.tryThis.length < 10) errors.tryThis = "Describe what someone can try in 30 seconds.";
  return Object.keys(errors).length ? { ok: false, errors, value } : { ok: true, value };
}

/** An editor's change to a published listing; `imageUrl` empty means "use the generated art". */
/** What a tool costs, as an editor found on its own site. Labels are what the tool page says. */
export const TOOL_PRICES = [
  { id: "free", label: "Free" },
  { id: "freemium", label: "Free, with paid extras" },
  { id: "paid", label: "Paid" },
] as const;
export type ToolPrice = (typeof TOOL_PRICES)[number]["id"];
/** Whether using the tool needs an account. */
export const TOOL_ACCOUNTS = [
  { id: "none", label: "No account needed" },
  { id: "optional", label: "Account optional" },
  { id: "required", label: "Account required" },
] as const;
export type ToolAccount = (typeof TOOL_ACCOUNTS)[number]["id"];

/** The checked facts as one sentence for a page description, e.g. "Free, no account needed."; "" when none are set. */
export function factsSentence(price: ToolPrice | "", account: ToolAccount | ""): string {
  const parts = [
    { free: "free", freemium: "free with paid extras", paid: "paid", "": "" }[price],
    { none: "no account needed", optional: "account optional", required: "account required", "": "" }[account],
  ].filter(Boolean);
  if (!parts.length) return "";
  const s = parts.join(", ");
  return `${s[0].toUpperCase()}${s.slice(1)}.`;
}

export interface ToolFacts {
  price: ToolPrice | "";
  account: ToolAccount | "";
  sourceUrl: string;
}

/** The editor's guide on a tool page, stored one item per line. `each` is the longest line, in characters. */
export const GUIDE_LIMITS = {
  howTo: { items: 5, each: 160 },
  goodToKnow: { items: 5, each: 200 },
  similar: { items: 4, each: 120 },
} as const;

export interface ToolGuide {
  howTo: string;
  goodToKnow: string;
  /** Lines of "slug: how it differs". */
  similar: string;
}

export const guideLines = (text: string): string[] => text.split("\n").filter(Boolean);

export function parseSimilar(text: string): { slug: string; note: string }[] {
  return guideLines(text).flatMap((line) => {
    const m = /^([a-z0-9-]+):\s*(.+)$/.exec(line);
    return m ? [{ slug: m[1], note: m[2] }] : [];
  });
}

function parseGuide(data: Record<string, unknown>, errors: Record<string, string>): ToolGuide {
  const field = (name: keyof typeof GUIDE_LIMITS): string => {
    const { items, each } = GUIDE_LIMITS[name];
    const lines = plainText(data[name], Infinity).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const long = lines.findIndex((l) => l.length > each);
    if (lines.length > items) errors[name] = `Keep this to ${items} lines (it's ${lines.length} now).`;
    else if (long >= 0) errors[name] = `Keep each line to ${each} characters or fewer (line ${long + 1} is ${lines[long].length}).`;
    return lines.join("\n");
  };
  const guide = { howTo: field("howTo"), goodToKnow: field("goodToKnow"), similar: field("similar") };
  if (!errors.similar) {
    const picks = parseSimilar(guide.similar);
    if (picks.length !== guideLines(guide.similar).length) errors.similar = "Write each line as slug: how it differs.";
    else if (new Set(picks.map((p) => p.slug)).size !== picks.length) errors.similar = "List each tool once.";
  }
  return guide;
}

export interface ToolEditInput extends ToolFacts, ToolGuide {
  tagline: string;
  tryThis: string;
  why: string;
  category: string;
  tags: string[];
  imageUrl: string | null;
}

/** Hosts that serve a project's public source code; a "source" link must point at one. */
const SOURCE_HOSTS = ["github.com", "gitlab.com", "codeberg.org", "bitbucket.org", "sr.ht", "git.sr.ht"];

export function parseFacts(data: Record<string, unknown>, errors: Record<string, string>): ToolFacts {
  const price = TOOL_PRICES.find((p) => p.id === data.price)?.id ?? "";
  const account = TOOL_ACCOUNTS.find((a) => a.id === data.account)?.id ?? "";
  let sourceUrl = plainText(data.sourceUrl, 300);
  if (sourceUrl) {
    try {
      const url = new URL(sourceUrl);
      assertPublicHttpUrl(url);
      if (!SOURCE_HOSTS.includes(url.hostname.replace(/^www\./, "")) || url.pathname.split("/").filter(Boolean).length < 2) throw new Error();
      sourceUrl = url.toString();
    } catch {
      errors.sourceUrl = "Link the project's repository, like https://github.com/owner/repo.";
    }
  }
  return { price, account, sourceUrl };
}

export function parseToolEdit(data: Record<string, unknown>): { ok: true; value: ToolEditInput } | { ok: false; errors: Record<string, string>; value: ToolEditInput } {
  const errors: Record<string, string> = {};
  const rawImage = plainText(data.imageUrl, 2000);
  const value: ToolEditInput = {
    tagline: limitedText(data.tagline, "tagline", errors),
    tryThis: limitedText(data.tryThis, "tryThis", errors),
    why: limitedText(data.why, "why", errors),
    category: typeof data.category === "string" ? data.category : "",
    tags: parseTags(data.tags),
    imageUrl: rawImage || null,
    ...parseFacts(data, errors),
    ...parseGuide(data, errors),
  };
  if (value.tagline.length < 8) errors.tagline = "Add a one-line description (8+ characters).";
  if (value.tryThis.length < 10) errors.tryThis = "Describe what someone can try in 30 seconds.";
  if (!CATEGORY_IDS.includes(value.category)) errors.category = "Pick a category.";
  if (value.imageUrl) {
    try {
      assertPublicHttpUrl(new URL(value.imageUrl));
    } catch (err) {
      errors.imageUrl = err instanceof UnsafeUrlError ? err.message : "That isn't a valid image URL.";
    }
  }
  return Object.keys(errors).length ? { ok: false, errors, value } : { ok: true, value };
}

export const LIST_TITLE_MAX = 60;
export const LIST_DESCRIPTION_MAX = 280;

/** A person's own list: a title is required; the description is optional plain text. */
export function parseList(data: { title?: unknown; description?: unknown }): { ok: true; value: { title: string; description: string } } | { ok: false; error: string } {
  const title = plainText(data.title, LIST_TITLE_MAX + 1).replace(/\s+/g, " ");
  const description = plainText(data.description, LIST_DESCRIPTION_MAX + 1);
  if (!title) return { ok: false, error: "Give the list a name." };
  if (title.length > LIST_TITLE_MAX) return { ok: false, error: `Keep the name under ${LIST_TITLE_MAX} characters.` };
  if (description.length > LIST_DESCRIPTION_MAX) return { ok: false, error: `Keep the description under ${LIST_DESCRIPTION_MAX} characters.` };
  return { ok: true, value: { title, description } };
}
