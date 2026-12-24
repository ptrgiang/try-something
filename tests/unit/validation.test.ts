import { describe, expect, it } from "vitest";
import { cleanEmail, cleanTagSlug, factsSentence, GUIDE_LIMITS, guideLines, LIST_TITLE_MAX, parseList, parseSimilar, parseTags, parseToolEdit, parseToolUpdate, plainText, slugify, TEXT_LIMITS, validateSubmission } from "../../src/lib/validation";

const good = {
  origin: "found",
  url: "https://www.haikei.app/?utm_source=x",
  name: "Haikei",
  tagline: "Generate SVG backgrounds",
  tryThis: "Click randomize and export an SVG",
  why: "",
  category: "design",
  tags: "svg, #Generative, svg, a, way-too-long-tag-that-goes-on-and-on",
  makerName: "",
  makerUrl: "",
};

describe("validateSubmission", () => {
  it("accepts a valid submission and normalizes it", () => {
    const r = validateSubmission(good);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.url).toBe("https://www.haikei.app/");
    expect(r.value.canonicalKey).toBe("haikei.app");
    expect(r.value.tags).toEqual(["svg", "generative", "way-too-long-tag-that-go"]);
    expect(r.value.makerUrl).toBeNull();
  });

  it("requires origin, real fields and a known category", () => {
    const r = validateSubmission({ ...good, origin: "admin", name: "x", category: "crypto", tryThis: "" });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(Object.keys(r.errors).sort()).toEqual(["category", "name", "origin", "tryThis"]);
  });

  it("rejects unsafe URLs for product and maker links", () => {
    const r = validateSubmission({ ...good, url: "http://192.168.0.1/admin", makerUrl: "javascript:alert(1)" });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors.url).toBeTruthy();
    expect(r.errors.makerUrl).toBeTruthy();
  });

  it("keeps HTML as inert text (escaped on render) and strips bidi/control characters", () => {
    expect(plainText("<img src=x onerror=alert(1)>‮\u0000 hi", 100)).toBe("<img src=x onerror=alert(1)> hi");
  });

  it("caps lengths", () => {
    expect(plainText("a".repeat(500), 60)).toHaveLength(60);
  });

  it("refuses over-long listing text instead of cutting it mid-sentence", () => {
    const long = "Look for Octopus Boy near his little cave on the sand, he crawls around and chases the food. ".repeat(3);
    const r = validateSubmission({ ...good, tryThis: long, tagline: "x".repeat(TEXT_LIMITS.tagline + 1), makerName: "m".repeat(81) });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors.tryThis).toBe(`Keep this to ${TEXT_LIMITS.tryThis} characters or fewer (it's ${long.trim().length} now).`);
    expect(r.errors.tagline).toContain(`${TEXT_LIMITS.tagline} characters or fewer`);
    expect(r.errors.makerName).toBeTruthy();
  });

  it("accepts text exactly at the limit, counting it after whitespace is tidied", () => {
    const r = validateSubmission({ ...good, tagline: "y".repeat(TEXT_LIMITS.tagline), why: `  ${"w".repeat(TEXT_LIMITS.why)}  ` });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.tagline).toHaveLength(TEXT_LIMITS.tagline);
  });

  it("refuses an over-long product update and hands the full text back", () => {
    const why = "z".repeat(TEXT_LIMITS.why + 5);
    const r = parseToolUpdate({ note: "Now exports PNG files.", tagline: "Generate SVG backgrounds", tryThis: "Click randomize and export", why });
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors.why).toContain("(it's 405 now)");
    expect(r.value.why).toBe(why);
  });
});

describe("helpers", () => {
  it("parseTags dedupes, caps at 5, hyphenates multi-word tags and folds singular/plural aliases", () => {
    expect(parseTags("a1,b2,c3,d4,e5,f6")).toHaveLength(5);
    expect(parseTags("audio to midi, pdf")).toEqual(["audio-to-midi", "pdf"]);
    expect(parseTags("#svg #generative")).toEqual(["svg", "generative"]);
    expect(parseTags("image, images, converter, games")).toEqual(["images", "converters", "game"]);
    expect(parseTags("image", { canonical: false })).toEqual(["image"]);
    expect(cleanTagSlug(" Audio  To Midi! ")).toBe("audio-to-midi");
  });
  it("cleanEmail accepts normal addresses and rejects junk", () => {
    expect(cleanEmail("  Reader@Example.COM ")).toBe("reader@example.com");
    for (const bad of ["", "nope", "a@b", "a b@example.com", "<x>@example.com", 42]) expect(cleanEmail(bad)).toBeNull();
  });
  it("slugify", () => {
    expect(slugify("Ray.so — Code Images!")).toBe("ray-so-code-images");
    expect(slugify("✨✨")).toBe("tool");
    expect(slugify("Café Déjà")).toBe("cafe-deja");
  });
});

