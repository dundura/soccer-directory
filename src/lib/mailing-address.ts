// Business mailing address for the footer of every marketing/sequence email (CAN-SPAM). Neil 2026-12-25.
// Defined once here; the E17, E04, guide and best-fit renderers use it. One small gray line under the
// Unsubscribe / email preferences link: "MyGuestPlayers · 1111 Brookhill Way, Cary, NC 27519".

export const MAILING_ADDRESS = "1111 Brookhill Way, Cary, NC 27519";

export type MailBrand = "mgp" | "snm";
export const MAIL_COMPANY: Record<MailBrand, string> = { mgp: "MyGuestPlayers", snm: "Soccer Near Me" };

/** Plain text: "MyGuestPlayers · 1111 Brookhill Way, Cary, NC 27519". */
export const mailingAddressLine = (brand: MailBrand) => `${MAIL_COMPANY[brand]} \u00b7 ${MAILING_ADDRESS}`;
/** The same line as HTML-safe text (ASCII only). */
export const mailingAddressText = (brand: MailBrand) => `${MAIL_COMPANY[brand]} &middot; ${MAILING_ADDRESS}`;

const STYLE = "font:11px/16px Arial,sans-serif;color:#94a3b8";
/** Goes right after the unsubscribe link, inside the same footer cell. */
export const mailingAddressInline = (brand: MailBrand) => `<br><span style="${STYLE}">${mailingAddressText(brand)}</span>`;
/** A table row of its own, for a footer with no unsubscribe link. */
export const mailingAddressRow = (brand: MailBrand) =>
  `<tr><td align="center" style="padding:0 24px 20px;${STYLE}">${mailingAddressText(brand)}</td></tr>`;

// The last unsubscribe / email preferences link: by href (.../unsubscribe...) or by its text.
const UNSUB_LINK = /<a\b[^>]*>(?:(?!<\/a>)[\s\S])*<\/a>/gi;
const isUnsubLink = (a: string) => /href="[^"]*unsubscribe/i.test(a) || />[^<]*(unsubscribe|email preferences)[^<]*<\/a>$/i.test(a);

/** Adds the address line after the email's last unsubscribe / preferences link. With no such link it adds a small
 *  centred line before </body> only when `fallback` is set. No-op when the address is already there. */
export function addMailingAddress(html: string, brand: MailBrand, opts: { fallback?: boolean } = {}): string {
  if (!html || html.includes(MAILING_ADDRESS)) return html;
  let last: RegExpMatchArray | null = null;
  for (const m of html.matchAll(UNSUB_LINK)) if (isUnsubLink(m[0])) last = m;
  if (last && last.index != null) {
    const at = last.index + last[0].length;
    return html.slice(0, at) + mailingAddressInline(brand) + html.slice(at);
  }
  if (!opts.fallback) return html;
  const block = `<div style="padding:4px 16px 16px;text-align:center;${STYLE}">${mailingAddressText(brand)}</div>`;
  const body = html.lastIndexOf("</body>");
  return body === -1 ? html + block : html.slice(0, body) + block + html.slice(body);
}
