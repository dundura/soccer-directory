// Renders the 6 approved futsal guide emails (./templates.ts) with the E04 renderer: values are HTML-escaped and a
// missing value or a leftover tag throws, so a broken email never goes out. {first} (emails 1-5) and {first_name}
// (email 6) are the same field; no name gives "Hi there,".
import { renderTemplate } from "@/lib/e04-emails/render";
import { addMailingAddress } from "@/lib/mailing-address";
import { guideFirstName } from "../sequence";
import { FUTSAL_GUIDE_EMAILS } from "./sequence";
import { FUTSAL_GUIDE_TEMPLATES } from "./templates";

/** The sender name is Neil's (sequence.json "sender"); same address as the other guides. No sign-off in the body. */
export const FUTSAL_GUIDE_FROM_NAME = "Neil Crawford";

export function futsalGuideEmailHtml(step: number, v: { first: string | null | undefined; unsubscribeUrl: string }) {
  const e = FUTSAL_GUIDE_EMAILS.find((x) => x.step === step);
  const src = FUTSAL_GUIDE_TEMPLATES[step - 1];
  if (!e || !src) throw new Error(`futsal guide email: no step ${step}`);
  if (!/^https:\/\//.test(v.unsubscribeUrl)) throw new Error("futsal guide email: unsubscribe link missing");
  const html = renderTemplate(src, { first_name: guideFirstName(v.first) || "there", unsubscribe_url: v.unsubscribeUrl });
  if (/\{first(_name)?\}|\{\{|images\//.test(html)) throw new Error(`futsal guide email ${step}: leftover tag or relative image`);
  if (!html.includes(e.url)) throw new Error(`futsal guide email ${step}: button link missing`);
  // CAN-SPAM: the business mailing address under the Unsubscribe link.
  return { subject: e.subject, html: addMailingAddress(html, "mgp") };
}
