// Renders the 7 approved guide emails (./templates.ts) with the E04 renderer: values are HTML-escaped and a
// missing value or a leftover tag throws, so a broken email never goes out. {first} (emails 1-6) and
// {first_name} (email 7) are the same field; no name gives "Hi there,".
import { renderTemplate } from "@/lib/e04-emails/render";
import { GUIDE_EMAILS, guideFirstName, type GuideEmail } from "./sequence";
import { GUIDE_TEMPLATES } from "./templates";
import { addMailingAddress } from "@/lib/mailing-address";

/** The MyGuestPlayers sender (same address as the E17/E04 emails). One constant, so it can switch to
 *  a myguestplayers.com address once that domain is verified in Resend. */
export const GUIDE_FROM_ADDRESS = "notifications@soccer-near-me.com";
export const GUIDE_FROM_NAME = "MyGuestPlayers";
export const GUIDE_FROM = `${GUIDE_FROM_NAME} <${GUIDE_FROM_ADDRESS}>`;
export const GUIDE_REPLY_TO = "neil@anytime-soccer.com";
/** Neil is BCC'd on email 1 only (the sign-up), so he sees each new lead once. */
export const GUIDE_BCC_STEPS = new Set([1]);

export function guideEmailFor(step: number): GuideEmail {
  const e = GUIDE_EMAILS.find((x) => x.step === step);
  if (!e) throw new Error(`guide email: no step ${step}`);
  return e;
}

/** The finished email (subject + html) for one step. */
export function guideEmailHtml(step: number, v: { first: string | null | undefined; unsubscribeUrl: string }) {
  const e = guideEmailFor(step);
  const src = GUIDE_TEMPLATES[step - 1];
  if (!src) throw new Error(`guide email: no template for step ${step}`);
  if (!/^https:\/\//.test(v.unsubscribeUrl)) throw new Error("guide email: unsubscribe link missing");
  const html = renderTemplate(src, { first_name: guideFirstName(v.first) || "there", unsubscribe_url: v.unsubscribeUrl });
  // The pack's single-brace tags must never reach a parent.
  if (/\{first(_name)?\}|\{\{|images\//.test(html)) throw new Error(`guide email ${step}: leftover tag or relative image`);
  if (!html.includes(e.url.replace(/&/g, "&amp;")) && !html.includes(e.url)) throw new Error(`guide email ${step}: button link missing`);
  // CAN-SPAM: the business mailing address under the Unsubscribe link.
  return { subject: e.subject, html: addMailingAddress(html, "mgp") };
}
