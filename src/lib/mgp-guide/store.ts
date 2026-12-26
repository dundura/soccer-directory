// MyGuestPlayers guide sign-ups (popup "Get the free guide"): lead storage, the emails, unsubscribe,
// the Evergreen hand-off and popup events (shown / signed up) so sign-ups per popup can be compared.
// Shared by every guide in ./guides.ts (one sequence each); functions take the guide, the guest guide by default.
//
// Tables (created on first use, nullable columns, nothing destructive):
//   mgp_guide_leads   one row per address per sequence (UNIQUE email + sequence: no duplicate enrollments);
//                     state = the popup's optional state (find-your-club email 3 links to it)
//                     confirmed_at = the club search sign-up wall's "Confirm my email" link was clicked (club/wall.ts)
//   mgp_popup_events  popup, event ("shown" | "signup" | "closed"), page path, time
// Email 1 goes from the sign-up route; the daily crons (/api/cron/mgp-guide-sequence, /api/cron/mgp-club-guide-sequence)
// send the rest.
import { wallConfirmUrl } from "./club/wall";
import { clubGuidePdfUrl } from "./club/state-pdfs";
import { neon } from "@neondatabase/serverless";
import { randomUUID } from "crypto";
import { EVERGREEN_SIGNUP_URL } from "@/lib/best-fit/followups";
import { signToken } from "@/lib/best-fit/token";
import { sendWithDailyBcc } from "@/lib/daily-bcc";
import { GUEST_GUIDE, guideBySequence, type GuideDef } from "./guides";
import { prorelAccessToken } from "./prorel/access";
import { guideEmailKey, guideFirstName, type GuideRow } from "./sequence";

const NEIL = "neil@anytime-soccer.com";
const MGP_SITE = "https://myguestplayers.com";
type Sql = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<Record<string, unknown>[]>;
let sqlOverride: Sql | null = null;
/** Tests and the samples script swap in an in-memory database (scripts/test-mgp-guide-sequence.mts). */
export function __setGuideSqlForTests(fake: Sql | null) { sqlOverride = fake; ready = null; }
const sql = (): Sql => sqlOverride ?? (neon(process.env.DATABASE_URL!) as unknown as Sql);
const dryRun = () => process.env.BEST_FIT_DRY_RUN === "1" && process.env.NODE_ENV !== "production";

export type GuideLead = GuideRow & {
  id: string; email: string; first_name: string; sequence: string; source: string | null; page: string | null;
  started_at: string; step: number; sent_at: string | null; skipped_steps: string | null; state?: string | null;
  /** "in_other_sequence": email 1 only (see GuideDef.dedupeOtherSequences). */
  evergreen_status?: string | null;
};

let ready: Promise<void> | null = null;
export function ensureGuideTables(): Promise<void> {
  ready ??= (async () => {
    const q = sql();
    await q`CREATE TABLE IF NOT EXISTS mgp_guide_leads (
      id TEXT PRIMARY KEY, email TEXT NOT NULL, first_name TEXT NOT NULL DEFAULT '', sequence TEXT NOT NULL,
      source TEXT, page TEXT, ip_hash TEXT, started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      step INT NOT NULL DEFAULT 0, sent_at TIMESTAMPTZ, skipped_steps TEXT,
      unsubscribed_at TIMESTAMPTZ, stopped_at TIMESTAMPTZ, done_at TIMESTAMPTZ,
      evergreen_status TEXT, evergreen_added_at TIMESTAMPTZ,
      UNIQUE (email, sequence))`;
    await q`CREATE TABLE IF NOT EXISTS mgp_popup_events (
      id BIGSERIAL PRIMARY KEY, popup TEXT NOT NULL, event TEXT NOT NULL, path TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`;
    await q`ALTER TABLE mgp_guide_leads ADD COLUMN IF NOT EXISTS state TEXT`;
    await q`ALTER TABLE mgp_guide_leads ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ`;
    await q`CREATE INDEX IF NOT EXISTS mgp_popup_events_popup_idx ON mgp_popup_events (popup, event, created_at)`;
  })().catch((e) => { ready = null; throw e; });
  return ready;
}

// ---- popup events ---------------------------------------------------------------------------------------
export const POPUP_EVENTS = ["shown", "signup", "closed"] as const;
export type PopupEvent = (typeof POPUP_EVENTS)[number];
export async function recordPopupEvent(popup: string, event: PopupEvent, path: string | null) {
  await ensureGuideTables();
  await sql()`INSERT INTO mgp_popup_events (popup, event, path) VALUES (${popup.slice(0, 60)}, ${event}, ${path ? path.slice(0, 200) : null})`;
}

