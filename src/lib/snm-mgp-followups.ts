// Follow-up emails after the Soccer Near Me + MyGuestPlayers sign-up emails (E04, Neil approved 2026-12-25).
//
// Parents (SNM welcome "rankings unlocked", MGP welcome, MGP alerts confirmed, MGP follow confirmed) get the same
// 5 follow-ups as best-fit club lists (FOLLOWUP_COPY.clubs + FOLLOWUP_5) on day 2, 5, 9, 14 and 21 after they
// signed up, then the Anytime Soccer Training Evergreen newsletter, exactly like best-fit.
// Clubs/coaches (SNM featured, MGP tryout) get 3 short emails on day 3, 7 and 14, and no Evergreen.
//
// One row per address per audience in snm_mgp_followups, filled by the sign-up hooks (INSERT ... ON CONFLICT DO
// NOTHING), sent by the daily cron /api/cron/snm-mgp-followups. Nobody gets the parent series twice: anyone who got
// a best-fit list (or best-fit follow-ups) is skipped, and best-fit skips anyone who already started this series.
// Only new sign-ups are added (no backfill). Hooks never throw: a failure here must not fail a sign-up.
import { neon } from "@neondatabase/serverless";
import { randomUUID } from "crypto";
import { BF_LINKS, followupEmailHtml, followupFor, type Followup } from "@/lib/best-fit/emails";
import { EVERGREEN_SIGNUP_URL, FOLLOWUP_5_ENABLED } from "@/lib/best-fit/followups";
import type { HeroGender } from "@/lib/e04-emails/render";
import { ensureBestFitTable, send } from "@/lib/best-fit/requests";
import { signToken } from "@/lib/best-fit/token";

export type SeriesAudience = "parent" | "club";
export type SeriesBrand = "snm" | "mgp";
export type SeriesSource = "snm-welcome" | "mgp-welcome" | "mgp-alerts" | "mgp-follow" | "snm-featured" | "mgp-tryout";

const SOURCE: Record<SeriesSource, { audience: SeriesAudience; brand: SeriesBrand }> = {
  "snm-welcome": { audience: "parent", brand: "snm" },
  "mgp-welcome": { audience: "parent", brand: "mgp" },
  "mgp-alerts": { audience: "parent", brand: "mgp" },
  "mgp-follow": { audience: "parent", brand: "mgp" },
  "snm-featured": { audience: "club", brand: "snm" },
  "mgp-tryout": { audience: "club", brand: "mgp" },
};

const SNM_SITE = "https://www.soccer-near-me.com";
const MGP_SITE = "https://myguestplayers.com";
export const siteOf = (brand: SeriesBrand) => (brand === "snm" ? SNM_SITE : MGP_SITE);
export const brandName = (brand: SeriesBrand) => (brand === "snm" ? "Soccer Near Me" : "MyGuestPlayers");

/** The existing "post a tryout" route (SNM dashboard, tryouts show on both sites). */
export const POST_TRYOUT_URL = `${SNM_SITE}/dashboard?type=tryout`;
/** That listing's edit page (SNM dashboard opens the edit form from these params); the dashboard if we have no id. */
export const listingEditUrl = (type: string | null, id: string | null) =>
  type && id ? `${SNM_SITE}/dashboard?editType=${encodeURIComponent(type)}&editId=${encodeURIComponent(id)}` : `${SNM_SITE}/dashboard`;

