# Changelog

All notable changes are documented here. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.8.0] - 2026-12-24

Editor guides, weekly digest, maker emails and SEO hygiene

### Added

- Tool pages can carry a short editor's guide: how to use the tool, what is good to know first, and similar tools with how each one differs. Admins write it in `/admin/tools`; empty sections stay off the page (migration 0025).
- Weekly picks email digest (`5 things worth trying, once a week`): opt-in signup on the home page and `/collections`, one-click unsubscribe at `/digest/unsubscribe`, and an admin composer/sender at `/admin/digest` (migration 0026).
- Automatic "Your tool is live" email sent when an editor approves a submission, giving makers direct links to their listing, verification and embeddable badge.
- Optional checked facts (price, account, source code) right on the moderation approval form, saved onto the published tool in one step.
- One-click tag merge on `/admin/tags` and popular tag suggestions on `/submit`.
- A "Maker & sign-in views" tile on `/admin/stats` separating `/submit`, `/login` and `/makers` from explorer traffic.

### Changed

- Tag parsing splits on commas, `#` and newlines instead of spaces so multi-word tags stay hyphenated, and singular/plural aliases (`image` → `images`, `converter` → `converters`, `games` → `game`, etc.) 301-redirect to one canonical tag and stay out of sitemaps and `/llms.txt`.
- Non-discovery pages (`/submit`, `/login`, `/makers`, `/404`) stay out of the discovery funnel so conversion rates reflect real explorers.
- Anonymous catalog HTML responses set edge caching (`public, max-age=0, s-maxage=300, stale-while-revalidate=3600`, `Vary: Cookie`), and tool cards with real cover images skip embedding hidden fallback SVGs.
- Home page hero and search spacing tightened and the floating submit nudge removed from `/` so visitors reach browsable tools sooner.

## [0.7.0] - 2026-12-15

Collections on the home page and landing pages in stats

### Added

