// Follow-up emails after someone gets their best-fit list (Neil approved 2026-12-25), then the
// Anytime Soccer Training Evergreen newsletter once the last follow-up is out.
//
// One email per address (the newest request that got a list), counted from that list_sent_at:
// email 1 on day 2, 2 on day 5, 3 on day 9, 4 on day 14, 5 (from Neil) on day 21.
// The step reached is stored on every row of the address (followup_step, followup_sent_at), so
// asking for a second list never restarts the series. Anyone who unsubscribed (any request) is skipped.
import { neon } from "@neondatabase/serverless";
import { LIST_URL, followupEmailHtml, followupFor, followupHeroUrl, groupOf, type Followup, type FollowupGroup } from "./emails";
import { listUrl, send, unsubscribeUrl } from "./requests";
import { ensureSeriesTable } from "@/lib/snm-mgp-followups";

/** Email 5 (from Neil, approved 2026-12-25). Set false to stop it; Evergreen then follows email 4. */
export const FOLLOWUP_5_ENABLED = true;

/** Groups get follow-ups (and then Evergreen) only once their copy is approved. */
export const FOLLOWUP_GROUP_ENABLED: Record<FollowupGroup, boolean> = { clubs: true, tournaments: true, college: true };

/** Evergreen signup on AST-back (POST /newsletters/signup, mounted at /newsletters in server.js). */
export const EVERGREEN_SIGNUP_URL = "https://api.anytime-soccer.com/newsletters/signup";
/** AST-back's /signup silently drops a 4th signup from one IP inside 10 minutes (its bot check),
 *  so the cron adds at most 3 people a run; the rest go the next day. */
export const EVERGREEN_PER_RUN = 3;
/** Wait a day after the last follow-up before joining Evergreen (its first email can go at once). */
const EVERGREEN_GAP_HOURS = 20;
/** Lists older than this never start the series (so old lists don't get a late day-2 email). */
const START_WITHIN_DAYS = 30;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const dryRun = () => process.env.BEST_FIT_DRY_RUN === "1" && process.env.NODE_ENV !== "production";
const sql = () => neon(process.env.DATABASE_URL!);

/** The emails a group gets, in order (empty if the group is off). */
export function enabledFollowups(group: FollowupGroup): Followup[] {
  if (!FOLLOWUP_GROUP_ENABLED[group]) return [];
  return [1, 2, 3, 4, 5].filter((n) => n !== 5 || FOLLOWUP_5_ENABLED).map((n) => followupFor(group, n)).filter((f): f is Followup => !!f);
}
/** The last step a group gets (0 if it gets none). */
export const lastStep = (group: FollowupGroup) => Math.max(0, ...enabledFollowups(group).map((f) => f.step));

/** g: the list's boys/girls answer (picks the E04 hero). */
export type FollowupRow = { id: string; email: string; first_name: string; guide: string; list_sent_at: string; step: number; last_sent_at: string | null; evergreen_added_at: string | null; g?: string | null };

const ms = (v: string | Date | null) => (v == null ? NaN : v instanceof Date ? v.getTime() : Date.parse(v));

/** The follow-up to send next, or null if none is due yet. One email per run per person,
 *  and never two within 20 hours (if the cron missed days). Pure, so it can be unit-checked. */
export function nextFollowup(row: Pick<FollowupRow, "guide" | "list_sent_at" | "step" | "last_sent_at">, now = Date.now()): Followup | null {
  const next = enabledFollowups(groupOf(row.guide)).find((f) => f.step > row.step);
  if (!next) return null;
  const listAt = ms(row.list_sent_at);
  if (now < listAt + next.day * DAY) return null;
  if (row.step === 0 && now > listAt + START_WITHIN_DAYS * DAY) return null;
  if (row.last_sent_at && now - ms(row.last_sent_at) < 20 * HOUR) return null;
  return next;
}

/** Should this person join Evergreen now? Last enabled follow-up sent a day ago, not added yet. */
export function evergreenDue(row: Pick<FollowupRow, "guide" | "step" | "last_sent_at" | "evergreen_added_at">, now = Date.now()): boolean {
  const last = lastStep(groupOf(row.guide));
  if (row.evergreen_added_at || last === 0 || row.step < last || !row.last_sent_at) return false;
  return now - ms(row.last_sent_at) >= EVERGREEN_GAP_HOURS * HOUR;
}

let colsReady: Promise<void> | null = null;
function ensureColumns() {
  colsReady ??= (async () => {
    const q = sql();
    await q`ALTER TABLE best_fit_requests ADD COLUMN IF NOT EXISTS followup_step INT NOT NULL DEFAULT 0`;
    await q`ALTER TABLE best_fit_requests ADD COLUMN IF NOT EXISTS followup_sent_at TIMESTAMPTZ`;
    await q`ALTER TABLE best_fit_requests ADD COLUMN IF NOT EXISTS evergreen_added_at TIMESTAMPTZ`;
  })().catch((e) => { colsReady = null; throw e; });
  return colsReady;
}

/** Everyone who got a list and never unsubscribed, one row per address (the newest request with a
 *  list), with the step and Evergreen state across all their requests. */