// ---- sending --------------------------------------------------------------------------------------------
/** key names the email ("mgp-guide:<step>"): Neil is BCC'd on the first send of each step each day (daily-bcc). */
export type GuideMail = { from: string; to: string; bcc?: string; replyTo: string; subject: string; html: string; key?: string };
export type GuideSender = (m: GuideMail) => Promise<void>;

/** Resend, like the other MyGuestPlayers emails. Dry run (BEST_FIT_DRY_RUN=1, not production) only emails Neil. */
export const resendSender: GuideSender = async (m) => {
  if (dryRun() && m.to.toLowerCase() !== NEIL) { console.log(`[mgp-guide] dry run: not emailing ${m.to}`); return; }
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY missing");
  const { Resend } = await import("resend");
  const { error } = await sendWithDailyBcc(new Resend(key), m.key ?? "mgp-guide:" + m.subject, { from: m.from, to: m.to, ...(m.bcc ? { bcc: m.bcc } : {}), replyTo: m.replyTo, subject: m.subject, html: m.html });
  if (error) throw new Error(`guide email failed: ${error.message}`);
};

export const guideUnsubscribeUrl = (id: string) => `${MGP_SITE}/api/mgp-guide/unsubscribe?t=${encodeURIComponent(signToken("g", id))}`;

/** The finished message for one row and step (exported for the samples script). */
export function buildGuideMail(row: Pick<GuideLead, "id" | "email" | "first_name"> & { state?: string | null; origin?: string; ret?: string }, step: number, def: GuideDef = GUEST_GUIDE): GuideMail {
  // Find Your Club email 1: its "Download My Free Guide" button is the signed confirm link (Neil 2026-12-25: getting
  // the book confirms the address and unlocks club + team search). Same host they signed up on; the cron's retries use
  // myguestplayers.com.
  const unlockUrl = def.id === "find-your-club" && step === 1
    ? wallConfirmUrl(row.origin ?? MGP_SITE, row.id, new URL(clubGuidePdfUrl(row.state)).pathname)
    : undefined;
  // Pro/rel ebook: every book link carries this subscriber's signed access token (prorel/access.ts), made at send time.
  const accessToken = def.id === "pro-rel" ? prorelAccessToken(row.id, row.email) : undefined;
  const { subject, html } = def.render(step, { first: row.first_name, unsubscribeUrl: guideUnsubscribeUrl(row.id), state: row.state ?? null, unlockUrl, accessToken });
  // Neil's BCC is added at send time by daily-bcc: the first send of each guide step per New York day.
  return { from: def.from, to: row.email, replyTo: def.replyTo, subject, html, key: `${def.bccKeyPrefix}:${step}` };
}

/** Claims the step before sending, so two runs can't send it twice. */
async function claim(id: string, from: number, step: number, last: boolean): Promise<boolean> {
  const rows = await sql()`UPDATE mgp_guide_leads SET step = ${step}, sent_at = NOW(),
      done_at = CASE WHEN ${last}::boolean THEN NOW() ELSE done_at END,
      evergreen_status = CASE WHEN ${last}::boolean THEN 'evergreen_pending' ELSE evergreen_status END
    WHERE id = ${id} AND step = ${from} AND unsubscribed_at IS NULL AND stopped_at IS NULL RETURNING id`;
  return rows.length > 0;
}
async function release(id: string, from: number, step: number, prevSentAt: string | null) {
  await sql()`UPDATE mgp_guide_leads SET step = ${from}, sent_at = ${prevSentAt}, done_at = NULL,
      evergreen_status = CASE WHEN evergreen_status = 'evergreen_pending' THEN NULL ELSE evergreen_status END
    WHERE id = ${id} AND step = ${step}`;
}

/** Anyone who unsubscribed from the other MyGuestPlayers emails is not emailed here either. */
async function optedOutElsewhere(email: string): Promise<boolean> {
  try {
    const r = await sql()`SELECT 1 FROM best_fit_requests WHERE lower(email) = ${email} AND unsubscribed_at IS NOT NULL
      UNION ALL SELECT 1 FROM snm_mgp_followups WHERE email = ${email} AND unsubscribed_at IS NOT NULL LIMIT 1`;
    return r.length > 0;
  } catch { return false; /* a table missing: nothing to opt out of */ }
}

