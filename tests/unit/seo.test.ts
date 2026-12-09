import { describe, expect, it } from "vitest";
import { llmsTxt } from "../../src/lib/llms";
import {
  collectionIndexLd,
  collectionLd,
  countedTitle,
  DESCRIPTION_MAX,
  endSentence,
  metaDescription,
  pageTitle,
  robotsTxt,
  siteGraph,
  tagHeading,
  taglineCuts,
  TITLE_MAX,
  toolPageLd,
  toolTitle,
} from "../../src/lib/seo";
import { pageUrls, urlsetXml } from "../../src/lib/sitemap";

const disallowed = (txt: string) => [...txt.matchAll(/^Disallow: (.+)$/gm)].map((m) => m[1]);
const blocked = (txt: string, path: string) => disallowed(txt).some((rule) => path.startsWith(rule));

describe("robotsTxt", () => {
  const txt = robotsTxt(true);

  it("keeps account and staff routes out of the crawl", () => {
    for (const path of ["/admin", "/admin/tools", "/me/saved", "/api/search", "/login?next=/", "/submit", "/feedback?from=/", "/surprise"]) {
      expect(blocked(txt, path), path).toBe(true);
    }
    expect(txt).toContain("Sitemap: https://trysometh.ing/sitemap.xml");
  });

  it("does not block public routes that share a prefix with a private one", () => {
    for (const path of ["/", "/media/tool/abc", "/og/tool/abc.png", "/tools/abc", "/tags/svg", "/explore", "/users/me", "/about", "/feed.xml"]) {
      expect(blocked(txt, path), path).toBe(false);
    }
  });

  it("closes everything outside production", () => {
    expect(robotsTxt(false)).toBe("User-agent: *\nDisallow: /\n");
  });
});

describe("pageTitle", () => {
  it("brands every page except catalog pages, whatever their length", () => {
    expect(pageTitle("About")).toBe("About - Try Something");
    expect(pageTitle("x".repeat(70))).toBe(`${"x".repeat(70)} - Try Something`);
    expect(pageTitle("PufferPop: Hold to inflate a pufferfish", false)).toBe("PufferPop: Hold to inflate a pufferfish");
    expect(pageTitle()).toBe("Try Something - Discover tools worth trying");
  });
});

