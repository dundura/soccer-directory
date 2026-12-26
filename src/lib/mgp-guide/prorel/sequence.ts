// MyGuestPlayers free ebook "The case for and against promotion and relegation in US soccer." (campaign headline
// "Moving up, moving down."; ChatGPT pack ProRel v7, 2026-12-25; PREVIEW, not approved yet). Sign-up on
// myguestplayers.com/promotion-and-relegation. Five emails from the ChatGPT pack (ProRel-NoLogo-Emails-Claude.zip): day 0
// (the book + one tip and the read-online link, at sign-up; Neil 2026-12-25 took the summary and FAQ links out), 2 (the
// free "20 Questions Every Parent Should Ask" club ebook, Neil 2026-12-25), 5 (best fit), 9 (Anytime Soccer Training, free) and 14 (the Evergreen transition), then the
// Evergreen newsletter a day later (cron /api/cron/mgp-prorel-guide-sequence).
// Pure data (no DB, no network): the shared rules are in ../sequence.ts.
import type { GuideEmail, GuideSchedule } from "../sequence";

export const PROREL_GUIDE_SEQUENCE = "prorel-guide-2027";
const SITE = "https://myguestplayers.com";
// Placeholders in the templates, the old public addresses: the renderer (./emails.ts) swaps each one for the subscriber's
// signed link (./access.ts) at send time, and throws if one is left. The PDFs are no longer public (Neil 2026-12-25).
export const PROREL_GUIDE_PDF_URL = `${SITE}/guides/prorel/prorel-guide.pdf`;
export const PROREL_SUMMARY_PDF_URL = `${SITE}/guides/prorel/prorel-summary.pdf`;
export const PROREL_FAQ_PDF_URL = `${SITE}/guides/prorel/prorel-faq.pdf`;
export const PROREL_READ_URL = `${SITE}/promotion-and-relegation/read`;
export const TWENTY_QUESTIONS_URL = "https://www.anytime-soccer.com/20-questions-every-parent-should-ask";

export const PROREL_GUIDE_EMAILS: GuideEmail[] = [
  { step: 1, day: 0, subject: "Your free guide to promotion and relegation.", preheader: "Start with the one-page summary.", url: PROREL_GUIDE_PDF_URL },
  { step: 2, day: 2, subject: "Before you pick a club, ask these 20 questions.", preheader: "The questions I wish I had asked before we picked a club.", url: TWENTY_QUESTIONS_URL },
  { step: 3, day: 5, subject: "Find the right level for your player.", preheader: "A few quick questions, a short list of options.", url: "https://myguestplayers.com/best-fit" },
  { step: 4, day: 9, subject: "The work at home makes the difference.", preheader: "Ten to fifteen minutes a day adds up.", url: "https://app.anytime-soccer.com" },
  { step: 5, day: 14, subject: "Helpful resources I wish I had when I started.", preheader: "The last email in this series.", url: "https://myguestplayers.com/resources" },
];

export const PROREL_SCHEDULE: GuideSchedule = { sequence: PROREL_GUIDE_SEQUENCE, emails: PROREL_GUIDE_EMAILS };
