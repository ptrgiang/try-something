// Transactional email bodies. Mail clients ignore <style> and external CSS unevenly, so the HTML
// is table-based with inline styles only, and every message also carries a plain-text part.

import { badgeEmbed } from "./badges";

const SITE = "https://trysometh.ing";
const C = {
  coral: "#ff6a45",
  coralText: "#f45f3a",
  lavenderSoft: "#f3eeff",
  butterSoft: "#fff9d9",
  ink: "#17141f",
  ink2: "#474152",
  muted: "#7a7384",
  cream: "#f4f0e8",
  paper: "#fffdf9",
  line: "#e6dfd5",
};
const SERIF = "Georgia,'Times New Roman',serif";
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export interface EmailBody {
  subject: string;
  text: string;
  html: string;
}

function emailLayout(opts: { title: string; preheader: string; eyebrow: string; heading: string; bodyHtml: string; footerHtml?: string }): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${escapeHtml(opts.title)}</title>
</head>
<body style="margin:0;padding:0;background:${C.cream};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(opts.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.cream};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
<tr><td style="padding:0 4px 18px;font-family:${FONT};font-size:20px;font-weight:700;color:${C.ink};letter-spacing:-0.01em;">
<a href="${SITE}" style="color:${C.ink};text-decoration:none;">trysometh<span style="color:${C.coral};">.ing</span></a>
</td></tr>
<tr><td style="background:${C.paper};border:1px solid ${C.line};border-radius:20px;padding:32px 28px;font-family:${FONT};color:${C.ink};">
<p style="margin:0 0 8px;font-size:13px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${C.muted};">${escapeHtml(opts.eyebrow)}</p>
<h1 style="margin:0 0 14px;font-size:24px;line-height:1.25;font-weight:800;color:${C.ink};">${escapeHtml(opts.heading)}</h1>
${opts.bodyHtml}
</td></tr>
<tr><td style="padding:18px 4px 0;font-family:${FONT};font-size:13px;line-height:1.5;color:${C.muted};">
Try Something · an open-source home for things worth trying<br>
<a href="${SITE}" style="color:${C.ink2};">trysometh.ing</a>${opts.footerHtml ?? ""}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

const button = (href: string, label: string, dark = true) =>
  `<a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:${dark ? C.ink : C.cream};color:${dark ? "#ffffff" : C.ink};text-decoration:none;font-weight:700;font-size:15px;border:1px solid ${dark ? C.ink : C.line};">${escapeHtml(label)}</a>`;

export function signInCodeEmail(otp: string): EmailBody {
  const code = escapeHtml(otp);
  const bodyHtml = `<p style="margin:0 0 22px;font-size:16px;line-height:1.55;color:${C.ink2};">Enter it on the sign-in page to continue to Try Something.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td align="center" style="background:${C.cream};border-radius:14px;border-bottom:3px solid ${C.coral};padding:18px 12px;font-family:'SFMono-Regular',Menlo,Consolas,monospace;font-size:34px;font-weight:700;letter-spacing:0.3em;color:${C.ink};">${code}</td></tr>
</table>
<p style="margin:22px 0 0;font-size:14px;line-height:1.55;color:${C.muted};">It expires in 10 minutes and works once. If you didn't ask for it, you can ignore this email; nobody can sign in without the code.</p>`;
  return {
    subject: `${otp} is your Try Something sign-in code`,
    text: `Your sign-in code is ${otp}\n\nIt expires in 10 minutes and works once.\nIf you didn't request it, ignore this email.\n\n— Try Something (${SITE})`,
    html: emailLayout({ title: "Your sign-in code", preheader: `Your code is ${otp}. It expires in 10 minutes.`, eyebrow: "Sign-in code", heading: "Here's your code", bodyHtml }),
  };
}

