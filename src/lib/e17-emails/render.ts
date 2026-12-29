// E17 email look for Soccer Near Me + MyGuestPlayers (Neil's approved final pass, 2026-12-25,
// Downloads/E17 All Emails (final)). One shell for every E17 email: 1200px hero (no top logo since 2026-12-25), a big
// benefit headline under the hero, short copy with optional stat tiles and text links, one navy pill button, optional
// footer link (unsubscribe). The markup below is the pack's own markup (checked 2026-12-25 by rebuilding every pack
// email from its sample values), plus Neil's 2026-12-25 changes: the headline, and a bigger button (bold 20px,
// 18px x 36px padding, Mobile Wash size; full width on phones). Every value is HTML-escaped; a missing required value throws, so a broken email
// never goes out. Images live on S3 (anytime-soccer-media, email/e17/) behind CloudFront.

import { mailingAddressInline, mailingAddressRow } from "@/lib/mailing-address";

export type E17Brand = "snm" | "mgp";

export const E17_ASSETS = "https://d2vm0l3c6tu9qp.cloudfront.net/email/e17";
export const E17_SITE_NAME: Record<E17Brand, string> = { snm: "Soccer Near Me", mgp: "MyGuestPlayers" };
export const e17Asset = (file: string) => `${E17_ASSETS}/${file}`;

/** A run of text: plain, or bold ({ b }). Newlines in text become <br>. */
export type E17Seg = string | { b: string };
export type E17Stat = { num: string; label: string; color: string };
export type E17Block =
  | { p: E17Seg | E17Seg[] }
  | { stats: E17Stat[] }
  /** Label/value rows, e.g. a guest request's details (Neil 2026-12-26: "more of a table"). */
  | { table: E17Row[] };
export type E17Row = { label: string; value: string; href?: string };
export type E17Link = { text: string; href: string };