/** Club/coach emails, Neil's approved copy word for word (2026-12-25). EDIT_URL is swapped per listing. */
export const EDIT_URL = "__EDIT_URL__";
export const CLUB_FOLLOWUPS: Followup[] = [
  { step: 1, day: 3, subject: "Make your listing stand out", heading: "Get more parents reaching out.",
    paras: ["Listings with a logo, photos and tryout dates get more parents reaching out."], button: { text: "Add photos to my listing", href: EDIT_URL }, template: "club-followup-1" },
  { step: 2, day: 7, subject: "Post your tryouts for free", heading: "Let parents find your tryouts.",
    paras: ["Post your tryout dates on MyGuestPlayers and Soccer Near Me in one step."], button: { text: "Post my tryout for free", href: POST_TRYOUT_URL }, template: "club-followup-2" },
  { step: 3, day: 14, subject: "Need a guest player?", heading: "Get the player you need for game day.",
    paras: ["Short a player for a game or tournament? Post a guest spot and players near you can reach out."], button: { text: "Post a spot to find a player", href: BF_LINKS.team }, template: "club-followup-3" },
];

/** Parent email 1's approved subject ("Get seen by the clubs on your list") is for best-fit list parents; these parents
 *  have no list, so they get this one (same email otherwise). */
export const PARENT_1_SUBJECT_NO_LIST = "Get seen by new coaches";

/** The parent emails: the best-fit "clubs" copy (emails 1-4) and email 5 from Neil, on day 2/5/9/14/21. */
export function parentFollowups(): Followup[] {
  return [1, 2, 3, 4, 5].filter((n) => n !== 5 || FOLLOWUP_5_ENABLED).map((n) => followupFor("clubs", n)).filter((f): f is Followup => !!f);
}
export const seriesFor = (audience: SeriesAudience) => (audience === "club" ? CLUB_FOLLOWUPS : parentFollowups());
export const seriesLastStep = (audience: SeriesAudience) => Math.max(0, ...seriesFor(audience).map((f) => f.step));

const EVERGREEN_GAP_HOURS = 20;
/** A row older than this never starts (so a late cron can't send an old sign-up a "day 2" email). */
const START_WITHIN_DAYS = 30;
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const sql = () => neon(process.env.DATABASE_URL!);
const ms = (v: string | Date | null) => (v == null ? NaN : v instanceof Date ? v.getTime() : Date.parse(v));

export type SeriesRow = {
  id: string; email: string; first_name: string; audience: SeriesAudience; brand: SeriesBrand; source: SeriesSource;
  listing_type: string | null; listing_id: string | null; started_at: string; step: number; sent_at: string | null; evergreen_added_at: string | null;
  /** boys/girls hero for the E04 emails (null: boys). */
  gender?: string | null;
};

let tableReady: Promise<void> | null = null;
export function ensureSeriesTable(): Promise<void> {
  tableReady ??= (async () => {
    const q = sql();
    await q`CREATE TABLE IF NOT EXISTS snm_mgp_followups (
      id TEXT PRIMARY KEY, email TEXT NOT NULL, first_name TEXT NOT NULL DEFAULT '', audience TEXT NOT NULL, brand TEXT NOT NULL,
      source TEXT NOT NULL, listing_type TEXT, listing_id TEXT, started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      step INT NOT NULL DEFAULT 0, sent_at TIMESTAMPTZ, evergreen_added_at TIMESTAMPTZ, unsubscribed_at TIMESTAMPTZ, stopped_at TIMESTAMPTZ,
      UNIQUE (email, audience))`;
    await q`ALTER TABLE snm_mgp_followups ADD COLUMN IF NOT EXISTS gender TEXT`;
  })().catch((e) => { tableReady = null; throw e; });
  return tableReady;
}

/** First word of the user's account name, if they have an account with this email. */
async function accountFirstName(email: string): Promise<string> {
  try {
    const rows = await sql()`SELECT name FROM users WHERE lower(email) = ${email} LIMIT 1`;
    return String(rows[0]?.name ?? "").trim().split(/\s+/)[0] || "";
  } catch { return ""; }
}

