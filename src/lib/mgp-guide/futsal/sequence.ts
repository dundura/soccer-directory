// MyGuestPlayers free guide "Top Youth Futsal Clubs in the U.S." (Neil approved the book and the emails 2026-12-25;
// Downloads/Futsal-Campaign (final)). Six emails after the popup sign-up on the futsal pages: day 0 (the PDF, at
// sign-up), 2, 5, 9, 14 and 21 (Anytime Soccer Training free week), then the Evergreen newsletter. Pure data (no DB,
// no network): the shared rules are in ../sequence.ts.
import type { GuideEmail, GuideSchedule } from "../sequence";

export const FUTSAL_GUIDE_SEQUENCE = "futsal-clubs-2027";
export const FUTSAL_GUIDE_PDF_URL = "https://myguestplayers.com/guides/top-youth-futsal-clubs-us.pdf";

/** sequence.json from the approved pack, word for word. */
export const FUTSAL_GUIDE_EMAILS: GuideEmail[] = [
  { step: 1, day: 0, subject: "Your guide: Top youth futsal clubs in the U.S.", preheader: "20 notable clubs, and how to find one near you.", url: FUTSAL_GUIDE_PDF_URL },
  { step: 2, day: 2, subject: "495 touches in one game", preheader: "Why the small court makes a big difference.", url: "https://myguestplayers.com/futsal" },
  { step: 3, day: 5, subject: "Some national champions don't have a website", preheader: "Why a small futsal club can be the better fit.", url: "https://myguestplayers.com/contact" },
  { step: 4, day: 9, subject: "Futsal near you", preheader: "Teams by age, level and location.", url: "https://myguestplayers.com/futsal" },
  { step: 5, day: 14, subject: "Futsal and outdoor soccer: how they fit", preheader: "Use the winter. Watch the load.", url: "https://myguestplayers.com/best-fit" },
  { step: 6, day: 21, subject: "Futsal feet, at home", preheader: "Short videos. Press play and go.", url: "https://app.anytime-soccer.com" },
];

export const FUTSAL_SCHEDULE: GuideSchedule = { sequence: FUTSAL_GUIDE_SEQUENCE, emails: FUTSAL_GUIDE_EMAILS };