export type E17Email = {
  /** Logo at the top; null leaves the logo row off (cold emails 3 and 4). */
  brand: E17Brand | null;
  /** Hero file on S3, e.g. "228.jpg". */
  hero: string;
  heroAlt: string;
  /** The big headline under the hero (Neil 2026-12-25): a second benefit to the reader, not the hero's own words; ends with a period. */
  headline: string;
  /** Smaller headline and stat numbers, same size on phones (Neil 2026-12-29: the best-fit confirm email's text was too big). */
  compact?: boolean;
  /** 222 for most emails, 300 for the follow-up series. */
  heroHeight?: number;
  /** The email's subject: also the page <title>. */
  subject: string;
  preheader: string;
  blocks: E17Block[];
  /** Underlined text links after the copy (an email address, a terms page, approve/reject). */
  links?: (E17Link | null | false | "" | undefined)[];
  cta?: E17Link | null;
  /** Small centred link under the button (Unsubscribe / Email preferences). */
  footer?: E17Link | null;
};

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#x27;" };
export const e17Esc = (v: string) => v.replace(/[&<>"']/g, (c) => ESC[c]);

function req(v: unknown, what: string): string {
  const s = v == null ? "" : String(v);
  if (!s.trim()) throw new Error(`E17 email: no value for ${what}`);
  if (/\{\{|\}\}/.test(s)) throw new Error(`E17 email: template tag left in ${what}`);
  return s;
}
const href = (v: unknown, what: string) => {
  const s = req(v, what).trim();
  if (!/^(https?:\/\/|mailto:)/i.test(s)) throw new Error(`E17 email: ${what} is not a web/mailto link`);
  return e17Esc(s);
};
const text = (v: unknown, what: string) => e17Esc(req(v, what)).replace(/\r?\n/g, "<br>");

const P = `<p style="margin:0 0 14px;font:18px/26px Inter,Arial,sans-serif;color:#0F3154">`;
const segs = (p: E17Seg | E17Seg[]) =>
  (Array.isArray(p) ? p : [p]).map((s) => (typeof s === "string" ? text(s, "paragraph") : `<strong>${text(s.b, "bold text")}</strong>`)).join("");

function stats(list: E17Stat[], compact = false) {
  const num = compact ? `<div style="font:900 24px/30px Inter,Arial,sans-serif;letter-spacing:-.5px">` : `<div class="num" style="font:900 38px/44px Inter,Arial,sans-serif;letter-spacing:-1px">`;
  if (!list.length || list.length > 2) throw new Error("E17 email: 1 or 2 stat tiles");
  const w = list.length === 2 ? "49%" : "100%";
  const tile = (s: E17Stat) =>
    `<td class="stat" align="center" width="${w}" bgcolor="${e17Esc(s.color)}" style="border-radius:12px;color:#0F3154"><div style="padding:14px 5px">${num}${text(s.num, "stat number")}</div><div style="font:bold 12px/17px Inter,Arial,sans-serif;text-transform:uppercase;letter-spacing:1.1px;padding-top:3px">${text(s.label, "stat label")}</div></div></td>`;
  const gap = `<td class="gap" width="2%" style="font-size:0;line-height:0">&nbsp;</td>`;
  return `<div style="padding:2px 0 9px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${list.map(tile).join(gap)}</tr></table></div><div style="height:6px;font-size:1px">&nbsp;</div>`;
}

function table(rows: E17Row[]) {
  const row = (r: E17Row, i: number) => {
    const v = r.href ? `<a style="color:#0F527F;text-decoration:underline" href="${href(r.href, "row link")}">${text(r.value, "row value")}</a>` : text(r.value, "row value");
    const line = i ? "border-top:1px solid #E2E8F0;" : "";
    return `<tr><td width="34%" valign="top" style="${line}padding:11px 12px;font:bold 13px/19px Inter,Arial,sans-serif;color:#5B6B7F;text-transform:uppercase;letter-spacing:.6px">${text(r.label, "row label")}</td><td valign="top" style="${line}padding:11px 12px;font:bold 16px/22px Inter,Arial,sans-serif;color:#0F3154;overflow-wrap:anywhere">${v}</td></tr>`;
  };
  return `<div style="padding:2px 0 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F7FAFD" style="border:1px solid #E2E8F0;border-radius:12px;background-color:#F7FAFD">${rows.map(row).join("")}</table></div>`;
}

const HEAD = `<!doctype html><html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]--><title>`;
const STYLE = `</title><style>body{margin:0;padding:0;background:#F2F6FA;-webkit-text-size-adjust:100%}img{-ms-interpolation-mode:bicubic}a{color:#0F3154}table{border-collapse:separate;border-spacing:0}@media(max-width:500px){.shell{padding:10px!important}.copy{padding:22px 20px 12px!important}}@media(max-width:500px){.copy{padding:14px 19px 0!important}.stat{display:block!important;width:100%!important}.gap{display:block!important;height:9px!important}.num{font-size:30px!important;line-height:36px!important}.go{display:block!important;padding:18px 10px!important}.cta{padding:18px 19px!important}.heading{font-size:28px!important;line-height:33px!important}.hl{padding:22px 19px 0!important}} </style></head>
<body style="margin:0;padding:0;background-color:#F2F6FA">

<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all">`;
const PAD = "&#847;&zwnj;&nbsp;".repeat(40);
const OPEN = `</div>
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" bgcolor="#F2F6FA" style="background-color:#F2F6FA"><tr><td class="shell" align="center" style="padding:26px 8px">
<!--[if mso]><table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" align="center"><tr><td><![endif]-->
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" bgcolor="#ffffff" style="max-width:600px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;font-family:Inter,Arial,Helvetica,sans-serif;color:#0F3154">
`;
const CLOSE = `</table>
<!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`;

/** Preheader: the first ~140 characters of the opening line, cut at a word with "…" (as the pack does). */
export function e17Preheader(s: string, max = 140) {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max + 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,.;:–—-]+$/, "")}…`;
}

/** The finished HTML for one E17 email. */
export function e17Html(e: E17Email): string {
  // No brand logo at the top (Neil 2026-12-25: "no one cares about that"): the email starts with its hero.
  const hero = `<tr><td bgcolor="#0F3154"><img src="${href(e17Asset(req(e.hero, "hero")), "hero")}" width="600" height="${e.heroHeight ?? 222}" alt="${text(e.heroAlt, "hero alt")}" style="display:block;width:100%;height:auto;color:white;border:0;font:bold 26px Arial"></td></tr>`;
  const body = e.blocks.map((b) => ("p" in b ? `${P}${segs(b.p)}</p>\n` : "table" in b ? table(b.table) : stats(b.stats, e.compact))).join("");
  const links = (e.links ?? []).filter((l): l is E17Link => !!l)
    .map((l) => `<div style="font:bold 16px/23px Arial;padding:0 0 14px;overflow-wrap:anywhere"><a style="color:#0F527F;text-decoration:underline" href="${href(l.href, "link")}">${text(l.text, "link text")}</a></div>`).join("");
  const headline = `<tr><td class="hl" style="padding:27px 32px 0;text-align:left"><h1 ${e.compact ? `style="margin:0;font:900 20px/27px Inter,Arial,sans-serif;color:#0F3154;letter-spacing:-.4px"` : `class="heading" style="margin:0;font:900 32px/38px Inter,Arial,sans-serif;color:#0F3154;letter-spacing:-1.05px"`}>${text(e.headline, "headline")}</h1></td></tr>`;
  const copy = `<tr><td class="copy" style="padding:16px 32px 6px;text-align:left;overflow-wrap:anywhere">${body}${links}</td></tr>`;
  const cta = e.cta
    ? `<tr><td class="cta" align="center" style="padding:6px 32px 22px"><a href="${href(e.cta.href, "button")}" class="go" style="font:bold 20px/24px Inter,Arial,sans-serif;background-color:#0F3154;border-radius:32px;padding:18px 36px;text-decoration:none;display:inline-block;text-align:center;color:white;mso-padding-alt:18px 36px">${text(e.cta.text, "button text")}</a></td></tr>`
    : "";
  // CAN-SPAM: the business mailing address under the footer link, or on its own line when there is none.
  const addressBrand = e.brand ?? "snm";
  const foot = e.footer
    ? `<tr><td align="center" style="padding:3px 0 20px;font:13px/18px Arial"><a style="color:#0F527F;text-decoration:underline" href="${href(e.footer.href, "footer link")}">${text(e.footer.text, "footer text")}</a>${mailingAddressInline(addressBrand)}</td></tr>`
    : mailingAddressRow(addressBrand);
  const html = `${HEAD}${e17Esc(req(e.subject, "subject"))}${STYLE}${text(e.preheader, "preheader")}${PAD}${OPEN}${hero}${headline}${copy}${cta}${foot}${CLOSE}`;
  // The <style> block has "}}" of its own (nested @media), so only the content after it is checked for "}}".
  if (html.includes("{{") || html.slice(html.indexOf("</style>")).includes("}}")) throw new Error("E17 email: leftover template tag");
  return html;
}

/** First word of a name, or "". */
export const e17First = (name: string | null | undefined) => String(name ?? "").trim().split(/\s+/)[0] || "";
/** "Jamie, " when there is a first name, else "" (the pack opens many emails with the name). */
export const namePrefix = (first: string | null | undefined) => (e17First(first) ? `${e17First(first)}, ` : "");
/** Capitalise the first letter (for openings that lose their name). */
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** A quoted message: “…”. */
export const quoted = (s: string) => `“${s.trim()}”`;
