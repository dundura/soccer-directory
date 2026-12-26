// Renders the pro/rel ebook email (./templates.ts) with the E04 renderer: values are HTML-escaped and a missing value or
// a leftover tag throws, so a broken email never goes out. No name gives "Hi there,".
import { renderTemplate } from "@/lib/e04-emails/render";
import { addMailingAddress } from "@/lib/mailing-address";
import { guideFirstName } from "../sequence";
import { PROREL_FAQ_PDF_URL, PROREL_GUIDE_EMAILS, PROREL_READ_URL, PROREL_SUMMARY_PDF_URL } from "./sequence";
import { PROREL_GUIDE_TEMPLATES } from "./templates";

/** The book is Neil's; same address as the other guides. No sign-off in the body. */
export const PROREL_GUIDE_FROM_NAME = "Neil Crawford";

export function prorelGuideEmailHtml(step: number, v: { first: string | null | undefined; unsubscribeUrl: string }) {
  const e = PROREL_GUIDE_EMAILS.find((x) => x.step === step);
  const src = PROREL_GUIDE_TEMPLATES[step - 1];
  if (!e || !src) throw new Error(`prorel guide email: no step ${step}`);
  if (!/^https:\/\//.test(v.unsubscribeUrl)) throw new Error("prorel guide email: unsubscribe link missing");
  const html = renderTemplate(src, { first_name: guideFirstName(v.first) || "there", unsubscribe_url: v.unsubscribeUrl });
  if (/\{first(_name)?\}|\{\{|images\//.test(html)) throw new Error(`prorel guide email ${step}: leftover tag or relative image`);
  if (!html.includes(e.url)) throw new Error(`prorel guide email ${step}: button link missing`);
  if (step === 1 && ![PROREL_SUMMARY_PDF_URL, PROREL_FAQ_PDF_URL, PROREL_READ_URL].every((u) => html.includes(u))) {
    throw new Error("prorel guide email 1: summary, FAQ or read-online link missing");
  }
  // CAN-SPAM: the business mailing address under the Unsubscribe link.
  return { subject: e.subject, html: addMailingAddress(html, "mgp") };
}