describe("descriptions", () => {
  it("ends joined fields as sentences", () => {
    expect(endSentence("Check the music in your video before you post")).toBe("Check the music in your video before you post.");
    expect(endSentence("Doodle against the clock!")).toBe("Doodle against the clock!");
    expect(endSentence("Say “hi.”")).toBe("Say “hi.”");
  });

  it("keeps whole sentences that fit a search result", () => {
    const text = "Five small helpers for a busy week. All free, and none of them ask you to sign up first. " + "Then a long tail ".repeat(10);
    expect(metaDescription(text)).toBe("Five small helpers for a busy week. All free, and none of them ask you to sign up first.");
    expect(metaDescription("Short.")).toBe("Short.");
  });

  it("cuts one long sentence at a clause, never past the limit", () => {
    const text =
      "Five small helpers for the last stretch before the holidays: a timer to get started, some background sound to stay put, a second look at what you wrote, a page to think on, and a short break when you need one.";
    const d = metaDescription(text);
    expect(d.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
    expect(d).toBe("Five small helpers for the last stretch before the holidays: a timer to get started, some background sound to stay put, a second look at what you wrote…");
    expect(metaDescription("word ".repeat(60)).length).toBeLessThanOrEqual(DESCRIPTION_MAX);
  });
});

describe("countedTitle", () => {
  it("says how many there are, in fewer words as the heading grows", () => {
    expect(countedTitle("Online whiteboards", 2)).toBe("Online whiteboards: 2 to try in your browser");
    expect(countedTitle("Fun websites to visit when you're bored", 12)).toBe("Fun websites to visit when you're bored: 12 to try");
    const long = "A collection title that already fills a search result line";
    expect(countedTitle(long, 9)).toBe(long);
  });
  it("never builds a title a search result would cut", () => {
    for (const len of [20, 33, 34, 35, 50, 51, 52, 60]) expect(countedTitle("x".repeat(len), 10).length).toBeLessThanOrEqual(TITLE_MAX);
  });
});

describe("toolTitle", () => {
  it("uses the tagline while it fits, then the kind of tool", () => {
    expect(toolTitle("Patatap", "A keyboard sound toy.", "browser game", true)).toBe("Patatap: A keyboard sound toy");
    const tagline = "Hypnotic keyboard-driven audiovisual synthesizer playground bursting everywhere colorfully forever.";
    expect(toolTitle("Patatap", tagline, "browser game", false)).toBe("Patatap: browser game to try in 30 seconds");
    expect(toolTitle("Patatap", tagline, "browser game", true)).toBe("Patatap: free browser game to try in 30 seconds");
  });
  it("shortens a long tagline where it still says what the tool does", () => {
    expect(toolTitle("CopyrightChecker", "Check the music in your video for copyright before you post", "web utility", false)).toBe(
      "CopyrightChecker: Check the music in your video",
    );
    expect(toolTitle("PufferPop", "Hold to inflate a pufferfish and let go as close to today's hidden burst point as you dare.", "browser game", true)).toBe(
      "PufferPop: Hold to inflate a pufferfish",
    );
    expect(toolTitle("Desmos Graphing Calculator", "A free graphing calculator that plots as you type.", "interactive explainer", true)).toBe(
      "Desmos Graphing Calculator: A free graphing calculator",
    );
  });
  it("drops words instead of running past a search result line", () => {
    const tagline = "x".repeat(80);
    expect(toolTitle("Hair Type Quiz by HairTypes.org", tagline, "interactive explainer", false)).toBe("Hair Type Quiz by HairTypes.org: interactive explainer");
    for (const len of [10, 25, 30, 40, 55, 70]) expect(toolTitle("n".repeat(len), tagline, "interactive explainer", true).length).toBeLessThanOrEqual(Math.max(TITLE_MAX, len));
  });
});

describe("taglineCuts", () => {
  it("never stops partway through a list or on a dangling word", () => {
    const cuts = (t: string) => taglineCuts(t).slice(1);
    expect(cuts("A falling-sand game where water, fire, plants and lava react to each other.")).toEqual(["A falling-sand game"]);
    expect(cuts("Gamepad tester for buttons, sticks, triggers and stick drift, right in your browser.")).not.toContain("Gamepad tester for buttons, sticks");
    expect(cuts("Turn any photo or video into ASCII, pixel, mosaic or LEGO art in your browser.")).not.toContain("Turn any photo");
    expect(cuts("A playful collection of free SVG generators and color tools.")).toEqual(["A playful collection of free SVG generators"]);
    for (const c of cuts("Free online tools to merge, split, compress and convert PDFs.")) expect(c).not.toMatch(/,\s*\S+$/);
  });
  it("prefers a clause break to a detail break", () => {
    expect(taglineCuts("A hands-on paper airplane game: fold, aim and send your creation over a hill town.")[1]).toBe("A hands-on paper airplane game");
  });
});

describe("tagHeading", () => {
  it("turns a tag into a readable heading", () => {
    expect(tagHeading("drawing")).toBe("Drawing tools");
    expect(tagHeading("open-source")).toBe("Open source tools");
    expect(tagHeading("svg")).toBe("SVG tools");
    expect(tagHeading("ai")).toBe("AI tools");
    expect(tagHeading("3d-print")).toBe("3D print tools");
  });
});

describe("structured data", () => {
  it("ties the organization to its profiles elsewhere", () => {
    const org = (siteGraph()["@graph"] as any[]).find((n) => n["@type"] === "Organization");
    expect(org.sameAs).toContain("https://github.com/ptrgiang/try-something");
  });


  it("dates a collection page only when the dates are known", () => {
    const base = { path: "/collections/a", name: "A", tools: [{ slug: "t", name: "T" }] };
    const dated = collectionLd({ ...base, published: "2026-11-01T00:00:00.000Z", modified: "2026-11-10T00:00:00.000Z" }) as any;
    expect(dated.datePublished).toBe("2026-11-01T00:00:00.000Z");
    expect(dated.dateModified).toBe("2026-11-10T00:00:00.000Z");
    expect(collectionLd(base)).not.toHaveProperty("dateModified");
  });
  it("lists collections by their own pages", () => {
    const ld = collectionIndexLd({ path: "/collections", name: "Collections", description: "Sets.", items: [{ path: "/collections/a", name: "A" }] }) as any;
    expect(ld.mainEntity.itemListElement).toEqual([{ "@type": "ListItem", position: 1, url: "https://trysometh.ing/collections/a", name: "A" }]);
  });

  it("ties a tool page to its application node", () => {
    const ld = toolPageLd({ path: "/tools/a", name: "A", description: "D.", published: "2026-10-27T00:00:00Z", modified: "2026-11-01T00:00:00Z", about: "https://trysometh.ing/tools/a#app" }) as any;
    expect(ld["@id"]).toBe("https://trysometh.ing/tools/a#page");
    expect(ld.mainEntity).toEqual({ "@id": "https://trysometh.ing/tools/a#app" });
    expect(ld.dateModified).toBe("2026-11-01T00:00:00Z");
  });
});

describe("sitemap", () => {
  const entries = {
    tools: [
      { category: "play", updated_at: "2026-12-01T00:00:00Z" },
      { category: "play", updated_at: "2026-12-05T00:00:00Z" },
      { category: "build", updated_at: "2026-11-20T00:00:00Z" },
    ],
    collections: [{ slug: "busy-week", updated_at: "2026-11-23T00:00:00Z" }],
  };
  const commits = { "/about": "2026-11-01T10:00:00+07:00", "/contribute": null, "/discover": "2026-10-30T00:00:00Z", "/makers": "2026-11-02T00:00:00Z" };
  const byLoc = Object.fromEntries(pageUrls(entries, ["play", "build", "learn"], commits).map((u) => [u.loc, u.lastmod]));

  it("dates list pages by what they show", () => {
    expect(byLoc["/"]).toBe("2026-12-05T00:00:00Z");
    expect(byLoc["/explore/play"]).toBe("2026-12-05T00:00:00Z");
    expect(byLoc["/explore/build"]).toBe("2026-11-20T00:00:00Z");
    expect(byLoc["/explore/learn"]).toBeNull();
    expect(byLoc["/collections"]).toBe("2026-11-23T00:00:00Z");
    expect(byLoc["/makers"]).toBe("2026-12-05T00:00:00Z");
  });

  it("dates pages written in code by their last commit, or not at all", () => {
    expect(byLoc["/about"]).toBe("2026-11-01T10:00:00+07:00");
    const xml = urlsetXml(pageUrls(entries, [], commits));
    expect(xml).toContain("<loc>https://trysometh.ing/about</loc><lastmod>2026-11-01</lastmod>");
    expect(xml).toContain("<loc>https://trysometh.ing/contribute</loc></url>");
  });
});

describe("llmsTxt", () => {
  const txt = llmsTxt({
    toolCount: 84,
    categories: [{ id: "play", label: "Play", blurb: "Small games and toys." }],
    collections: [
      { slug: "websites-like-neal-fun", title: "Websites like neal.fun", description: "Odd, delightful sites.", tool_count: 12 },
      { slug: "empty", title: "Empty", description: "", tool_count: 0 },
    ],
    tags: [{ tag: "drawing", title: "Online drawing tools and games", n: 6 }, { tag: "svg", title: null, n: 5 }],
  });

  it("says what the site is and links the pages answer engines should read", () => {
    expect(txt.startsWith("# Try Something\n\n> Try Something (https://trysometh.ing/) is an open-source directory of 84 ")).toBe(true);
    for (const link of [
      "(https://trysometh.ing/explore)",
      "(https://trysometh.ing/explore/play)",
      "[Websites like neal.fun](https://trysometh.ing/collections/websites-like-neal-fun): 12 tools. Odd, delightful sites.",
      "[Online drawing tools and games](https://trysometh.ing/tags/drawing)",
      "[SVG tools](https://trysometh.ing/tags/svg)",
      "(https://trysometh.ing/makers)",
      "(https://trysometh.ing/feed.xml)",
      "(https://github.com/ptrgiang/try-something)",
    ])
      expect(txt).toContain(link);
  });

  it("leaves out collections with nothing in them", () => {
    expect(txt).not.toContain("/collections/empty");
  });
});