/** True while the address is part-way through another series: another guide, the SNM/MGP follow-ups or the best-fit
 *  follow-ups (not unsubscribed, not stopped, not yet handed to Evergreen, started in the last 45 days). */
export async function inOtherSequence(email: string, sequence: string): Promise<boolean> {
  try {
    const r = await sql()`SELECT 1 FROM mgp_guide_leads WHERE email = ${email} AND sequence <> ${sequence}
        AND unsubscribed_at IS NULL AND stopped_at IS NULL AND evergreen_added_at IS NULL AND started_at > NOW() - INTERVAL '45 days'
      UNION ALL SELECT 1 FROM snm_mgp_followups WHERE email = ${email}
        AND unsubscribed_at IS NULL AND stopped_at IS NULL AND evergreen_added_at IS NULL AND started_at > NOW() - INTERVAL '45 days'
      UNION ALL SELECT 1 FROM best_fit_requests WHERE lower(email) = ${email} AND list_sent_at > NOW() - INTERVAL '45 days'
        AND unsubscribed_at IS NULL AND evergreen_added_at IS NULL
      LIMIT 1`;
    return r.length > 0;
  } catch { return false; /* a table or column missing: no other series to wait for */ }
}

const IN_OTHER_SEQUENCE = "in_other_sequence";

export async function sendGuideStep(row: GuideLead, step: number, lastStep: number, sender: GuideSender = resendSender, def: GuideDef = guideBySequence(row.sequence) ?? GUEST_GUIDE): Promise<"sent" | "skipped"> {
  if (await optedOutElsewhere(row.email)) {
    await sql()`UPDATE mgp_guide_leads SET stopped_at = COALESCE(stopped_at, NOW()) WHERE id = ${row.id}`;
    return "skipped";
  }
  if (!(await claim(row.id, row.step, step, step >= lastStep))) return "skipped";
  try {
    await sender(buildGuideMail(row, step, def));
    if (step === 1 && row.evergreen_status === IN_OTHER_SEQUENCE) {
      // Already in another series: the PDF only. That series brings them to Evergreen.
      await sql()`UPDATE mgp_guide_leads SET stopped_at = COALESCE(stopped_at, NOW()) WHERE id = ${row.id}`;
    }
    return "sent";
  } catch (err) {
    await release(row.id, row.step, step, row.sent_at);
    throw err;
  }
}

/** Email 4 after the January 31, 2027 deadline: move past it without sending (email 5 follows on its day). */
export async function skipGuideStep(row: GuideLead, step: number, reason: string) {
  const rows = await sql()`UPDATE mgp_guide_leads SET step = ${step},
      skipped_steps = CASE WHEN skipped_steps IS NULL OR skipped_steps = '' THEN ${String(step)} ELSE skipped_steps || ',' || ${String(step)} END
    WHERE id = ${row.id} AND step = ${row.step} RETURNING id`;
  if (rows.length) console.log(`[mgp-guide] skipped email ${step} for lead ${row.id}: ${reason}`);
  return rows.length > 0;
}

// ---- enrollment -----------------------------------------------------------------------------------------
/** Saves the lead once per address per guide (later sign-ups are ignored) and sends email 1 at once.
 *  Returns "new" (enrolled; email 1 sent or queued for the cron to retry) or "existing". */
export async function enrollGuideLead(
  input: { email: string; first: string; page: string | null; source: string; ipHash: string; state?: string | null; origin?: string; ret?: string },
  sender: GuideSender = resendSender,
  def: GuideDef = GUEST_GUIDE,
): Promise<"new" | "existing"> {
  await ensureGuideTables();
  const email = guideEmailKey(input.email);
  const rows = await sql()`INSERT INTO mgp_guide_leads (id, email, first_name, sequence, source, page, ip_hash, state)
    VALUES (${randomUUID()}, ${email}, ${guideFirstName(input.first)}, ${def.sequence}, ${input.source}, ${input.page}, ${input.ipHash}, ${input.state ?? null})
    ON CONFLICT (email, sequence) DO NOTHING
    RETURNING id, email, first_name, sequence, source, page, state, started_at, step, sent_at, skipped_steps, unsubscribed_at, stopped_at, done_at, evergreen_added_at, evergreen_status`;
  const row = rows[0] as GuideLead | undefined;
  if (!row) return "existing";
  if (def.dedupeOtherSequences && (await inOtherSequence(email, def.sequence))) {
    // Marked now; the row stops right after email 1 goes (here, or the cron's retry), in sendGuideStep.
    await sql()`UPDATE mgp_guide_leads SET evergreen_status = ${IN_OTHER_SEQUENCE} WHERE id = ${row.id}`;
    row.evergreen_status = IN_OTHER_SEQUENCE;
  }
  try {
    await sendGuideStep(input.origin ? Object.assign(row, { origin: input.origin, ret: input.ret }) : row, 1, def.lastStep, sender, def);
  } catch (err) {
    // The lead is saved; the cron retries email 1 for 3 days.
    console.error("[mgp-guide] email 1 failed:", (err as Error).message);
  }
  return "new";
}