describe("parseList", () => {
  it("needs a name, keeps text plain and on one line", () => {
    expect(parseList({ title: "  ", description: "" })).toEqual({ ok: false, error: "Give the list a name." });
    expect(parseList({ title: " Tools\n for   my band ", description: " For rehearsals. " })).toEqual({ ok: true, value: { title: "Tools for my band", description: "For rehearsals." } });
    expect(parseList({ title: 42 })).toMatchObject({ ok: false });
  });

  it("rejects names and descriptions over the limits instead of cutting them", () => {
    expect(parseList({ title: "x".repeat(LIST_TITLE_MAX) }).ok).toBe(true);
    expect(parseList({ title: "x".repeat(LIST_TITLE_MAX + 1) }).ok).toBe(false);
    expect(parseList({ title: "ok", description: "y".repeat(281) }).ok).toBe(false);
  });
});

describe("parseToolEdit", () => {
  const edit = { tagline: "Draw with friends in the browser.", tryThis: "Sketch a cat and share the link.", why: "", category: "create", tags: "Drawing, #sketch, drawing", imageUrl: "" };

  it("cleans tags and treats an empty cover as the generated art", () => {
    const res = parseToolEdit(edit);
    expect(res.ok).toBe(true);
    expect(res.value.tags).toEqual(["drawing", "sketch"]);
    expect(res.value.imageUrl).toBeNull();
  });

  it("rejects an unknown category, short text and non-public cover URLs", () => {
    const res = parseToolEdit({ ...edit, category: "nope", tagline: "short", imageUrl: "http://example.com/a.png" });
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(Object.keys(res.errors).sort()).toEqual(["category", "imageUrl", "tagline"]);
    expect(parseToolEdit({ ...edit, imageUrl: "https://127.0.0.1/a.png" }).ok).toBe(false);
    expect(parseToolEdit({ ...edit, imageUrl: "not a url" }).ok).toBe(false);
  });

  it("keeps only known facts and a real repository link", () => {
    const res = parseToolEdit({ ...edit, price: "freemium", account: "none", sourceUrl: "https://github.com/owner/repo" });
    expect(res.ok && [res.value.price, res.value.account, res.value.sourceUrl]).toEqual(["freemium", "none", "https://github.com/owner/repo"]);
    const odd = parseToolEdit({ ...edit, price: "cheap", account: "maybe" });
    expect(odd.ok && [odd.value.price, odd.value.account, odd.value.sourceUrl]).toEqual(["", "", ""]);
    for (const sourceUrl of ["https://example.com/owner/repo", "https://github.com/owner", "http://github.com/owner/repo", "not a url"]) {
      const bad = parseToolEdit({ ...edit, sourceUrl });
      expect(bad.ok, sourceUrl).toBe(false);
      if (!bad.ok) expect(Object.keys(bad.errors)).toEqual(["sourceUrl"]);
    }
  });

  it("stores the guide one item per line, without blank lines", () => {
    const res = parseToolEdit({ ...edit, howTo: " Pick a brush. \r\n\r\nDraw.\r\n", goodToKnow: "", similar: "kleki: more brushes\nsilk:  drawing: but calm" });
    expect(res.ok && guideLines(res.value.howTo)).toEqual(["Pick a brush.", "Draw."]);
    expect(guideLines(res.value.goodToKnow)).toEqual([]);
    expect(parseSimilar(res.value.similar)).toEqual([
      { slug: "kleki", note: "more brushes" },
      { slug: "silk", note: "drawing: but calm" },
    ]);
  });

  it("rejects guide text that is too long or not written as slug: note", () => {
    const { items, each } = GUIDE_LIMITS.howTo;
    for (const [field, text] of [
      ["howTo", Array(items + 1).fill("Step.").join("\n")],
      ["goodToKnow", "x".repeat(GUIDE_LIMITS.goodToKnow.each + 1)],
      ["similar", "Kleki is like it"],
      ["similar", "kleki:"],
      ["similar", "kleki: one\nkleki: two"],
    ]) {
      const bad = parseToolEdit({ ...edit, [field]: text });
      expect(bad.ok, text).toBe(false);
      if (!bad.ok) expect(Object.keys(bad.errors)).toEqual([field]);
    }
    expect(parseToolEdit({ ...edit, howTo: Array(items).fill("x".repeat(each)).join("\n") }).ok).toBe(true);
  });

  it("says the checked facts as one sentence", () => {
    expect(factsSentence("free", "none")).toBe("Free, no account needed.");
    expect(factsSentence("freemium", "optional")).toBe("Free with paid extras, account optional.");
    expect(factsSentence("", "required")).toBe("Account required.");
    expect(factsSentence("", "")).toBe("");
  });

  it("accepts an https share image", () => {
    const res = parseToolEdit({ ...edit, imageUrl: "https://example.com/og.png" });
    expect(res.ok && res.value.imageUrl).toBe("https://example.com/og.png");
  });
});
