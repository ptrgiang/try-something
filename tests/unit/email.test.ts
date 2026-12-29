import { describe, expect, it } from "vitest";
import { collectionFeaturedEmail, signInCodeEmail, toolPublishedEmail, weeklyDigestEmail } from "../../src/lib/email";

describe("signInCodeEmail", () => {
  it("puts the code in the subject, text and html", () => {
    const m = signInCodeEmail("482913");
    expect(m.subject).toBe("482913 is your Try Something sign-in code");
    expect(m.text).toContain("482913");
    expect(m.html).toContain("Your code is 482913.");
    // Spacing comes from letter-spacing only, so a copied code is just the digits.
    expect(m.html).toContain(">482913</td>");
    expect(m.html).not.toContain("&#8202;");
  });
  it("uses inline styles only and escapes the code", () => {
    const m = signInCodeEmail("<b>");
    expect(m.html).not.toMatch(/<style|<link|<script/i);
    expect(m.html).not.toContain("<b>");
    expect(m.html).toContain("&lt;b&gt;");
  });
});

describe("toolPublishedEmail", () => {
  it("gives makers verify and badge links, embeds the share card, avoids em dashes and escapes tool names", () => {
    const m = toolPublishedEmail({ name: "Sketch <Pro>", slug: "sketch-pro", made: true });
    expect(m.subject).toBe("Sketch <Pro> is live on Try Something");
    expect(m.html).not.toMatch(/<style|<link|<script/i);
    expect(m.html).not.toContain("—");
    expect(m.html).not.toContain("&mdash;");
    expect(m.text).not.toContain("—");
    expect(m.html).toContain("Sketch &lt;Pro&gt;");
    expect(m.html).toContain("https://trysometh.ing/og/tool/sketch-pro.png");
    expect(m.html).toContain("https://trysometh.ing/tools/sketch-pro");
    expect(m.html).toContain("https://trysometh.ing/me/share/sketch-pro");
    expect(m.html).toContain("https://trysometh.ing/me/verify/sketch-pro");
    expect(m.html).toContain("https://trysometh.ing/badge/sketch-pro.svg?style=pill&amp;amp;theme=light");
    expect(m.text).toContain("https://trysometh.ing/me/share/sketch-pro");
    expect(m.text).toContain("https://trysometh.ing/badge/sketch-pro.svg?style=pill&amp;theme=light");
  });

  it("omits maker-only links for found submissions", () => {
    const m = toolPublishedEmail({ name: "Haikei", slug: "haikei", made: false });
    expect(m.html).toContain("https://trysometh.ing/tools/haikei");
    expect(m.html).not.toContain("/me/share/");
    expect(m.html).not.toContain("/me/verify/");
    expect(m.html).not.toContain("/badge/");
  });
});

describe("collectionFeaturedEmail", () => {
  it("embeds the collection OG card, editor note and maker badge link without em dashes", () => {
    const m = collectionFeaturedEmail({
      collectionTitle: "The Quiet Week Before 2027",
      collectionSlug: "the-quiet-week-before-2027",
      collectionDescription: "Five small things for a quiet week.",
      toolName: "Pencil <Bloom>",
      toolSlug: "pencil-bloom",
      note: "Draw a few slow circles.",
      made: true,
    });
    expect(m.subject).toBe('Pencil <Bloom> is featured in "The Quiet Week Before 2027" on Try Something');
    expect(m.html).not.toMatch(/<style|<link|<script/i);
    expect(m.html).not.toContain("—");
    expect(m.text).not.toContain("—");
    expect(m.html).toContain("Pencil &lt;Bloom&gt;");
    expect(m.html).toContain("https://trysometh.ing/og/collection/the-quiet-week-before-2027.png");
    expect(m.html).toContain("https://trysometh.ing/collections/the-quiet-week-before-2027");
    expect(m.html).toContain("https://trysometh.ing/me/share/pencil-bloom");
    expect(m.html).toContain("Draw a few slow circles.");
    expect(m.text).toContain("https://trysometh.ing/collections/the-quiet-week-before-2027");
  });

  it("omits badge link for non-maker submitters", () => {
    const m = collectionFeaturedEmail({
      collectionTitle: "Quiet Picks",
      collectionSlug: "quiet-picks",
      collectionDescription: "Nice tools.",
      toolName: "Kleki",
      toolSlug: "kleki",
      made: false,
    });
    expect(m.html).not.toContain("/me/share/");
    expect(m.text).not.toContain("/me/share/");
  });
});

describe("weeklyDigestEmail", () => {
  it("renders tools with digest UTMs and a one-click unsubscribe link", () => {
    const m = weeklyDigestEmail({
      subject: "5 things worth trying",
      intro: "Picked by editors.",
      tools: [{ name: "Blob Opera", slug: "blob-opera", tagline: "Make blobs sing.", tryThis: "Drag a blob up and down." }],
      unsubscribeUrl: "https://trysometh.ing/digest/unsubscribe?token=abc",
    });
    expect(m.html).not.toMatch(/<style|<link|<script/i);
    expect(m.html).toContain("https://trysometh.ing/tools/blob-opera?utm_source=digest&amp;utm_medium=email");
    expect(m.html).toContain("https://trysometh.ing/digest/unsubscribe?token=abc");
    expect(m.text).toContain("Unsubscribe: https://trysometh.ing/digest/unsubscribe?token=abc");
  });
});
