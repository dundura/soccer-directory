// Renders the 6 approved "Find Your Club" emails (./templates.ts) with the E04 renderer: values are HTML-escaped and a
// missing value or a leftover tag throws, so a broken email never goes out. No name gives "Hi there,". Email 3 links to
// the parent's state on /top-soccer-clubs when they picked one in the popup. Email 1 sends that state's own PDF
// (./state-pdfs.ts) and names the state in the subject, first line and header image alt; email 3's button names the
// state. No state gets the national PDF, word for word.
import { renderTemplate } from "@/lib/e04-emails/render";
import { addMailingAddress } from "@/lib/mailing-address";
import { guideFirstName } from "../sequence";
import { CLUB_GUIDE_EMAILS, CLUB_GUIDE_PDF_URL } from "./sequence";
import { clubGuidePdfUrl, stateGuideName } from "./state-pdfs";
import { CLUB_GUIDE_TEMPLATES } from "./templates";

/** The sender name is Neil's (sequence.json "sender"); same address as the guest guide. No sign-off in the body. */
const escapeHtml = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const CLUB_GUIDE_FROM_NAME = "Neil Crawford";

export function clubGuideEmailHtml(step: number, v: { first: string | null | undefined; unsubscribeUrl: string; state?: string | null; unlockUrl?: string }) {
  const e = CLUB_GUIDE_EMAILS.find((x) => x.step === step);
  const src = CLUB_GUIDE_TEMPLATES[step - 1];
  if (!e || !src) throw new Error(`club guide email: no step ${step}`);
  if (!/^https:\/\//.test(v.unsubscribeUrl)) throw new Error("club guide email: unsubscribe link missing");
  const state = v.state && /^[a-z-]{2,40}$/.test(v.state) ? v.state : "";
  let html = renderTemplate(src, { first_name: guideFirstName(v.first) || "there", unsubscribe_url: v.unsubscribeUrl, state_slug: state });
  let subject = e.subject;
  let url = e.url;
  const stateName = stateGuideName(state);
  if (stateName && step === 3) {
    // Email 3 with a state: the button names it.
    if (!html.includes(">See the top clubs in your state</a>")) throw new Error("club guide email 3: state button missing");
    html = html.replace(">See the top clubs in your state</a>", `>See the top clubs in ${escapeHtml(stateName)}</a>`);
  }
  if (stateName && step === 1) {
    // Email 1 with a state: that state's PDF. Same email, "every state" -> the state.
    url = clubGuidePdfUrl(state);
    const n = html.split(CLUB_GUIDE_PDF_URL).length - 1;
    if (!n) throw new Error("club guide email 1: PDF link missing");
    html = html.split(CLUB_GUIDE_PDF_URL).join(url)
      .replace(/Top-ranked soccer clubs in every state/g, `Top-ranked soccer clubs in ${stateName}`);
    // The header image is the shared one; its alt names the state.
    html = html.replace('alt="Your guide is ready."', `alt="Your ${escapeHtml(stateName)} guide is ready."`);
    subject = `Your ${stateName} soccer club guide`;
  }
  if (step === 1) {
    // Email 1 is just the guide (Neil 2026-12-25: "they just need the guide"). The Download button goes through the
    // signed confirm link (v.unlockUrl, ./wall.ts, built with the PDF as its return path in ../store.ts): the tap
    // confirms the address, unlocks club + team search on that device for a year, then opens the PDF.
    if (!stateName) subject = "Your soccer club guide";
    if (v.unlockUrl && /^https:\/\//.test(v.unlockUrl)) {
      const btn = `href="${url}"`;
      if (!html.includes(btn)) throw new Error("club guide email 1: Download button missing");
      html = html.split(btn).join(`href="${escapeHtml(v.unlockUrl)}"`);
      url = escapeHtml(v.unlockUrl);
    }
  }
  if (/\{first(_name)?\}|\{guide_pdf_url\}|\{state_slug\}|\{\{|images\//.test(html)) throw new Error(`club guide email ${step}: leftover tag or relative image`);
  if (!html.includes(url)) throw new Error(`club guide email ${step}: button link missing`);
  // CAN-SPAM: the business mailing address under the Unsubscribe link.
  return { subject, html: addMailingAddress(html, "mgp") };
}
