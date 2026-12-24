// Soft checks for a submission's text: the fixes editors asked for most often, caught before the post.
// They warn, never refuse ("Send as is" still goes through), so a false positive costs one click.
// Runs in the browser (SubmissionForm), on the server (no-JS posts) and on the moderator's review page.

export const LINT_FIELDS = ["name", "tagline", "tryThis", "why", "tags"] as const;
export type LintField = (typeof LINT_FIELDS)[number];
export type ListingWarnings = Partial<Record<LintField, string[]>>;

export interface LintInput {
  name?: string;
  tagline?: string;
  tryThis?: string;
  why?: string;
  /** As typed (comma separated) or already parsed. */
  tags?: string | string[];
}

// Selling points that read as an ad on a card: price, sign-up, privacy notes, superlatives.
const SELLING =
  /\bfree\b|\bno[\s-]+(?:sign[\s-]?ups?|sign[\s-]?ins?|log[\s-]?ins?|accounts?|registration|downloads?|installs?)\b|\b(?:without|no need for)\s+(?:an?\s+)?(?:sign[\s-]?up|sign[\s-]?in|account|registration|log[\s-]?in|download|install)|\bnothing to (?:install|download)\b|\bon[\s-]device\b|\b(?:stays?|never leaves?)\b[^.]*\b(?:device|browser)\b|\bbest\b|\bultimate\b|#1\b|\b100\s?%/i;
// A colon (not in a time or URL), semicolon, pipe or spaced dash: a title or a list, not a sentence.
const NOT_A_SENTENCE = /:(?!\/\/|\d)|;|\s\|\s|\s[–—-]\s/;
const TWO_SENTENCES = /[.!?]\s+[A-Z0-9]/;
const NAME_SUFFIX = /\s[–—-]\s|\s?\|\s?|:\s/;
// example.com and friends are fine: they're sample input to paste, not a page to visit.
const LINK = /\b(?:https?:\/\/|www\.)(?!(?:www\.)?example\.(?:com|org|net)\b)\S+/i;
const PRICING =
  /[$€£]\s?\d|\d\s?(?:usd|eur)\b|\/\s?(?:mo|month|yr|year)\b|\bper (?:month|year)\b|\bcredits?\b|\b(?:paid|pro|premium) (?:plans?|tiers?|version)\b|\bsubscriptions?\b|\bfree (?:plan|tier|trial)\b/i;

export const LINT_MESSAGES = {
  selling: 'Leave out "free", sign-up and privacy notes; the tool page covers those. Say what someone does with it.',
  shape: "Make it one plain sentence, without a colon or a list of features.",
  nameSuffix: "Use just the product name, without a tagline after it.",
  link: "Describe the step instead of pasting a link; visitors start on the tool's own page.",
  pricing: "Leave out prices, plans and credits; editors note what the first try costs.",
  tags: "Add two or three tags so people can find it.",
} as const;

function hasTags(tags: LintInput["tags"]): boolean {
  const list = Array.isArray(tags) ? tags : (tags ?? "").split(/[,#\r\n]+/);
  return list.some((t) => t.replace(/[^a-z0-9-]/gi, "").length >= 2);
}

export function listingWarnings(input: LintInput): ListingWarnings {
  const out: ListingWarnings = {};
  const add = (field: LintField, message: string) => (out[field] ??= []).push(message);
  const name = input.name?.trim() ?? "";
  const tagline = input.tagline?.trim() ?? "";
  if (name && NAME_SUFFIX.test(name)) add("name", LINT_MESSAGES.nameSuffix);
  if (tagline) {
    if (SELLING.test(tagline)) add("tagline", LINT_MESSAGES.selling);
    // Four commas, not three: "Start with water, fire, wind and earth, and combine…" is a fine sentence.
    if (NOT_A_SENTENCE.test(tagline) || TWO_SENTENCES.test(tagline) || (tagline.match(/,/g)?.length ?? 0) >= 4) add("tagline", LINT_MESSAGES.shape);
  }
  if (input.tryThis && LINK.test(input.tryThis)) add("tryThis", LINT_MESSAGES.link);
  if (input.why && PRICING.test(input.why)) add("why", LINT_MESSAGES.pricing);
  if (!hasTags(input.tags)) add("tags", LINT_MESSAGES.tags);
  return out;
}

export const hasWarnings = (w: ListingWarnings) => Object.keys(w).length > 0;
