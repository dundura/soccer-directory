// MyGuestPlayers free guide "Find Your Club: Top-Ranked Youth Soccer Clubs in Every State." (Neil approved the white
// cover, the book and the emails 2026-12-25; Downloads/Find Your Club (final)). Six emails after the popup sign-up on the
// club pages: day 0 (the PDF, at sign-up), 2, 5, 9, 14 and 21 (Anytime Soccer Training free week), then the Evergreen
// newsletter. Pure data (no DB, no network): the shared rules are in ../sequence.ts.
import type { GuideEmail, GuideSchedule } from "../sequence";

export const CLUB_GUIDE_SEQUENCE = "find-your-club-2027";
export const CLUB_GUIDE_PDF_URL = "https://myguestplayers.com/guides/find-your-club-top-youth-soccer-clubs.pdf";
export const TOP_CLUBS_URL = "https://myguestplayers.com/top-soccer-clubs";

/** sequence.json from the approved pack, word for word (email 1's {guide_pdf_url} = the published PDF). */
export const CLUB_GUIDE_EMAILS: GuideEmail[] = [
  { step: 1, day: 0, subject: "Your guide: Top-ranked soccer clubs in every state", preheader: "A starting point to help your search.", url: CLUB_GUIDE_PDF_URL },
  { step: 2, day: 2, subject: "Start with three clubs, not thirty", preheader: "A short list makes the choice easier.", url: "https://myguestplayers.com/clubs" },
  { step: 3, day: 5, subject: "See the top clubs in your state", preheader: "The list is online now, and easy to share.", url: TOP_CLUBS_URL },
  { step: 4, day: 9, subject: "The small club down the road", preheader: "Why the right fit might not be on any list.", url: "https://myguestplayers.com/contact" },
  { step: 5, day: 14, subject: "3 questions to ask before you say yes", preheader: "From our free ebook, 20 Questions to Ask Before Choosing a Club.", url: "https://www.anytime-soccer.com/20-questions-every-parent-should-ask" },
  { step: 6, day: 21, subject: "Whatever club you choose, this helps", preheader: "Short videos your child can follow at home.", url: "https://app.anytime-soccer.com" },
];

export const CLUB_SCHEDULE: GuideSchedule = { sequence: CLUB_GUIDE_SEQUENCE, emails: CLUB_GUIDE_EMAILS };

/** The anchor of a state on /top-soccer-clubs ("North Carolina" -> "north-carolina"), same as stateSlug in
 *  src/lib/top-clubs.ts. */
export const clubStateSlug = (name: string) =>
  name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/ /g, "-");

/** Only a slug of a real US state (or DC) is kept from the popup; anything else means "no state". */
export function cleanStateSlug(v: unknown, names: readonly string[]): string | null {
  const s = typeof v === "string" ? v.trim().toLowerCase() : "";
  if (!s || !/^[a-z-]{2,40}$/.test(s)) return null;
  return names.some((n) => clubStateSlug(n) === s) ? s : null;
}