/** Starts the series for this address (once per address and audience; later sign-ups are ignored). Never throws. */
export async function enrollFollowups(input: { email: string | null | undefined; firstName?: string | null; source: SeriesSource; listing?: { type: string; id?: string | null; slug?: string | null }; gender?: HeroGender }) {
  try {
    const email = String(input.email ?? "").trim().toLowerCase();
    if (!email || !email.includes("@") || !process.env.DATABASE_URL) return;
    const { audience, brand } = SOURCE[input.source];
    await ensureSeriesTable();
    const first = (input.firstName ?? "").trim().split(/\s+/)[0] || (await accountFirstName(email));
    let listingId = input.listing?.id ?? null;
    if (!listingId && input.listing?.type === "tryout" && input.listing.slug) {
      const rows = await sql()`SELECT id FROM tryouts WHERE slug = ${input.listing.slug} LIMIT 1`;
      listingId = rows[0] ? String(rows[0].id) : null;
    }
    await sql()`INSERT INTO snm_mgp_followups (id, email, first_name, audience, brand, source, listing_type, listing_id, gender)
      VALUES (${randomUUID()}, ${email}, ${first}, ${audience}, ${brand}, ${input.source}, ${input.listing?.type ?? null}, ${listingId}, ${input.gender ?? null})
      ON CONFLICT (email, audience) DO NOTHING`;
  } catch (err) {
    console.error("[snm-mgp followups] enroll failed:", (err as Error).message);
  }
}

/** The email to send next, or null. One per run, never two within 20 hours. Pure. */
export function nextSeriesEmail(row: Pick<SeriesRow, "audience" | "started_at" | "step" | "sent_at">, now = Date.now()): Followup | null {
  const next = seriesFor(row.audience).find((f) => f.step > row.step);
  if (!next) return null;
  const start = ms(row.started_at);
  if (now < start + next.day * DAY) return null;
  if (row.step === 0 && now > start + START_WITHIN_DAYS * DAY) return null;
  if (row.sent_at && now - ms(row.sent_at) < 20 * HOUR) return null;
  return next;
}

/** Parents join Evergreen a day after their last follow-up. Clubs never do. Pure. */
export function seriesEvergreenDue(row: Pick<SeriesRow, "audience" | "step" | "sent_at" | "evergreen_added_at">, now = Date.now()): boolean {
  if (row.audience !== "parent" || row.evergreen_added_at || !row.sent_at) return false;
  const last = seriesLastStep("parent");
  return last > 0 && row.step >= last && now - ms(row.sent_at) >= EVERGREEN_GAP_HOURS * HOUR;
}

/** Everyone still in a series (not unsubscribed, emails or the Evergreen handoff left). */
export async function seriesCandidates(): Promise<SeriesRow[]> {
  await ensureSeriesTable();
  const rows = await sql()`SELECT id, email, first_name, audience, brand, source, listing_type, listing_id, started_at, step, sent_at, evergreen_added_at, gender
    FROM snm_mgp_followups WHERE unsubscribed_at IS NULL AND stopped_at IS NULL
      AND ((audience = 'club' AND step < ${seriesLastStep("club")}) OR (audience = 'parent' AND (step < ${seriesLastStep("parent")} OR evergreen_added_at IS NULL)))
    ORDER BY started_at`;
  return rows as SeriesRow[];
}

/** Reasons not to start or keep sending: already had the series through best-fit, unsubscribed from best-fit,
 *  or opted out of the list they came in on (area alerts / club follows). */
async function blocked(row: SeriesRow): Promise<boolean> {
  const e = row.email;
  if (row.audience === "parent") {
    await ensureBestFitTable();
    const bf = await sql()`SELECT 1 FROM best_fit_requests WHERE lower(email) = ${e}
      AND (unsubscribed_at IS NOT NULL OR (${row.step} = 0 AND (followup_step > 0 OR list_sent_at IS NOT NULL))) LIMIT 1`;
    if (bf.length) return true;
  }
  try {
    if (row.source === "mgp-alerts") {
      const r = await sql()`SELECT 1 FROM mgp_alert_subscriptions WHERE lower(email) = ${e} AND unsubscribed_at IS NOT NULL LIMIT 1`;
      if (r.length) return true;
    }
    if (row.source === "mgp-follow") {
      const r = await sql()`SELECT 1 FROM mgp_listing_follows WHERE lower(email) = ${e} AND unsubscribed_at IS NOT NULL LIMIT 1`;
      if (r.length) return true;
    }
  } catch { /* table missing: nothing to opt out of */ }
  return false;
}

