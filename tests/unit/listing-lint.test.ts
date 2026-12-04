import { describe, expect, it } from "vitest";
import { hasWarnings, LINT_MESSAGES, listingWarnings } from "../../src/lib/listing-lint";

const ok = { name: "Song Maker", tryThis: "Click a few squares and press play.", why: "", tags: "music, kids" };
const tagline = (t: string) => listingWarnings({ ...ok, tagline: t }).tagline ?? [];

describe("listingWarnings", () => {
  it("passes plain one-sentence listings", () => {
    for (const t of [
      "Make and share a simple song on a colorful grid.",
      "Start with water, fire, wind and earth, and combine your way to anything.",
      "Paste a list or drop a CSV and get a QR code for every line, as PNGs or a printable sheet.",
      "Fill in a printable planner in your browser and download it as a PDF.",
      "Set an alarm for 10:30 and hear it ring.",
    ]) {
      expect(listingWarnings({ ...ok, tagline: t })).toEqual({});
    }
  });

  it("flags selling points editors ask to drop", () => {
    for (const t of [
      "Free pet age calculator that turns dog and cat years into human years.",
      "Send files between your own devices, no signup needed.",
      "Compress a video without an account.",
      "A browser tool for numbered photo grids that runs on-device.",
      "Shrink GIFs where your files never leave your browser.",
      "The best way to make a beat.",
    ]) {
      expect(tagline(t)).toContain(LINT_MESSAGES.selling);
    }
    expect(tagline("A sugar-free recipe scaler")).toContain(LINT_MESSAGES.selling); // soft: one click to send anyway
  });

  it("flags titles and lists that aren't one sentence", () => {
    for (const t of [
      "Find a server for every game: Minecraft, FiveM and RedM server list.",
      "Pianos; lessons and sheets.",
      "Cursive text | 16 styles",
      "15 fidget toys with sounds. Pop, spin and peel them.",
      "Blueprints with previews, plans, lists, downloads, and more",
    ]) {
      expect(tagline(t)).toContain(LINT_MESSAGES.shape);
    }
    // Both messages, in a stable order.
    expect(tagline("Free GIF toolbox: set a target and download.")).toEqual([LINT_MESSAGES.selling, LINT_MESSAGES.shape]);
  });

  it("flags a tagline stuck to the name", () => {
    expect(listingWarnings({ ...ok, tagline: "x", name: "Factorio Steam Power Calculator | SavePoint Manual" }).name).toEqual([LINT_MESSAGES.nameSuffix]);
    expect(listingWarnings({ ...ok, tagline: "x", name: "RapCraft – Free Rap Lyrics Generator" }).name).toBeDefined();
    expect(listingWarnings({ ...ok, tagline: "x", name: "Week & Willow" }).name).toBeUndefined();
    expect(listingWarnings({ ...ok, tagline: "x", name: "Wiener Bauwerksbuch-Pflicht-Check" }).name).toBeUndefined();
  });

  it("flags links in what to try, but not sample input", () => {
    expect(listingWarnings({ ...ok, tryThis: "Open https://serverroam.com/minecraft and sort by players." }).tryThis).toEqual([LINT_MESSAGES.link]);
    expect(listingWarnings({ ...ok, tryThis: "Go to www.site.io and press start." }).tryThis).toBeDefined();
    expect(listingWarnings({ ...ok, tryThis: "Paste https://example.com/book-1 and https://example.com/book-2, then click Make." }).tryThis).toBeUndefined();
  });

  it("flags pricing in why", () => {
    for (const why of ["Paid plans start at $9.99/month.", "A free account gets 4 credits.", "Pro is 10 USD per month.", "No subscription needed."]) {
      expect(listingWarnings({ ...ok, why }).why).toEqual([LINT_MESSAGES.pricing]);
    }
    expect(listingWarnings({ ...ok, why: "A few simple rules make endless chain reactions." }).why).toBeUndefined();
  });

  it("asks for tags, typed or parsed", () => {
    expect(listingWarnings({ ...ok, tags: "" }).tags).toEqual([LINT_MESSAGES.tags]);
    expect(listingWarnings({ ...ok, tags: " , # " }).tags).toBeDefined();
    expect(listingWarnings({ ...ok, tags: [] }).tags).toBeDefined();
    expect(listingWarnings({ ...ok, tags: ["qr"] }).tags).toBeUndefined();
  });

  it("reports nothing for empty text, which validation handles", () => {
    const w = listingWarnings({ tags: "a1" });
    expect(hasWarnings(w)).toBe(false);
  });
});