// ---- cron -----------------------------------------------------------------------------------------------
/** Everyone still in the guide's sequence, or done and waiting for the Evergreen hand-off. */
export async function guideCandidates(def: GuideDef = GUEST_GUIDE): Promise<GuideLead[]> {
  await ensureGuideTables();
  const rows = await sql()`SELECT id, email, first_name, sequence, source, page, state, started_at, step, sent_at, skipped_steps,
      unsubscribed_at, stopped_at, done_at, evergreen_added_at, evergreen_status
    FROM mgp_guide_leads
    WHERE sequence = ${def.sequence} AND unsubscribed_at IS NULL AND stopped_at IS NULL
      AND (done_at IS NULL OR evergreen_added_at IS NULL)
    ORDER BY started_at`;
  return rows as GuideLead[];
}

/** Joins the AST Evergreen newsletter (AST-back /newsletters/signup, same as the best-fit and SNM/MGP series).
 *  Anyone already added by those series is just marked. */
export async function addGuideLeadToEvergreen(row: GuideLead, fetchImpl: typeof fetch = fetch, def: GuideDef = guideBySequence(row.sequence) ?? GUEST_GUIDE): Promise<"added" | "already"> {
  let already = false;
  try {
    const r = await sql()`SELECT 1 FROM best_fit_requests WHERE lower(email) = ${row.email} AND evergreen_added_at IS NOT NULL
      UNION ALL SELECT 1 FROM snm_mgp_followups WHERE email = ${row.email} AND evergreen_added_at IS NOT NULL LIMIT 1`;
    already = r.length > 0;
  } catch { /* tables missing */ }
  if (!already) {
    const res = await fetchImpl(EVERGREEN_SIGNUP_URL, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: row.email, firstName: row.first_name || undefined, sequence: "evergreen", source: def.evergreenSource, landingPage: "myguestplayers.com" }),
    });
    if (!res.ok) throw new Error(`evergreen signup ${res.status}`);
  }
  await sql()`UPDATE mgp_guide_leads SET evergreen_added_at = NOW(), evergreen_status = ${already ? "evergreen_already" : "evergreen_added"}
    WHERE id = ${row.id} AND evergreen_added_at IS NULL`;
  return already ? "already" : "added";
}

/** Returns the lead's guide (for the confirmation message), or null when the row isn't found. */
export async function unsubscribeGuideLead(id: string): Promise<GuideDef | null> {
  await ensureGuideTables();
  const rows = await sql()`UPDATE mgp_guide_leads SET unsubscribed_at = COALESCE(unsubscribed_at, NOW()) WHERE id = ${id} RETURNING sequence`;
  return rows.length ? guideBySequence(rows[0].sequence) : null;
}


// ---- club search sign-up wall (club/wall.ts) ----------------------------------------------------------------
/** The lead's id for this address in this guide (after enrollGuideLead, new or existing). */
export async function guideLeadId(email: string, def: GuideDef): Promise<string | null> {
  await ensureGuideTables();
  const rows = await sql()`SELECT id FROM mgp_guide_leads WHERE email = ${guideEmailKey(email)} AND sequence = ${def.sequence} LIMIT 1`;
  return rows.length ? String(rows[0].id) : null;
}

/** Marks the lead's email confirmed (first click wins). False when the row isn't found. */
export async function confirmGuideLead(id: string): Promise<boolean> {
  await ensureGuideTables();
  const rows = await sql()`UPDATE mgp_guide_leads SET confirmed_at = COALESCE(confirmed_at, NOW()) WHERE id = ${id} RETURNING id`;
  return rows.length > 0;
}