/** Claims the step before sending so a second run can't send it again. */
async function claim(id: string, from: number, step: number): Promise<boolean> {
  const rows = await sql()`UPDATE snm_mgp_followups SET step = ${step}, sent_at = NOW()
    WHERE id = ${id} AND step = ${from} AND unsubscribed_at IS NULL AND stopped_at IS NULL RETURNING id`;
  return rows.length > 0;
}
async function release(id: string, from: number, step: number, prevSentAt: string | null) {
  await sql()`UPDATE snm_mgp_followups SET step = ${from}, sent_at = ${prevSentAt} WHERE id = ${id} AND step = ${step}`;
}

export const seriesUnsubscribeUrl = (row: Pick<SeriesRow, "id" | "brand">) =>
  `${siteOf(row.brand)}/api/snm-mgp-followups/unsubscribe?t=${encodeURIComponent(signToken("s", row.id))}`;

/** The finished email (subject, html, sender name) for this row and step. Exported for samples. */
export async function buildSeriesEmail(row: SeriesRow, f: Followup) {
  const editUrl = listingEditUrl(row.listing_type, row.listing_id);
  if (f.button?.href === EDIT_URL) f = { ...f, button: { ...f.button, href: editUrl } };
  const subject = row.audience === "parent" && f.step === 1 ? PARENT_1_SUBJECT_NO_LIST : f.subject;
  // E04 design: the sign-up brand's logo and name (A and D), girls hero when we know it's a girls player/team.
  const html = followupEmailHtml(f, {
    first: row.first_name, unsubscribeUrl: seriesUnsubscribeUrl(row), brand: row.brand,
    g: row.gender === "girls" ? "girls" : "boys", listingEditUrl: editUrl, subject,
  });
  return { subject, html, fromName: f.fromName ?? brandName(row.brand) };
}

export async function sendSeriesEmail(row: SeriesRow, f: Followup): Promise<"sent" | "skipped"> {
  if (await blocked(row)) {
    // Stop the series for good so the row drops out of the cron.
    await sql()`UPDATE snm_mgp_followups SET stopped_at = COALESCE(stopped_at, NOW()) WHERE id = ${row.id}`;
    return "skipped";
  }
  if (!(await claim(row.id, row.step, f.step))) return "skipped";
  try {
    const m = await buildSeriesEmail(row, f);
    await send(row.email, m.subject, m.html, undefined, m.fromName, `snm-mgp-followup:${row.audience}:${f.step}:${m.subject}`);
    return "sent";
  } catch (err) {
    await release(row.id, row.step, f.step, row.sent_at);
    throw err;
  }
}

/** Joins a parent to the AST Evergreen newsletter once, like best-fit's addToEvergreen. */
export async function addSeriesToEvergreen(row: SeriesRow, fetchImpl: typeof fetch = fetch) {
  const res = await fetchImpl(EVERGREEN_SIGNUP_URL, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: row.email, firstName: row.first_name || undefined, sequence: "evergreen", source: row.source, landingPage: row.brand === "snm" ? "soccer-near-me.com" : "myguestplayers.com" }),
  });
  if (!res.ok) throw new Error(`evergreen signup ${res.status}`);
  await sql()`UPDATE snm_mgp_followups SET evergreen_added_at = NOW() WHERE id = ${row.id} AND evergreen_added_at IS NULL`;
}

export async function unsubscribeSeries(id: string) {
  await ensureSeriesTable();
  await sql()`UPDATE snm_mgp_followups SET unsubscribed_at = COALESCE(unsubscribed_at, NOW()) WHERE id = ${id}`;
}