- The home page lists the newest collections by name, so each one is a click from the front page.
- Landing pages in `/admin/stats`: which page each visit from a known source (ChatGPT, Google, a maker's badge) started on, with how many engaged and clicked Try. Counts from migration 0024 on.
- An "Engaged visitor-days" tile next to Visitor-days, which bots that load one page and leave barely move.

### Changed

- Visits from cloud and hosting networks, and from browsers that report they are automated, no longer count in stats.
- `/makers` and `/discover` count as pages in stats; they were left out before.

### Fixed

- Indexed tag pages no longer carry the " - Try Something" title suffix. 0.6.0 had the rule the wrong way round.

## [0.6.0] - 2026-12-09

llms.txt, https redirect and clearer tool titles

### Added

- `/llms.txt`: a plain-text map of the site for answer engines and language models, saying what Try Something is and how tools are reviewed, with links to Explore, each category, the collections, the indexed tag pages, `/makers`, the RSS feed and the source code.
- `/favicon.ico`, for the apps and crawlers that ask for it directly.
- The site's `Organization` structured data names its GitHub repository (`sameAs`).

### Changed

- Plain `http://` requests redirect to `https://` (301), so only one host is crawled.
- Tool page titles keep what the tool does: a long tagline is shortened at a clause or a trailing detail ("CopyrightChecker: Check the music in your video") instead of falling back to "web utility to try in 30 seconds".
- The " - Try Something" title suffix is decided by kind of page: tool, tag, category and collection pages never carry it, every other page always does.
- Meta descriptions stay within 160 characters, cut at a sentence or clause, and joined fields on tool pages end with a full stop ("…before you post. Try it: …").
- Every entry in the page and tag sitemaps has a `lastmod`: list pages by their newest tool or collection, tag pages by their newest tool or editor change, and pages written in code by their last commit.

## [0.5.1] - 2026-12-04

Listing checks on the submit form

### Added

- Listing checks on `/submit` and when resubmitting: the form warns about the fixes editors ask for most (a description with "free", sign-up or privacy notes, a colon or a list of features; a tagline after the product name; a link in "What to try"; prices or credits in "Why"; no tags). Each field shows its warning once it's left, and the first submit lists them all with **Send as is**, so a warning never blocks a post. Posts without JavaScript get the same list from the server before the bot check. The moderator's review page shows the same checks.

### Changed

- The description and "Why" hints, the Tags label and the **Before you send** checklist now say to leave out "free", sign-up and pricing.

## [0.5.0] - 2026-11-27

Checked facts on tool pages, fewer thin tag pages

### Added

- Checked facts on tool pages: editors record what a tool costs (free, free with paid extras, paid), whether it needs an account, and its open-source repository, in the **Checked facts** part of `/admin/tools/<id>` (moderators too). The page shows an **At a glance** box with the date they were checked, adds them to the page description, and marks free tools as free in its structured data. A fact nobody checked stays empty and is never shown.

### Changed

- Tag pages need at least 5 tools to be indexed and listed in the sitemap (was 2). Two and three-tool tag pages were a third of the indexed site and repeated the category and collection lists.
- Tool page titles drop words before they would run past a search result line, and say "free" only for tools checked as free.

## [0.4.0] - 2026-11-26

Ship Track visit counts and automated releases

### Added

- Releases follow the Ship Standard: each version in this changelog starts with a one-line summary that becomes the GitHub Release title (`v0.3.1: Edit published listings`). `npm run ship -- minor "Summary"` cuts a version on `main`, the production deploy publishes its release with `scripts/ship-release.mjs`, and `npm run ship:check` checks the repository against the standard.
- Visit totals for the Ship Something dashboard through Ship Track: one tag on every page (left out for staff), with `https://ship.trysometh.ing` allowed in the CSP. It sets no cookies, stores nothing on the device and keeps no IP address; Try it clicks, sign-ups and submissions are counted by name only. Our own `/api/pv` counts are unchanged. The privacy page says so.

## [0.3.1] - 2026-11-26

Edit published listings

### Added

- Editors can fix a published listing at `/admin/tools/<id>` (the **Edit listing** link in `/admin/tools`): description, what to try and why (admins only, since it's the submitter's wording), category, tags and the cover image. **Use the site's share image** finds the product's own share image; a cover URL is only saved if it returns a real image, and an empty one goes back to the generated art. Each save is logged with the fields that changed and an optional note, the page shows the tool's history, and a save from a stale form is refused rather than overwriting a newer change.
- Unhiding a tool in `/admin/tools` takes an optional note for the history.

## [0.3.0] - 2026-11-19

The people behind the tools

### Added

- A page for makers at `/makers`: what listing gives them (credit and a link back, the Verified maker mark, their own numbers, updates that resurface, the badge), how review works, recently verified makers and a short FAQ. Linked from the home hero, the footer and the mobile menu; signed out, `/submit` now says what you get before asking you to sign in.
- **Submit** is always in the desktop header (an icon below 1240px). Between 901 and 1180px the header search becomes an icon that opens quick search, which also fixes a horizontal scroll at 901px.
- Makers and finders get a card per listed tool in My submissions instead of one wide table: cards seen, page views, try clicks and try rate for the last 30 days with the change from the 30 days before, daily charts for views and try clicks, where on the site people found the tool, and all-time totals, with Verify, Post an update and Get a badge next to each.
- Follow makers and finders from their profile or from the credits on a tool page. `/me/following` shows new tools from the people you follow, and you get a notification when one of them has a tool published. Who follows whom isn't shown to anyone else; a profile shows only how many people follow it (hidden at zero). One account can follow up to 500 people, so a throwaway account can't pad everyone's counts.
- People who saved a tool get a notification when the maker's update to it is approved, linking to the update on the tool page (the maker who posted it isn't notified).
- Your own lists: **Add to list** on any tool page (and in quick view) adds it to a named list or makes a new one. Lists are private by default and managed at `/me/lists`; a public list gets a page at `/users/<handle>/lists/<slug>` and shows under a new Lists tab on the profile. Public list pages say they're made by people, not editors, and have a **Report this list** button; search engines may index a list once it has three tools.
- List moderation: reported lists join the Reports queue, and three reports from different people hide a list until a moderator decides. `/admin/lists` shows public and hidden lists with search, Hide (with a reason the owner sees) and Restore, all in the audit log. A hidden list disappears from its owner's profile and link for everyone else; its owner still sees it, with the reason, and moderators can still open it.
- Notification settings at `/me/settings/notifications`: turn off replies, comments on tools you listed, updates to tools you saved or new tools from people you follow. Reviews of your own submissions always arrive.
- **Tried** marks: opening a tool with Try it marks its card and tool page on this device. Surprise me and Discover skip tools you've already tried while others are left, and `/tried` lists them newest first with a way to clear the list. Nothing is stored on the server.
- The home page has a **Made and found by people** section: cards for the people who listed tools (their newest covers, name, handle, tool count, followers and the Verified maker mark, linking to their profile) and public lists with at least three tools. It stays hidden until at least two people have listed tools or a list is big enough.
- `/makers` shows recently verified makers as people (avatar, name, their tools) instead of tool cards, and adds **What your numbers look like**: the stats card from My submissions filled with made-up numbers, clearly tagged as an example and not clickable.
- A tool page names who's behind it right under the tagline: "Made by …" with the Verified maker mark, or "Found by …", linking to their profile. When the person who listed a tool says they made it, the credits now say "Made by" instead of "Submitted by".
- When the people or verified makers sections have room left, the last card invites you to submit a tool and be shown there.
- `/discover` has a **Just deal me one** button on the empty deck, which deals an Anything round without picking a mood first.
- A tool made by someone who runs Try Something (an admin or moderator) says so: "Made by the Try Something team" on its slide in the home hero, and a "Try Something team" tag next to the maker on its page.

