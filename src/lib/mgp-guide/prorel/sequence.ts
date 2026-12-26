// MyGuestPlayers free ebook "The case for and against promotion and relegation in US soccer." (campaign headline
// "Moving up, moving down."; ChatGPT pack ProRel v7, 2026-12-25; PREVIEW, not approved yet). Sign-up on
// myguestplayers.com/promotion-and-relegation. Five DRAFT emails on Neil's lead-gen framework (not approved yet): day 0
// (the book + one tip, the one-page summary, the FAQ and the read-online link, at sign-up), 2 (Neil's story, free ball
// mastery session), 5 (best fit), 9 (Anytime Soccer Training, free) and 14 (the Evergreen transition), then the
// Evergreen newsletter a day later (cron /api/cron/mgp-prorel-guide-sequence).
// Pure data (no DB, no network): the shared rules are in ../sequence.ts.
import type { GuideEmail, GuideSchedule } from "../sequence";

export const PROREL_GUIDE_SEQUENCE = "prorel-guide-2027";
const SITE = "https://myguestplayers.com";
// Stable file names: a new version of the book replaces these files, the links never change.
export const PROREL_GUIDE_PDF_URL = `${SITE}/guides/prorel/prorel-guide.pdf`;
export const PROREL_SUMMARY_PDF_URL = `${SITE}/guides/prorel/prorel-summary.pdf`;
export const PROREL_FAQ_PDF_URL = `${SITE}/guides/prorel/prorel-faq.pdf`;
export const PROREL_READ_URL = `${SITE}/promotion-and-relegation/read`;

export const PROREL_GUIDE_EMAILS: GuideEmail[] = [
  { step: 1, day: 0, subject: "Your free guide to promotion and relegation in US soccer", preheader: "Start with the one-page summary.", url: PROREL_GUIDE_PDF_URL },
  { step: 2, day: 2, subject: "The question I ask every season", preheader: "Where does my player go next?", url: "https://www.anytime-soccer.com/free-10-minute-ball-mastery-session" },
  { step: 3, day: 5, subject: "Which team fits your player right now?", preheader: "A higher league isn't always the better choice.", url: "https://myguestplayers.com/best-fit" },
  { step: 4, day: 9, subject: "Whatever league they play in, this helps", preheader: "Short videos. Press play and go.", url: "https://app.anytime-soccer.com" },
  { step: 5, day: 14, subject: "Helpful resources I wish I had when I started", preheader: "One helpful email for soccer parents.", url: "https://myguestplayers.com/resources" },
];

export const PROREL_SCHEDULE: GuideSchedule = { sequence: PROREL_GUIDE_SEQUENCE, emails: PROREL_GUIDE_EMAILS };
