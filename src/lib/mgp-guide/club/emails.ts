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

export function clubGuideEmailHtml(step: number, v: { first: string | null | undefined; unsubscribeUrl: string; state?: string | null }) {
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
      .replace("the clubs with the most top-ranked teams in every state and in the big metro areas", `the clubs with the most top-ranked teams in ${stateName}`)
      .replace(/Top-ranked soccer clubs in every state/g, `Top-ranked soccer clubs in ${stateName}`);
    // The header image is the shared one; its alt names the state.
    html = html.replace('alt="Your guide is ready."', `alt="Your ${escapeHtml(stateName)} guide is ready."`);
    subject = `Your guide: Top-ranked soccer clubs in ${stateName}`;
  }
  if (step === 1) {
    // Email 1 also links the full club list (Neil 2026-12-25 rollout: "Deliver the PDF and full club list link through
    // email 1"). The list unlocks once they tap Confirm my email (club search wall, ./wall.ts).
    const P_S = '<div style="padding-top:22px"><p style="font:17px/26px Arial,sans-serif;color:#0f3154;margin:0 0 15px;">P.S.';
    if (!html.includes(P_S)) throw new Error("club guide email 1: P.S. missing");
    const listUrl = `https://myguestplayers.com/top-soccer-clubs${state ? `#${state}` : ""}`;
    const label = stateName ? `See the full ${escapeHtml(stateName)} club list` : "See the full club list";
    html = html.replace(P_S, `<p style="font:17px/26px Arial,sans-serif;color:#0f3154;margin:22px 0 0;text-align:center"><a href="${listUrl}" style="color:#dc373e;font-weight:bold;text-decoration:underline">${label}</a></p>${P_S}`);
  }
  if (/\{first(_name)?\}|\{guide_pdf_url\}|\{state_slug\}|\{\{|images\//.test(html)) throw new Error(`club guide email ${step}: leftover tag or relative image`);
  if (!html.includes(url)) throw new Error(`club guide email ${step}: button link missing`);
  // CAN-SPAM: the business mailing address under the Unsubscribe link.
  return { subject, html: addMailingAddress(html, "mgp") };
}
