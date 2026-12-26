// Renders the pro/rel ebook email (./templates.ts) with the E04 renderer: values are HTML-escaped and a missing value or
// a leftover tag throws, so a broken email never goes out. No name gives "Hi there,".
// Every link to the book (the PDFs, the read-online page) carries the subscriber's signed access token (./access.ts),
// made at send time, so emails 2-5 for people who signed up before the gate get it too. Emails 2-5 also carry a small
// "Read your free ebook online" line in the footer, so the book stays one click away once email 1's links are gone.
import { renderTemplate } from "@/lib/e04-emails/render";
import { addMailingAddress } from "@/lib/mailing-address";
import { guideFirstName } from "../sequence";
import { prorelLinks } from "./access";
import { PROREL_FAQ_PDF_URL, PROREL_GUIDE_EMAILS, PROREL_GUIDE_PDF_URL, PROREL_READ_URL, PROREL_SUMMARY_PDF_URL } from "./sequence";
import { PROREL_GUIDE_TEMPLATES } from "./templates";

/** The book is Neil's; same address as the other guides. No sign-off in the body. */
export const PROREL_GUIDE_FROM_NAME = "Neil Crawford";

const FOOTER_BRAND = 'MyGuestPlayers · myguestplayers.com</a><br>';

export function prorelGuideEmailHtml(step: number, v: { first: string | null | undefined; unsubscribeUrl: string; accessToken?: string }) {
  const e = PROREL_GUIDE_EMAILS.find((x) => x.step === step);
  const src = PROREL_GUIDE_TEMPLATES[step - 1];
  if (!e || !src) throw new Error(`prorel guide email: no step ${step}`);
  if (!/^https:\/\//.test(v.unsubscribeUrl)) throw new Error("prorel guide email: unsubscribe link missing");
  if (!v.accessToken) throw new Error("prorel guide email: access token missing");
  let html = renderTemplate(src, { first_name: guideFirstName(v.first) || "there", unsubscribe_url: v.unsubscribeUrl });
  if (/\{first(_name)?\}|\{\{|images\//.test(html)) throw new Error(`prorel guide email ${step}: leftover tag or relative image`);
  if (!html.includes(e.url)) throw new Error(`prorel guide email ${step}: button link missing`);
  if (step === 1 && !html.includes(PROREL_READ_URL)) throw new Error("prorel guide email 1: read-online link missing");

  // The old public addresses become this subscriber's signed links (quoted, so /read never matches inside another URL).
  const links = prorelLinks(v.accessToken);
  const swap: [string, string][] = [
    [PROREL_GUIDE_PDF_URL, links.file("guide")],
    [PROREL_SUMMARY_PDF_URL, links.file("summary")],
    [PROREL_FAQ_PDF_URL, links.file("faq")],
    [PROREL_READ_URL, links.read],
  ];
  for (const [from, to] of swap) html = html.split(`"${from}"`).join(`"${to}"`);
  if (step > 1) {
    if (!html.includes(FOOTER_BRAND)) throw new Error(`prorel guide email ${step}: footer missing`);
    html = html.replace(FOOTER_BRAND, `${FOOTER_BRAND}<a href="${links.read}" style="color:#52677C;text-decoration:underline">Read your free ebook online</a><br>`);
  }
  if (/myguestplayers\.com\/guides\/prorel\/prorel-|promotion-and-relegation\/read"/.test(html)) {
    throw new Error(`prorel guide email ${step}: an ungated book link is left`);
  }
  // CAN-SPAM: the business mailing address under the Unsubscribe link.
  return { subject: e.subject, html: addMailingAddress(html, "mgp") };
}
