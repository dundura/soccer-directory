// Renders the 6 approved "Find Your Club" emails (./templates.ts) with the E04 renderer: values are HTML-escaped and a
// missing value or a leftover tag throws, so a broken email never goes out. No name gives "Hi there,". Email 3 links to
// the parent's state on /top-soccer-clubs when they picked one in the popup.
import { renderTemplate } from "@/lib/e04-emails/render";
import { addMailingAddress } from "@/lib/mailing-address";
import { guideFirstName } from "../sequence";
import { CLUB_GUIDE_EMAILS } from "./sequence";
import { CLUB_GUIDE_TEMPLATES } from "./templates";

/** All six are signed by Neil, so the sender name is his (sequence.json "sender"); same address as the guest guide. */
export const CLUB_GUIDE_FROM_NAME = "Neil Crawford";

export function clubGuideEmailHtml(step: number, v: { first: string | null | undefined; unsubscribeUrl: string; state?: string | null }) {
  const e = CLUB_GUIDE_EMAILS.find((x) => x.step === step);
  const src = CLUB_GUIDE_TEMPLATES[step - 1];
  if (!e || !src) throw new Error(`club guide email: no step ${step}`);
  if (!/^https:\/\//.test(v.unsubscribeUrl)) throw new Error("club guide email: unsubscribe link missing");
  const state = v.state && /^[a-z-]{2,40}$/.test(v.state) ? v.state : "";
  const html = renderTemplate(src, { first_name: guideFirstName(v.first) || "there", unsubscribe_url: v.unsubscribeUrl, state_slug: state });
  if (/\{first(_name)?\}|\{guide_pdf_url\}|\{state_slug\}|\{\{|images\//.test(html)) throw new Error(`club guide email ${step}: leftover tag or relative image`);
  if (!html.includes(e.url)) throw new Error(`club guide email ${step}: button link missing`);
  // CAN-SPAM: the business mailing address under the Unsubscribe link.
  return { subject: e.subject, html: addMailingAddress(html, "mgp") };
}
