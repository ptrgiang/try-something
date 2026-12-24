// Transactional email bodies. Mail clients ignore <style> and external CSS unevenly, so the HTML
// is table-based with inline styles only, and every message also carries a plain-text part.

const SITE = "https://trysometh.ing";
const C = { coral: "#ff6a45", ink: "#17141f", ink2: "#4a4553", muted: "#7a7482", cream: "#f4f1ec", paper: "#ffffff", line: "#e7e2da" };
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

/** Sent once when an editor publishes a user's submission, giving makers their listing, badge and verify links. */
export function toolPublishedEmail(opts: { name: string; slug: string; made: boolean }): EmailBody {
  const slug = encodeURIComponent(opts.slug);
  const listingUrl = `${SITE}/tools/${slug}`;
  const shareUrl = `${SITE}/me/share/${slug}`;
  const verifyUrl = `${SITE}/me/verify/${slug}`;
  const makerBlock = opts.made
    ? `<p style="margin:18px 0 12px;font-size:15px;line-height:1.55;color:${C.ink2};">Since you made it, you can also:</p>
<ul style="margin:0 0 22px;padding-left:20px;font-size:15px;line-height:1.65;color:${C.ink2};">
<li><a href="${escapeHtml(verifyUrl)}" style="color:${C.ink};font-weight:600;">Verify you made ${escapeHtml(opts.name)}</a> to get a Verified maker mark and post product updates.</li>
<li><a href="${escapeHtml(shareUrl)}" style="color:${C.ink};font-weight:600;">Grab a “Listed on Try Something” badge</a> for your site or README (plain SVG, no tracking).</li>
</ul>`
    : `<p style="margin:18px 0 22px;font-size:15px;line-height:1.55;color:${C.ink2};">Thanks for sharing a good find. Feel free to pass the listing link along so others can try it too.</p>`;
  const bodyHtml = `<p style="margin:0 0 20px;font-size:16px;line-height:1.55;color:${C.ink2};">An editor tried <strong>${escapeHtml(opts.name)}</strong> and published it on Try Something.</p>
<p style="margin:0 0 8px;">${button(listingUrl, "See the listing", true)}${opts.made ? ` &nbsp; ${button(shareUrl, "Get a badge", false)}` : ""}</p>
${makerBlock}
<p style="margin:0;font-size:14px;line-height:1.55;color:${C.muted};">You can follow its views and “Try it” clicks anytime under <a href="${SITE}/me/submissions" style="color:${C.ink2};">My submissions</a>.</p>`;
  const text = opts.made
    ? `${opts.name} is live on Try Something!\n\nListing: ${listingUrl}\nGet a badge for your site or README: ${shareUrl}\nVerify you made it: ${verifyUrl}\nSee your numbers: ${SITE}/me/submissions\n\n— Try Something (${SITE})`
    : `${opts.name} is live on Try Something!\n\nThanks for sharing a good find.\nListing: ${listingUrl}\n\n— Try Something (${SITE})`;
  return {
    subject: `${opts.name} is live on Try Something`,
    text,
    html: emailLayout({
      title: `${opts.name} is live`,
      preheader: `${opts.name} was reviewed and published on Try Something.`,
      eyebrow: "Published",
      heading: `${opts.name} is live`,
      bodyHtml,
    }),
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