export async function followupCandidates(): Promise<FollowupRow[]> {
  if (dryRun()) return [];
  await ensureColumns();
  await ensureSeriesTable();
  // Skips anyone who already started the SNM/MGP sign-up series (same emails) before their best-fit series began.
  const rows = await sql()`WITH addr AS (
      SELECT lower(email) AS e, MAX(followup_step)::int AS step, MAX(followup_sent_at) AS last_sent_at,
        MAX(evergreen_added_at) AS evergreen_added_at, BOOL_OR(unsubscribed_at IS NOT NULL) AS unsub
      FROM best_fit_requests GROUP BY lower(email))
    SELECT DISTINCT ON (lower(r.email)) r.id, r.email, r.first_name, r.guide, r.list_sent_at, a.step, a.last_sent_at, a.evergreen_added_at, r.answers->>'g' AS g
    FROM best_fit_requests r JOIN addr a ON a.e = lower(r.email)
    WHERE r.list_sent_at IS NOT NULL AND NOT a.unsub AND (a.step < 5 OR a.evergreen_added_at IS NULL)
      AND NOT (a.step = 0 AND EXISTS (SELECT 1 FROM snm_mgp_followups s WHERE s.email = lower(r.email) AND s.audience = 'parent' AND s.step > 0))
    ORDER BY lower(r.email), r.list_sent_at DESC`;
  return rows as FollowupRow[];
}

/** Claims step n for this address before sending, so a second run can't send it again.
 *  False if another run already moved it on (or they just unsubscribed). */
async function claimStep(email: string, from: number, step: number): Promise<boolean> {
  const rows = await sql()`UPDATE best_fit_requests SET followup_step = ${step}, followup_sent_at = NOW()
    WHERE lower(email) = lower(${email}) AND followup_step = ${from}
      AND NOT EXISTS (SELECT 1 FROM best_fit_requests u WHERE lower(u.email) = lower(${email}) AND u.unsubscribed_at IS NOT NULL)
    RETURNING id`;
  return rows.length > 0;
}

/** Undo a claim when the send failed, so the next run tries again. */
async function releaseStep(email: string, from: number, step: number, prevSentAt: string | null) {
  await sql()`UPDATE best_fit_requests SET followup_step = ${from}, followup_sent_at = ${prevSentAt}
    WHERE lower(email) = lower(${email}) AND followup_step = ${step}`;
}

// Header images are made in ChatGPT and uploaded later; use one only once it's live (checked once a run).
const heroLive = new Map<number, Promise<boolean>>();
export function heroFor(step: number, fetchImpl: typeof fetch = fetch): Promise<string | undefined> {
  if (!heroLive.has(step)) {
    heroLive.set(step, fetchImpl(followupHeroUrl(step), { method: "HEAD", cache: "no-store" })
      .then((r) => r.ok && (r.headers.get("content-type") ?? "").startsWith("image/"))
      .catch(() => false));
  }
  return heroLive.get(step)!.then((ok) => (ok ? followupHeroUrl(step) : undefined));
}
export const resetHeroCache = () => heroLive.clear();

/** The E04 follow-up for this best-fit row (MyGuestPlayers brand; girls hero for a girls list). Exported for samples. */
export function followupHtml(row: Pick<FollowupRow, "id" | "first_name" | "g">, f: Followup) {
  if (f.button?.href === LIST_URL) f = { ...f, button: { ...f.button, href: listUrl(row.id) } };
  return followupEmailHtml(f, { first: row.first_name, unsubscribeUrl: unsubscribeUrl(row.id), brand: "mgp", g: row.g === "girls" ? "girls" : "boys", listUrl: listUrl(row.id) });
}

export async function sendFollowup(row: FollowupRow, f: Followup): Promise<"sent" | "skipped"> {
  if (!(await claimStep(row.email, row.step, f.step))) return "skipped";
  try {
    await send(row.email, f.subject, followupHtml(row, f), undefined, f.fromName, `best-fit-followup:${f.step}:${f.subject}`);
    return "sent";
  } catch (err) {
    await releaseStep(row.email, row.step, f.step, row.last_sent_at);
    throw err;
  }
}

/** Body sent to AST-back's /newsletters/signup. No honeypot fields. */
export const evergreenBody = (row: Pick<FollowupRow, "email" | "first_name">) =>
  ({ email: row.email, firstName: row.first_name || undefined, sequence: "evergreen", source: "mgp-best-fit", landingPage: "myguestplayers.com/best-fit" });

/** Joins the address to the AST Evergreen newsletter, then marks it so it happens once. */
export async function addToEvergreen(row: FollowupRow, fetchImpl: typeof fetch = fetch) {
  const res = await fetchImpl(EVERGREEN_SIGNUP_URL, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(evergreenBody(row)),
  });
  if (!res.ok) throw new Error(`evergreen signup ${res.status}`);
  await sql()`UPDATE best_fit_requests SET evergreen_added_at = NOW() WHERE lower(email) = lower(${row.email}) AND evergreen_added_at IS NULL`;
}
