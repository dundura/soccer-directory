// MyGuestPlayers guide sign-ups (popup "Get the free guide"): lead storage, the 7 emails, unsubscribe,
// the Evergreen hand-off and popup events (shown / signed up) so sign-ups per popup can be compared.
//
// Tables (created on first use, nullable columns, nothing destructive):
//   mgp_guide_leads   one row per address per sequence (UNIQUE email + sequence: no duplicate enrollments)
//   mgp_popup_events  popup, event ("shown" | "signup" | "closed"), page path, time
// Email 1 goes from the sign-up route; /api/cron/mgp-guide-sequence sends the rest daily.
import { neon } from "@neondatabase/serverless";
import { randomUUID } from "crypto";
import { EVERGREEN_SIGNUP_URL } from "@/lib/best-fit/followups";
import { signToken } from "@/lib/best-fit/token";
import { GUIDE_FROM, GUIDE_REPLY_TO, guideEmailHtml } from "./emails";
import { sendWithDailyBcc } from "@/lib/daily-bcc";
import { GUIDE_LAST_STEP, GUIDE_SEQUENCE, guideEmailKey, guideFirstName, type GuideRow } from "./sequence";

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
  started_at: string; step: number; sent_at: string | null; skipped_steps: string | null;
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
export function buildGuideMail(row: Pick<GuideLead, "id" | "email" | "first_name">, step: number): GuideMail {
  const { subject, html } = guideEmailHtml(step, { first: row.first_name, unsubscribeUrl: guideUnsubscribeUrl(row.id) });
  return { from: GUIDE_FROM, to: row.email, replyTo: GUIDE_REPLY_TO, subject, html, key: `mgp-guide:${step}` };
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

export async function sendGuideStep(row: GuideLead, step: number, lastStep: number, sender: GuideSender = resendSender): Promise<"sent" | "skipped"> {
  if (await optedOutElsewhere(row.email)) {
    await sql()`UPDATE mgp_guide_leads SET stopped_at = COALESCE(stopped_at, NOW()) WHERE id = ${row.id}`;
    return "skipped";
  }
  if (!(await claim(row.id, row.step, step, step >= lastStep))) return "skipped";
  try {
    await sender(buildGuideMail(row, step));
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
/** Saves the lead once per address (later sign-ups are ignored) and sends email 1 at once.
 *  Returns "new" (enrolled; email 1 sent or queued for the cron to retry) or "existing". */
export async function enrollGuideLead(input: { email: string; first: string; page: string | null; source: string; ipHash: string }, sender: GuideSender = resendSender): Promise<"new" | "existing"> {
  await ensureGuideTables();
  const email = guideEmailKey(input.email);
  const rows = await sql()`INSERT INTO mgp_guide_leads (id, email, first_name, sequence, source, page, ip_hash)
    VALUES (${randomUUID()}, ${email}, ${guideFirstName(input.first)}, ${GUIDE_SEQUENCE}, ${input.source}, ${input.page}, ${input.ipHash})
    ON CONFLICT (email, sequence) DO NOTHING
    RETURNING id, email, first_name, sequence, source, page, started_at, step, sent_at, skipped_steps, unsubscribed_at, stopped_at, done_at, evergreen_added_at`;
  const row = rows[0] as GuideLead | undefined;
  if (!row) return "existing";
  try {
    await sendGuideStep(row, 1, GUIDE_LAST_STEP, sender);
  } catch (err) {
    // The lead is saved; the cron retries email 1 for 3 days.
    console.error("[mgp-guide] email 1 failed:", (err as Error).message);
  }
  return "new";
}

// ---- cron -----------------------------------------------------------------------------------------------
/** Everyone still in the sequence, or done and waiting for the Evergreen hand-off. */
export async function guideCandidates(): Promise<GuideLead[]> {
  await ensureGuideTables();
  const rows = await sql()`SELECT id, email, first_name, sequence, source, page, started_at, step, sent_at, skipped_steps,
      unsubscribed_at, stopped_at, done_at, evergreen_added_at
    FROM mgp_guide_leads
    WHERE sequence = ${GUIDE_SEQUENCE} AND unsubscribed_at IS NULL AND stopped_at IS NULL
      AND (done_at IS NULL OR evergreen_added_at IS NULL)
    ORDER BY started_at`;
  return rows as GuideLead[];
}

/** Joins the AST Evergreen newsletter (AST-back /newsletters/signup, same as the best-fit and SNM/MGP series).
 *  Anyone already added by those series is just marked. */
export async function addGuideLeadToEvergreen(row: GuideLead, fetchImpl: typeof fetch = fetch): Promise<"added" | "already"> {
  let already = false;
  try {
    const r = await sql()`SELECT 1 FROM best_fit_requests WHERE lower(email) = ${row.email} AND evergreen_added_at IS NOT NULL
      UNION ALL SELECT 1 FROM snm_mgp_followups WHERE email = ${row.email} AND evergreen_added_at IS NOT NULL LIMIT 1`;
    already = r.length > 0;
  } catch { /* tables missing */ }
  if (!already) {
    const res = await fetchImpl(EVERGREEN_SIGNUP_URL, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: row.email, firstName: row.first_name || undefined, sequence: "evergreen", source: "mgp-guest-play-guide", landingPage: "myguestplayers.com" }),
    });
    if (!res.ok) throw new Error(`evergreen signup ${res.status}`);
  }
  await sql()`UPDATE mgp_guide_leads SET evergreen_added_at = NOW(), evergreen_status = ${already ? "evergreen_already" : "evergreen_added"}
    WHERE id = ${row.id} AND evergreen_added_at IS NULL`;
  return already ? "already" : "added";
}

export async function unsubscribeGuideLead(id: string) {
  await ensureGuideTables();
  await sql()`UPDATE mgp_guide_leads SET unsubscribed_at = COALESCE(unsubscribed_at, NOW()) WHERE id = ${id}`;
}