/** Sent once when an editor publishes a user's submission, embedding its share card and maker links. */
export function toolPublishedEmail(opts: { name: string; slug: string; made: boolean }): EmailBody {
  const slug = encodeURIComponent(opts.slug);
  const listingUrl = `${SITE}/tools/${slug}`;
  const ogImg = `${SITE}/og/tool/${slug}.png`;
  const shareUrl = `${SITE}/me/share/${slug}`;
  const verifyUrl = `${SITE}/me/verify/${slug}`;
  const lead = `An editor tried ${opts.name} and published it on Try Something. Here is your share card and listing:`;
  const actionsRow = opts.made
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td valign="middle" style="padding-right:8px;">
<a href="${escapeHtml(listingUrl)}" style="display:inline-block;padding:11px 18px;border-radius:12px;background:${C.ink};color:#ffffff;font-family:${FONT};font-size:14px;font-weight:700;text-decoration:none;margin-right:8px;">See listing &rarr;</a>
<a href="${escapeHtml(shareUrl)}" style="display:inline-block;padding:10px 15px;border-radius:12px;background:${C.lavenderSoft};color:${C.ink};font-family:${FONT};font-size:14px;font-weight:700;text-decoration:none;">Get a badge</a>
</td>
<td align="right" valign="middle" style="white-space:nowrap;">
<a href="${escapeHtml(verifyUrl)}" style="font-family:${FONT};font-size:13.5px;font-weight:700;color:${C.ink};text-decoration:none;border-bottom:2px solid ${C.coral};padding-bottom:2px;">Verify maker</a>
</td>
</tr></table>`
    : `<a href="${escapeHtml(listingUrl)}" style="display:inline-block;padding:11px 18px;border-radius:12px;background:${C.ink};color:#ffffff;font-family:${FONT};font-size:14px;font-weight:700;text-decoration:none;">See listing &rarr;</a>`;
  const embed = opts.made ? badgeEmbed({ slug: opts.slug, name: opts.name }, "pill", "light") : null;
  const noteBlock = opts.made
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.cream};border:1px solid ${C.line};border-radius:14px;margin:4px 0 14px;">
<tr><td style="padding:14px 16px;font-family:${FONT};font-size:13.5px;line-height:1.55;color:${C.ink2};">
<strong style="color:${C.ink};">Add a plain badge to your site or README</strong> (no tracking, links back to your listing):
<div style="margin:8px 0 0;padding:10px 12px;background:${C.paper};border:1px solid ${C.line};border-radius:10px;font-family:'SFMono-Regular',Menlo,Consolas,monospace;font-size:12px;line-height:1.45;color:${C.ink};word-break:break-all;">${escapeHtml(embed!.html)}</div>
</td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.butterSoft};border-radius:14px;margin:0 0 22px;">
<tr><td style="padding:14px 16px;font-family:${FONT};font-size:13.5px;line-height:1.55;color:${C.ink2};">
<strong style="color:${C.ink};">Why verify?</strong> You get a Verified maker mark, a Verified badge for your site, product updates that resurface for 14 days, and live stats in <a href="${SITE}/me/submissions" style="color:${C.ink};font-weight:700;text-decoration:none;border-bottom:2px solid ${C.coral};">My submissions</a>.
</td></tr>
</table>`
    : `<p style="margin:0 0 22px;font-family:${FONT};font-size:14px;line-height:1.6;color:${C.ink2};">Thanks for sharing a good find. Feel free to pass the listing along so others can try it too.</p>`;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${escapeHtml(opts.name)} is live on Try Something</title>
</head>
<body style="margin:0;padding:0;background:${C.cream};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(lead)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.cream};">
<tr><td align="center" style="padding:32px 14px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:540px;background:${C.paper};border:1px solid ${C.line};border-radius:24px;">
<tr><td style="padding:32px 34px 30px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;"><tr>
<td valign="middle" style="padding-right:9px;"><a href="${SITE}" style="text-decoration:none;"><img src="${SITE}/apple-touch-icon.png" alt="" width="24" height="24" style="display:block;width:24px;height:24px;border-radius:6px;border:0;" /></a></td>
<td valign="middle" style="font-family:${FONT};font-size:18px;font-weight:800;letter-spacing:-0.025em;color:${C.ink};"><a href="${SITE}" style="color:${C.ink};text-decoration:none;">trysometh<span style="color:${C.coral};">.ing</span></a></td>
</tr></table>
<h1 style="margin:0 0 12px;font-family:${SERIF};font-size:32px;line-height:1.12;font-weight:700;letter-spacing:-0.03em;color:${C.ink};">${escapeHtml(opts.name)} is <span style="color:${C.coralText};font-style:italic;">live.</span></h1>
<p style="margin:0 0 22px;font-family:${FONT};font-size:15px;line-height:1.6;color:${C.ink2};">${escapeHtml(lead)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px;">
<tr><td>
<a href="${escapeHtml(listingUrl)}" style="display:block;text-decoration:none;border-radius:16px;overflow:hidden;border:1px solid ${C.line};">
<img src="${escapeHtml(ogImg)}" alt="${escapeHtml(opts.name)} on Try Something" width="468" style="display:block;width:100%;height:auto;border:0;" />
</a>
</td></tr>
<tr><td style="padding:14px 2px 0;">${actionsRow}</td></tr>
</table>
${noteBlock}
<p style="margin:0;font-family:${FONT};font-size:13.5px;line-height:1.6;color:${C.muted};">Try Something &nbsp;&middot;&nbsp; Reply anytime if you'd like any edits.</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
  const text = opts.made
    ? `${opts.name} is live on Try Something!\n\nListing: ${listingUrl}\nGet a badge for your site or README: ${shareUrl}\nQuick HTML badge: ${embed!.html}\nVerify you made it: ${verifyUrl}\nSee your numbers: ${SITE}/me/submissions\n\nTry Something (${SITE})`
    : `${opts.name} is live on Try Something!\n\nThanks for sharing a good find.\nListing: ${listingUrl}\n\nTry Something (${SITE})`;
  return {
    subject: `${opts.name} is live on Try Something`,
    text,
    html,
  };
}

/** Sent when an editor notifies makers whose tool was picked for a published collection. */
export function collectionFeaturedEmail(opts: {
  collectionTitle: string;
  collectionSlug: string;
  collectionDescription: string;
  toolName: string;
  toolSlug: string;
  note?: string | null;
  made: boolean;
}): EmailBody {
  const colSlug = encodeURIComponent(opts.collectionSlug);
  const tSlug = encodeURIComponent(opts.toolSlug);
  const colUrl = `${SITE}/collections/${colSlug}`;
  const ogImg = `${SITE}/og/collection/${colSlug}.png`;
  const shareUrl = `${SITE}/me/share/${tSlug}`;
  const lead = `Our editors included ${opts.toolName} in "${opts.collectionTitle}", featured on Try Something.`;
  const noteHtml = opts.note
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.butterSoft};border-radius:14px;margin:0 0 20px;">
<tr><td style="padding:14px 16px;font-family:${FONT};font-size:14px;line-height:1.55;color:${C.ink2};">
<strong style="color:${C.ink};">Editor's note on ${escapeHtml(opts.toolName)}:</strong> "${escapeHtml(opts.note)}"
</td></tr>
</table>`
    : "";
  const actionsRow = opts.made
    ? `<a href="${escapeHtml(colUrl)}" style="display:inline-block;padding:11px 18px;border-radius:12px;background:${C.ink};color:#ffffff;font-family:${FONT};font-size:14px;font-weight:700;text-decoration:none;margin-right:8px;">See collection &rarr;</a>
<a href="${escapeHtml(shareUrl)}" style="display:inline-block;padding:10px 15px;border-radius:12px;background:${C.lavenderSoft};color:${C.ink};font-family:${FONT};font-size:14px;font-weight:700;text-decoration:none;">Get a badge</a>`
    : `<a href="${escapeHtml(colUrl)}" style="display:inline-block;padding:11px 18px;border-radius:12px;background:${C.ink};color:#ffffff;font-family:${FONT};font-size:14px;font-weight:700;text-decoration:none;">See collection &rarr;</a>`;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${escapeHtml(opts.toolName)} is featured in ${escapeHtml(opts.collectionTitle)}</title>
</head>
<body style="margin:0;padding:0;background:${C.cream};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(lead)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.cream};">
<tr><td align="center" style="padding:32px 14px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:540px;background:${C.paper};border:1px solid ${C.line};border-radius:24px;">
<tr><td style="padding:32px 34px 30px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;"><tr>
<td valign="middle" style="padding-right:9px;"><a href="${SITE}" style="text-decoration:none;"><img src="${SITE}/apple-touch-icon.png" alt="" width="24" height="24" style="display:block;width:24px;height:24px;border-radius:6px;border:0;" /></a></td>
<td valign="middle" style="font-family:${FONT};font-size:18px;font-weight:800;letter-spacing:-0.025em;color:${C.ink};"><a href="${SITE}" style="color:${C.ink};text-decoration:none;">trysometh<span style="color:${C.coral};">.ing</span></a></td>
</tr></table>
<p style="margin:0 0 8px;font-family:${FONT};font-size:12.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${C.muted};">Featured collection</p>
<h1 style="margin:0 0 12px;font-family:${SERIF};font-size:28px;line-height:1.15;font-weight:700;letter-spacing:-0.025em;color:${C.ink};">${escapeHtml(opts.toolName)} is in <span style="color:${C.coralText};font-style:italic;">${escapeHtml(opts.collectionTitle)}</span></h1>
<p style="margin:0 0 20px;font-family:${FONT};font-size:15px;line-height:1.6;color:${C.ink2};">${escapeHtml(opts.collectionDescription || lead)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px;">
<tr><td>
<a href="${escapeHtml(colUrl)}" style="display:block;text-decoration:none;border-radius:16px;overflow:hidden;border:1px solid ${C.line};">
<img src="${escapeHtml(ogImg)}" alt="${escapeHtml(opts.collectionTitle)} on Try Something" width="468" style="display:block;width:100%;height:auto;border:0;" />
</a>
</td></tr>
<tr><td style="padding:14px 2px 0;">${actionsRow}</td></tr>
</table>
${noteHtml}
<p style="margin:0 0 14px;font-family:${FONT};font-size:14px;line-height:1.6;color:${C.ink2};">Feel free to share the collection link with your readers or followers. The page has its own preview card ready to post.</p>
<p style="margin:0;font-family:${FONT};font-size:13.5px;line-height:1.6;color:${C.muted};">Try Something &nbsp;&middot;&nbsp; Reply anytime if you'd like any edits.</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
  const text = `${opts.toolName} is featured in "${opts.collectionTitle}" on Try Something!\n\n${opts.note ? `Editor's note: "${opts.note}"\n\n` : ""}Collection: ${colUrl}${opts.made ? `\nGet a badge for your site: ${shareUrl}` : ""}\n\nFeel free to share the collection with your audience.\n\nTry Something (${SITE})`;
  return {
    subject: `${opts.toolName} is featured in "${opts.collectionTitle}" on Try Something`,
    text,
    html,
  };
}

export interface DigestTool {
  name: string;
  slug: string;
  tagline: string;
  tryThis: string;
}

/** Weekly picks email sent to opt-in subscribers, always with a one-click unsubscribe link. */
export function weeklyDigestEmail(opts: { subject: string; intro: string; tools: DigestTool[]; unsubscribeUrl: string }): EmailBody {
  const itemsHtml = opts.tools
    .map((t) => {
      const href = `${SITE}/tools/${encodeURIComponent(t.slug)}?utm_source=digest&utm_medium=email`;
      return `<tr><td style="padding:16px 0;border-top:1px solid ${C.line};">
<p style="margin:0 0 4px;font-size:17px;font-weight:800;line-height:1.3;"><a href="${escapeHtml(href)}" style="color:${C.ink};text-decoration:none;">${escapeHtml(t.name)}</a></p>
<p style="margin:0 0 8px;font-size:15px;line-height:1.5;color:${C.ink2};">${escapeHtml(t.tagline)}</p>
<p style="margin:0;font-size:14px;line-height:1.5;color:${C.muted};"><strong style="color:${C.ink};">Try in 30s:</strong> ${escapeHtml(t.tryThis)} · <a href="${escapeHtml(href)}" style="color:${C.coral};font-weight:700;text-decoration:none;">Open →</a></p>
</td></tr>`;
    })
    .join("");
  const bodyHtml = `<p style="margin:0 0 18px;font-size:16px;line-height:1.55;color:${C.ink2};">${escapeHtml(opts.intro)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${itemsHtml}</table>
<p style="margin:22px 0 0;">${button(`${SITE}/explore?utm_source=digest&utm_medium=email`, "Explore more tools", true)}</p>`;
  const text = `${opts.intro}\n\n${opts.tools
    .map((t, i) => `${i + 1}. ${t.name} — ${t.tagline}\n   Try in 30s: ${t.tryThis}\n   ${SITE}/tools/${encodeURIComponent(t.slug)}?utm_source=digest&utm_medium=email`)
    .join("\n\n")}\n\nExplore more: ${SITE}/explore?utm_source=digest&utm_medium=email\nUnsubscribe: ${opts.unsubscribeUrl}`;
  return {
    subject: opts.subject,
    text,
    html: emailLayout({
      title: opts.subject,
      preheader: opts.intro,
      eyebrow: "Weekly picks",
      heading: opts.subject,
      bodyHtml,
      footerHtml: ` · <a href="${escapeHtml(opts.unsubscribeUrl)}" style="color:${C.ink2};">Unsubscribe</a>`,
    }),
  };
}