- Editors can give a tag page a title at `/admin/tags` ("Online whiteboards" for #whiteboard). It becomes the page's heading and search title; without one the heading is built from the tag ("Drawing tools", "SVG tools") instead of showing the hashtag.
- Collections can carry an intro (a few paragraphs under the description) and the editor's note for each tool now shows on its card, so a collection can explain why each pick is there. Notes can be edited in place at `/admin/collections`. Collection pages also show when they were last updated and link to the other collections.
- A tool page links to the collections it is part of.

### Changed

- People cards count what someone made and what they found apart ("1 made · 5 found") and lead their covers with what they made, so a maker's card never fronts someone else's tool. On `/makers` they show only tools the person made.
- A profile says which of its made tools Try Something verified instead of always "Not verified", shows the Verified maker mark by the handle, and leaves zero counts out.
- On a tool page on wider screens, Try it and Save share the first row and Add to list, Share and Another one sit on a smaller second row, instead of one button wrapping alone.
- In the two-up phone grid, Try it is an outlined button instead of solid black, so the covers lead.
- People, list and collection cards use one cover frame whatever the number of tools, so names and counts line up across a row. One or two tools fill the frame without being cropped.
- Shorter search placeholders, so they aren't cut off in the header or on phones. On phones, a section's link sits under its intro instead of beside it.
- `/collections` avoids showing the same tool on the cover of more than one collection when a collection has others to show.
- Phones get two cards a row on the home page and Explore, so twelve tools take about half the scrolling. On a tool page, Try it takes the full width and Save, Add to list, Share and Another one share one row.
- Zero counts are left out on tool pages as they already were on cards (hearts, views, saves, the comment count), and the comment link says “Comment” until there is one. The GitHub badge shows the star count from 50 stars; until then it says GitHub.
- Migration `0022` rebuilds the `report` table so lists can be reported (rows copied over), adds `hidden_at` and `hidden_reason` to `user_list`, `list_id` to `moderation_event`, and the `notification_mute` table.
- Migration `0021` adds `user_list` and `user_list_item`. Migration `0020` rebuilds the `notification` table to allow the two new kinds (with `update_id` and `tool_id` columns) and adds the `follow` table. Existing notifications are copied over.

- "You might also like" on a tool page is now "Games like Patatap" / "Tools like Haikei" / "Sites like The Deep Sea", with up to eight tools. Only tools that share the category or a tag are listed, single-tag matches from other categories only fill a short list, and the heading names the category when every tool is in it; random top-ups are gone.

- Tool pages that can't fit their tagline in the title read "Name: browser game to try in 30 seconds" instead of repeating "browser"; any title over 60 characters drops the " - Try Something" suffix rather than being cut off in search results.
- Collection titles read "Title: 8 to try in your browser" like tag pages; both shorten to "…: 8 to try", then to the heading alone, before a search result would cut them off.
- Clearer titles for Collections and Discover. `/collections` and tool pages carry more structured data (the list of collections; the page with its published and updated dates).
- The sitemap gives the home page and Explore a last-modified date.

### Fixed

- In the two-up grid in a narrow desktop window, the Save and Try it row sat 12px right of its card.
- The **New** chip covered the start of the name drawn on generated cover art.
- On phones, Browse by category snapped its first tile to the screen edge, losing the side margin.
- Buttons and other styled elements marked `hidden` still showed, such as **Clear this list** on an empty `/tried`. The `hidden` attribute now always wins.
- `/makers` scrolled sideways at 375px (the Verified maker badge sample now drops under its heading), and its recently verified makers sat one gutter in from the rest of the page. The "Know a cool tool?" prompt no longer shows there.
- CI installs Chromium without apt, so an Ubuntu mirror outage no longer fails the end-to-end job before it runs.
- The search box on the admin Roles page had no styling.
- Signed in on a phone, the header no longer wraps to two rows at 375px: the GitHub badge gives way to the bell and avatar below 480px (it stays in the footer).

- Views, tries and cards seen on Discover were dropped as an unknown surface and showed up as unattributed; they now count as "Discovery sessions".

- `robots.txt` blocked tool cover images: `Disallow: /me` also matched `/media/`. Directory rules now end in a slash.
- Search results, filtered lists and later pages said `noindex, nofollow` while naming `/explore` as canonical. They are now `noindex, follow` with no canonical, so the tools they link to stay reachable.
- The home page headline was in the markup twice (once for screen readers, once animated); it is there once, with the static sentence as its accessible name.
- Sign in, Feedback and "Another one" links are `nofollow`, so crawlers stop collecting a blocked URL per page.

## [0.2.0] - 2026-10-30

Discover by mood

### Added

- Cards show a "New" or "Updated" chip for a week after a tool is published or resurfaced, so it's clear why it sits near the top of Picks.
- RSS feed of the 30 newest tools at `/feed.xml`, linked from every page's head and the footer.
- Discovery sessions at `/discover`: pick a mood (anything, make, play, learn, get something done) and get three tools one at a time, with the 30-second try, Try it and Save, then three more. No repeats within a session and quieter tools come up more often. No account or script needed; the home hero links to it as "Discover by mood", with a compass icon so it is not mistaken for Surprise me. The page is laid out as a card deck: mood chips beside a stack whose face-down cards are what is left of the round, and Next, Restart and the mood chips swap the deck in place, each with its own motion: Next throws the top card off while the cards behind move up (the next card and its cover are fetched ahead, so it starts at once), Restart tucks the card back and shuffles the deck, and a new mood clears the deck and deals a fresh one. Links still work as plain navigation without script, with modifier keys or if a fetch fails; reduced motion swaps without animation; Back and Forward work. Discover is in the main header.
- Animated stickers, drawn on canvas with the MIT-licensed [fun-isometric](https://github.com/kelvinkn17/skills) kit (vendored in `src/stickers/`) and painted in the site palette. They play once when they come into view, rest on a still frame and show only that frame with reduced motion; the kit loads only on pages that show one. Placed on the Discover deck and mood chips (a die, pen, controller, book and briefcase), the empty states of Discover, Saved, Notifications and search (on Explore and in the Ctrl+K palette, both now suggesting popular tags), the 404 page, the submitted and feedback-sent notices, an unlocking padlock with a check on maker verification, the "Top tool of the day" badge and the home page's Top today, a heart over the Heart button, and a one-time toast on the first Save.
- When a tool goes live, Notifications and My submissions (for a week) show a banner with Share, See the listing and, for tools the user made, Get a badge.
- Feedback page (`/feedback`, linked from the footer) for bugs, broken tools and ideas, with no account needed: Turnstile, 5 per hour per sender, stored in D1 and handled by moderators at `/admin/feedback`. Signed out, "Report listing" on a tool page opens it with the tool filled in.
- Surprise me in the desktop header (icon only between 900 and 1100px).
- About explains what gets listed and what doesn't.
- GitHub Discussions are open for questions, bug reports and ideas; README has a Technical decisions section.
- "Try it" links carry `utm_source=trysometh.ing&utm_medium=referral`, so a tool's own analytics can see visits from here; a link's existing UTM tags are kept.

### Changed

- Admins can review and publish their own submissions and approve their own tool updates; moderators still need someone else to review theirs.

### Fixed

- Submissions made without "Fetch details" now get the site's share image too: the server looks it up when the form didn't include one.
- The review page no longer flags a just-approved submission as a "Possible duplicate" of the tool it published.
- The share image lookup also reads a `<meta name="thumbnail">` screenshot when a site has no og/twitter image.
- Architecture, roadmap and deployment docs match what's built; the production security checklist is ticked as of 2026-10-28.
- The footer says "1 star", not "1 stars".
- The home slideshow shows up to 10 featured tools instead of 5, so a tool featured at position 6 or later appears in it.

### Security

- `satori` stays on 0.30 despite GHSA-wx4j-mvgx-mqwp: newer releases can't run on Workers, and its SVG is only rasterized to PNG, never served (see "Dependencies" in `docs/ARCHITECTURE.md`).

## [0.1.0] - 2026-10-27

First public release

The first public release; the site runs at https://trysometh.ing.

### Browsing and profiles

- Quick search from any page: Ctrl+K (⌘K on a Mac) or "/" opens a search box with live results, arrow-key selection and a link to all results. With an empty query it shows what's trending this week.
- The quick view opens the tool page itself over the list, comments column included, so you can post, reply, edit and delete without leaving it; Previous/Next or ←/→ step through the list. Tool pages have a Share button that uses the system share sheet on phones and copies the link elsewhere.
- Tool pages read top to bottom in one column (name, cover, "Try this in 30 seconds", actions, why, credits). When comments are on, they sit in a column on the right that stays in view while you scroll; on phones they follow the details.
- Profile headers are centered: a large photo over a soft band, the name in big type, bio, website and join date, then one row of real counts (made, found, and the hearts and saves those tools got).
- Profiles have tabs: Made and Found for everyone, plus Saved and Hearted that only the owner sees.
- "Top today" on the home page ranks today's (UTC) most active tools by the same score as Trending, and appears only once at least three tools pass a minimum of real activity. A tool that was first on a finished day shows a "Top tool of the day" badge for the last 90 days.
- Two new categories, Utilities (convert, compress, share and fix files) and Business (invoices, pitches, branding, numbers); Productivity now means timers, notes and to-dos.
- 19 more seed tools so every category has picks, including the first Utilities and Business ones; PairDrop, Wormhole and Squoosh moved from Productivity to Utilities.
- Stats audit: a visitor-day discovery funnel (visited → engaged → clicked Try) with step conversion and drop-off, by place and by acquisition source (`utm_source`, `utm_medium`, `utm_campaign`, or referrer; unknown stays "Direct or unknown"). Try clicks not credited to a place show as "Unattributed". Rates under 30 show as "too few". Tiles say visitor-days instead of implying distinct people. The try ÷ view rate is gone. A note marks non-production data.
- Analytics no longer count scripted browsers, signed-in staff, or try/view beacons from browsers sending GPC / DNT (page views and card impressions already respected it). Middle-click on Try now counts. Surprise me is its own place.
- Retention cohorts leave out staff accounts; verified makers whose tools got try clicks or saves are counted.
- Lists default to a new **Picks** order: featured tools, then new or recently updated tools, then tools fewer people have seen, reshuffled daily. New, Trending and Popular are still in the sort menu.
- Makers can post product updates to their published tools. Moderators review them at `/admin/updates`; approved notes show on the tool page, and a meaningful update can be resurfaced in Picks once every 90 days.
- The home hero opens on a different featured tool each day, and the first rows of the home list no longer repeat the hero's tools.
- Home picks: the newest editor-published collection appears under search with its title and date ("Worth trying this week" for its first week). Editors refresh it by publishing a collection.
- "Share it with credit" in the hero links to Submit.
- Discovery analytics on our own D1: cards seen on screen, and tool views and try clicks credited to the place the tool was found (hero, picks, Explore, search, tags, collections, related, ...), plus daily explorers who tried a tool. Shown in `/admin/stats` with collection results and tools that are seen but rarely tried.
- Surprise me skips tools already shown in the visit, moves to another category, and leans toward tools with fewer recent views.
- My submissions shows cards seen, views, try clicks, saves, hearts and comments for your published tools.
- Cards leave out zero counts; the heart button stays.
- The home search box no longer spills out of its band on phones.
- Tool cards in a row line up: titles, taglines, and the site link with its counts start on the same line even when one card's text runs longer.
- Search results put tools whose name matches first, then tagline, tags and the try-this text, before the chosen sort.
- The home page ends with "Browse by category": a tile per category with its real tool count and an original illustration of what the category is about. Categories with no tools yet are left out.
- Lists filter from one row that sticks to the top at every width: a Sort menu (New, Trending, Popular, plus the timeframe for Popular) beside scrolling category tabs. Esc or a click outside closes the menu.
- Cards are lighter: name, a two-line tagline, then one row with the site (↗, opens it and counts as a Try) and the counts; tags live on the tool page. Grids show four columns from 1280px, and tool pages suggest four similar tools.
- Editors can write a short intro for each tag under Admin → Tags (migration 0011, audited); it shows on the tag page and as its description.

### Search engines and search terms

- Categories have their own pages at `/explore/<category>` with a short intro; old `?category=` links redirect there (301), keeping other filters.
- Every indexable page carries one JSON-LD graph: WebSite (with a search box action) and Organization, plus BreadcrumbList on tool, tag, category and collection pages, CollectionPage with the listed tools on tag, category and collection pages, and ProfilePage on profiles.
- Clearer titles and descriptions: tool pages say what kind of tool it is and who made it, tag and category pages say how many tools they hold.
- `/sitemap.xml` is now an index of `/sitemaps/pages.xml`, `/sitemaps/tools.xml` (with each cover as an image) and `/sitemaps/tags.xml`.
- `/admin/stats` lists the most searched Explore terms (migration 0012), each counted once per visitor per day and kept 180 days. Terms that look like an email, a link or a long number are never stored, and terms that find nothing are highlighted.

### Notifications

- A bell in the header counts what's new for you, and `/me/notifications` lists it (migration 0013): an editor asking for changes to, publishing or turning down your submission, a reply to your comment, and a new comment on a tool you listed. Opening the list marks everything read.
- Notifications point at the submission or comment rather than copying it, so a comment that is hidden or deleted disappears from the list. They are created in the same batch as the change they report and kept 90 days. Nothing is emailed.

### Submit form

- Clearer submit and edit form: styled made/found choice that shows which is picked, hints above each field, live character counts, a category select and a cover drop zone that match the rest of the site, and "Optional" marked the same way everywhere.
- The cover now has its own step; the rights checkbox appears once an image is picked, and a picked image can be removed again.
- After a failed submit, a summary at the top links to each field that needs a fix, and those fields are outlined in red.

### Share cards

- Tool, tag, category and collection pages get their own 1200×630 share image (`/og/<kind>/<id>.png`), drawn on the Worker with satori and resvg: the page title and blurb beside the tool covers, or generated art for tools without one. Each card is kept in R2 under `og/` and its URL changes whenever what it shows changes. Profiles and other pages keep the default image.
- Pages now declare the share image's type, size and alt text.
- Maker badges: makers get a **Get a badge** page (`/me/share/<slug>`) with HTML and Markdown snippets for a "Listed on Try Something" badge, or a "Verified maker" one once verified, in light and dark. The SVG at `/badge/<slug>.svg` has its words drawn as paths (`npm run badges:build` regenerates them), sets no cookies, and never reveals a tool's moderation state; links carry `utm_source=badge`.
- Makers can claim editor-picked listings: unowned editorial tools show **Made it? Claim this listing**, and the same proof as maker verification (meta tag or `/.well-known/trysometh.ing.txt`) moves the listing to their account as a verified maker, with a `maker_claimed` audit row. Listings someone already owns can't be claimed.

### Tool covers

- Submitters can upload a cover image (JPEG, PNG or WebP). The browser resizes it to 1600px and re-encodes it, the server checks the bytes and size, and it is stored privately in R2 (`TOOL_IMAGES` binding, migration 0010) until a moderator publishes it. Submitting one requires confirming the right to share it.
- Covers now follow one order everywhere: the uploaded image, then the site's own share image, then the generated illustration. Moderators see both images on the review page and choose which to publish.
- Replacing or removing a cover, or deleting the account before publication, deletes the file.
- The 16 new seed tools use their sites' share images where one exists (14 of 16).

### Fixes

- Maker verification failed with an SQL error because two string literals had lost their quotes.
- Narrow screens no longer scroll sideways on the submit form.
- Covers are shrunk once to 960px WebP with Cloudflare Images and kept in R2 (re-read from the source every 90 days), so the heaviest share image went from 2.2 MB to 73 KB and Explore's mobile Lighthouse score from 72 to 95.
- The hero's typed word uses a slightly darker coral so it meets the 3:1 contrast minimum for large text.
- The first cover on a page (featured slide, first card, tool page) loads with high priority instead of lazily, which cut the home page's mobile LCP from 5.0 s to 2.1 s in Lighthouse.
- Heart, logo and quick-search buttons have accessible names that include their visible text; the featured slide is no longer an `article` with a `group` role.
- Comments are on in production (plain text, rate-limited, hidden after three reports until a moderator decides).
- GitHub links open in a new tab. The account and mobile menus close on a click outside or Escape, and Sign out highlights the full row like the other menu items.

### Discovery

- Tag pages at `/tags/<tag>` list every tool with that tag, with related tags (tags that appear on the same tools) and their counts. Tool tags and the home page's popular tags link there; tags with at least two tools are in the sitemap.
- Explore takes a `tag` filter, shown as a removable chip.
- Popular has a timeframe: past month, past year or all time. Trending stays at the last 7 days.
- Tool pages show "More from <maker>" (same maker name, or the same person's own submissions) and "You might also like", ranked by shared tags and category.
- The quick view has a sticky bar with the tool name, heart, save and Try it, and Previous/Next buttons. ← and → step through the cards of the list behind it without adding history entries, so Back still returns to the list.

### Settings and account pages

- One Settings page at `/me/settings` with sections for Profile, Sign-in methods and Delete account (sidebar on desktop, tabs on phones); the account menu's Settings link now opens it. The old `/me/profile`, `/me/sign-in` and `/me/account` URLs redirect.
- Account and moderation pages sit in a centered column instead of hugging the left edge.
- On tablets and phones the category chips get their own row and fade at the edge to show they scroll.
- Admin → Tools turns into cards on phones; Saved tools and the 403 page have proper empty and error states; staff profiles say Admin or Moderator.
- The sign-in code email has a branded HTML version alongside the plain-text one, and pasting a code copied from it fills all six digits.

### Seed tools

- 16 new tools, so every category has at least three: Infinite Craft, The Deep Sea, WindowSwap and Radio Garden (Fun); Silk, tldraw, Kleki and JS Paint (Create); PairDrop, Wormhole, A Soft Murmur and Pomofocus (Productivity); The Evolution of Trust and Seeing Theory (Learn); Quick, Draw! (Play); Realtime Colors (Design). Each was opened in a browser and works without an account; makers are named only where we could confirm them.
- Every seed tool was opened and its 30-second try checked in a browser. Blob Opera, Haikei and PatternPad now say which button to press first, matching their current pages.

### Profile photos

- Upload a profile photo in Settings → Profile. It is cropped to a square and resized to 256px in the browser, checked again on the server (JPEG, PNG or WebP by their bytes, size limits) and stored in R2 (migration 0009, `AVATARS` binding).
- Without an upload, the photo from Google or GitHub is used; you can switch to initials instead.
- Photos show on public profiles, next to comments and in the account menu. Moderators can remove one from the profile page, with an audit row.

### One person, one account

- Signing in with Google, GitHub or an email code using the same verified email lands in the same account; accounts are never created for an email the provider hasn't verified.
- Settings → Sign-in methods (`/me/settings/sign-in`) to connect another provider (even with a different email) or disconnect one, never the last.
- Clear messages when an automatic join is refused; migration 0008 adds a case-insensitive unique index on email.

### Stats

- `/admin/stats` for moderators: visitors, page views, tool views, try clicks, top tools (with try rate), pages, sources, countries, phone share, community activity, and weekly retention of new accounts, for 7/30/90 days against the previous period.
- Site analytics counted on our own Worker and D1: a page-view beacon with no cookies or browser storage, daily totals only, visitors de-duplicated with the existing daily IP hash. Staff pages, bots, and browsers sending Global Privacy Control or Do Not Track are left out.
- Migration 0007 (site analytics); Privacy page and moderation runbook updated.

### M1 community

- Public profiles (`/users/:handle`) that exist only once a handle is chosen; profile settings with handle rules (reserved names, weekly change limit).
- Comments and one level of replies on tool pages, with edit and delete for authors, rate limits, duplicate guard, and a `COMMENTS_ENABLED` switch (off in production for now).
- Reports for listings and comments from a shared dialog; three reports auto-hide a comment pending review.
- Moderation area with tabs: Submissions, Reports, Comments, Tools (now with featured order), Collections (create, order, publish) and Roles (admins only). All actions audited.
- Maker verification by meta tag or `/.well-known/trysometh.ing.txt`, shown as a Verified maker badge.
- Self-serve account deletion; Privacy and Terms updated for profiles, comments and reports.
- Migrations 0005 (community) and 0006 (maker verification); unit and E2E tests for all of the above.

### Design v1 (first public commit)

The interface is design v1 (see ROADMAP.md).

- Astro 7 SSR app on Cloudflare Workers + Static Assets with D1 and KV bindings.
- D1 schema: Better Auth tables, tools, submissions, moderation events, bookmarks, hearts, daily tool stats, collections, rate limits.
- Design v1: editorial cream/coral/lavender/butter look, cursor-click logo and favicons, custom cursors and scrollbar, Open Graph images.
- Home: typewriter headline, crossfading featured slideshow, search band with popular tags, list filters (category, New/Trending/Popular) that update in place with skeleton loading, dismissible "submit a tool" nudge.
- Cards with the product's own share image (original illustration as fallback), hover Save/Try actions, heart/view/save counts.
- Quick view: tool pages open in a dialog over the list, with their own URL, Back/Forward and Escape support.
- Explore with large search, result count, sticky filters and infinite scroll; tool pages with "More in category", "Try next" and a sticky mobile Try bar; collections with cover mosaics; Surprise me.
- Hearts (signed-in, one per account) and page views counted once per visitor per tool per day from a daily-rotating salted IP hash.
- One engagement score (view 1, try 3, heart 5, save 5) for Trending (last 7 days) and Popular (all time); New is newest first. Only totals are shown, never the score.
- Sign-in with GitHub and Google (Better Auth); email OTP through Cloudflare Email Service as "Try Something <hello@trysometh.ing>", enabled once a real Turnstile secret is set.
- URL-first submission flow in three steps ("I made this" / "I found this"), SSRF-safe metadata suggestions, duplicate detection, Turnstile, rate limits.
- My submissions: status, editor notes, edit & resubmit, withdraw.
- Review dashboard with status filters, decisions with reasons, audit history, hide/unhide published tools.
- About, Contribute, Privacy and Terms pages.
- Sign-in card: Google, GitHub and email code in one place, "Last used" hint, loading states, invisible Turnstile, a focused code step with resend countdown and auto-submit.
- Real GitHub star count with KV cache and stale fallback; hidden when unavailable.
- Sitemap, robots (non-production hosts are not indexable), canonical URLs, Open Graph, JSON-LD.
- Security headers and Astro CSP with hashed scripts/styles.
- README with the brand logo for light and dark themes (`scripts/render-readme-logo.mjs`).
- Repository policy: TRADEMARK.md, AGENTS.md, fork-and-email contribution model, runbooks (moderation, takedown, rollback).
- Staging environment, migration guard in CI, manual "Promote to production" workflow, Dependabot, CODEOWNERS.
- `hello@trysometh.ing` via Cloudflare Email Routing.
- Unit tests and Playwright end-to-end flow tests.
- 13 editorial seed tools (links checked live; manual try QA pending).

[Unreleased]: https://github.com/ptrgiang/try-something/compare/v0.4.0...HEAD
[0.4.0]: https://github.com/ptrgiang/try-something/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/ptrgiang/try-something/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/ptrgiang/try-something/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/ptrgiang/try-something/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/ptrgiang/try-something/releases/tag/v0.1.0
