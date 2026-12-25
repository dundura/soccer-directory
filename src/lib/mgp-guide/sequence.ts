// MyGuestPlayers free guides: the shared schedule rules, and the first guide, "Top 10 Tournaments and College Showcases to Guest Play In" (2027-28):
// the 7-email sequence after the popup sign-up (Neil approved book + emails 2026-12-25).
// Pure schedule logic (no DB, no network) so it can be unit-checked: scripts/test-mgp-guide-sequence.mts.
//
// Email 1 goes the moment someone signs up; the daily cron (/api/cron/mgp-guide-sequence) sends the rest on
// day 2, 5, 9, 14, 21 and 28, then hands them to the AST Evergreen newsletter. Email 4 (day 9) talks about the
// Players College Showcase team sign-up deadline (January 31, 2027): anyone whose day 9 falls after that skips
// email 4 and gets email 5 on its normal day.

export const GUIDE_SEQUENCE = "guest-play-top10-2027";
export const GUIDE_PDF_URL = "https://myguestplayers.com/guides/top-10-guest-play-tournaments-showcases.pdf";

export type GuideEmail = { step: number; day: number; subject: string; preheader: string; url: string };

/** One guide's schedule: its sequence id (mgp_guide_leads.sequence), its emails, and an optional rule that skips an
 *  email (returns the reason) instead of sending it. Every guide shares the rules below (one email per run, 20-hour gap,
 *  3-day retry of email 1, Evergreen a day after the last email). */
export type GuideSchedule = {
  sequence: string;
  emails: GuideEmail[];
  skip?: (start: number, now: number, next: GuideEmail) => string | null;
};

/** sequence.json from the approved pack, word for word. */
export const GUIDE_EMAILS: GuideEmail[] = [
  { step: 1, day: 0, subject: "Your free guide is here", preheader: "The Top 10 tournaments and college showcases to guest play in.", url: GUIDE_PDF_URL },
  { step: 2, day: 2, subject: "3 rules that stop guest players at check-in", preheader: "Most problems are paperwork. Here's how to avoid them.", url: "https://myguestplayers.com/blog/guest-player-paperwork-checklist" },
  { step: 3, day: 5, subject: "Teams are looking for players right now", preheader: "Open guest spots for tournaments and showcases.", url: "https://myguestplayers.com/browse?tab=teams" },
  { step: 4, day: 9, subject: "Spotlight: Players College Showcase in Las Vegas", preheader: "Guest players are welcome. Sign-ups close January 31.", url: "https://myguestplayers.com/youth-tournaments/players-college-showcase" },
  { step: 5, day: 14, subject: "Before the showcase: email the college coaches", preheader: "Tell coaches where to watch your player.", url: "https://myguestplayers.com/college-coach-email" },
  { step: 6, day: 21, subject: "Which teams fit your player?", preheader: "Answer a few questions and get a free list.", url: "https://myguestplayers.com/best-fit" },
  { step: 7, day: 28, subject: "The guest spot gets them seen. This gets them ready.", preheader: "What we do at home between tournaments.", url: "https://app.anytime-soccer.com" },
];
export const GUIDE_LAST_STEP = GUIDE_EMAILS[GUIDE_EMAILS.length - 1].step;

/** Email 4 only goes out while the January 31, 2027 deadline it mentions is still ahead: its send time (and its
 *  scheduled day 9) must be before Feb 1, 2027 00:00 US Eastern (05:00 UTC). */
export const DAY9_STEP = 4;
export const DAY9_DEADLINE_CUTOFF = Date.parse("2027-02-01T05:00:00Z");

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Never two emails within 20 hours (a cron that missed days catches up one email per run). */
const MIN_GAP_HOURS = 20;
/** Email 1 is sent at sign-up; if that failed, the cron retries it for this long, then gives up on the row. */
const FIRST_EMAIL_RETRY_DAYS = 3;
/** Wait a day after email 7 before joining Evergreen (like the best-fit and SNM/MGP series). */
const EVERGREEN_GAP_HOURS = 20;

export type GuideRow = {
  started_at: string | Date;
  step: number;
  sent_at: string | Date | null;
  unsubscribed_at?: string | Date | null;
  stopped_at?: string | Date | null;
  done_at?: string | Date | null;
  evergreen_added_at?: string | Date | null;
};

export type GuideAction =
  | { kind: "send"; email: GuideEmail }
  | { kind: "skip"; email: GuideEmail; reason: string }
  | null;

const ms = (v: string | Date | null | undefined) => (v == null ? NaN : v instanceof Date ? v.getTime() : Date.parse(v));

/** When this step is due for a row that started at `start`. */
export const dueAt = (start: number, e: GuideEmail) => start + e.day * DAY;

/** True when email 4 must be skipped (its deadline has passed by its day 9, or by the time it would go). */
export function day9Expired(start: number, now: number): boolean {
  const due = dueAt(start, GUIDE_EMAILS[DAY9_STEP - 1]);
  return Math.max(due, now) >= DAY9_DEADLINE_CUTOFF;
}

/** The guest play guide's schedule (email 4 skipped after the January 31, 2027 deadline). */
export const GUEST_SCHEDULE: GuideSchedule = {
  sequence: GUIDE_SEQUENCE,
  emails: GUIDE_EMAILS,
  skip: (start, now, next) => (next.step === DAY9_STEP && day9Expired(start, now) ? "day 9 falls after the January 31, 2027 deadline" : null),
};

/** What to do for this row now: send the next email, skip it (email 4 after the deadline), or nothing. Pure. */
export function nextGuideAction(row: GuideRow, now = Date.now(), sched: GuideSchedule = GUEST_SCHEDULE): GuideAction {
  if (row.unsubscribed_at || row.stopped_at || row.done_at) return null;
  const next = sched.emails.find((e) => e.step > row.step);
  if (!next) return null;
  const start = ms(row.started_at);
  if (!Number.isFinite(start) || now < dueAt(start, next)) return null;
  if (row.step === 0 && now > start + FIRST_EMAIL_RETRY_DAYS * DAY) return null;
  const skip = sched.skip?.(start, now, next);
  if (skip) return { kind: "skip", email: next, reason: skip };
  if (row.sent_at && now - ms(row.sent_at) < MIN_GAP_HOURS * HOUR) return null;
  return { kind: "send", email: next };
}

/** After the last email (email 7 here): join Evergreen a day later, once. Pure. */
export function guideEvergreenDue(row: GuideRow, now = Date.now(), sched: GuideSchedule = GUEST_SCHEDULE): boolean {
  if (row.unsubscribed_at || row.stopped_at || row.evergreen_added_at || !row.sent_at) return false;
  const last = sched.emails[sched.emails.length - 1].step;
  return row.step >= last && now - ms(row.sent_at) >= EVERGREEN_GAP_HOURS * HOUR;
}

/** Normalised address for the unique (email, sequence) key. */
export const guideEmailKey = (email: string | null | undefined) => String(email ?? "").trim().toLowerCase();

/** First word of a name, cleaned for an email greeting ("" when none: the email then says "Hi there,"). */
export const guideFirstName = (name: string | null | undefined) =>
  String(name ?? "").replace(/[<>\r\n{}]/g, "").trim().split(/\s+/)[0]?.slice(0, 40) || "";
