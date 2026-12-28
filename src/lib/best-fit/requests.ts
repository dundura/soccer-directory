// "Find my best fit" email requests (server only): save, rate-limit, confirm (double opt-in), send.
// Table: best_fit_requests (migrations/create_best_fit_requests.sql), created on first use by
// ensureBestFitTable() (same pattern as email_leads). The email itself also goes to email_leads
// (source "best-fit"), next to the club search leads.
//
// Local testing: BEST_FIT_DRY_RUN=1 (ignored in production) keeps requests in memory instead of the
// database and only ever emails neil@anytime-soccer.com.
import { neon } from "@neondatabase/serverless";
import { createHash, randomUUID } from "crypto";
import { MigrationPendingError, isMissingSchema } from "@/lib/mgp-engagement";
import { BF_SITE } from "./emails";
import { bfConfirmHtml, bfListHtml, bfReminderHtml } from "@/lib/e17-emails/emails";
import { GUIDES, answersQuery, travelOf, uAge, type Answers, type Match } from "./shared";
import { signToken } from "./token";
import { suggestEmail } from "./email-typo";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

const FROM = "MyGuestPlayers <notifications@soccer-near-me.com>";
const NEIL = "neil@anytime-soccer.com";
const dryRun = () => process.env.BEST_FIT_DRY_RUN === "1" && process.env.NODE_ENV !== "production";
const sql = () => neon(process.env.DATABASE_URL!);

export type BfRequest = {
  id: string; email: string; first_name: string; guide: string; from_slug: string | null;
  answers: Answers; matches: Match[]; notes: string[];
  confirm_sends: number; last_confirm_sent_at: string; confirmed_at: string | null; list_sent_at: string | null; created_at: string;
};

// Dev-only in-memory store (survives hot reloads).
const mem = ((globalThis as unknown as { __bf?: Map<string, BfRequest> }).__bf ??= new Map<string, BfRequest>());

export const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
export function validEmail(e: string): boolean {
  return e.length <= 254 && EMAIL_RE.test(e) && /\.[A-Za-z]{2,}$/.test(e) && !suggestEmail(e);
}
export function ipHash(ip: string): string {
  return createHash("sha256").update(`bf:${process.env.BEST_FIT_SECRET || process.env.AUTH_SECRET || ""}:${ip}`).digest("hex").slice(0, 32);
}

// Best-effort per-instance limiter on top of the database counts.
const hits = new Map<string, number[]>();
export function burstLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}

let tableReady: Promise<void> | null = null;
/** Creates best_fit_requests if it doesn't exist yet (idempotent; once per server instance). */
export function ensureBestFitTable(): Promise<void> {
  if (dryRun()) return Promise.resolve();
  tableReady ??= (async () => {
    const q = sql();
    await q`CREATE TABLE IF NOT EXISTS best_fit_requests (
      id TEXT PRIMARY KEY, email TEXT NOT NULL, first_name TEXT NOT NULL DEFAULT '', guide TEXT NOT NULL, from_slug TEXT,
      answers JSONB NOT NULL, matches JSONB NOT NULL, notes JSONB NOT NULL DEFAULT '[]', ip_hash TEXT,
      confirm_sends INTEGER NOT NULL DEFAULT 1, last_confirm_sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      confirmed_at TIMESTAMPTZ, list_sent_at TIMESTAMPTZ, unsubscribed_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`;
    await q`CREATE INDEX IF NOT EXISTS best_fit_requests_email_idx ON best_fit_requests (email, created_at DESC)`;
    await q`CREATE INDEX IF NOT EXISTS best_fit_requests_ip_idx ON best_fit_requests (ip_hash, created_at DESC)`;
  })().catch((err) => { tableReady = null; throw err; });
  return tableReady;
}

/** Too many requests from this email (3 a day) or this address (10 an hour)? */
export async function overLimit(email: string, ip: string): Promise<boolean> {
  if (dryRun()) return false;
  await ensureBestFitTable();
  try {
    const rows = await sql()`SELECT
      (SELECT COUNT(*) FROM best_fit_requests WHERE email = ${email} AND created_at > NOW() - INTERVAL '1 day')::int AS by_email,
      (SELECT COUNT(*) FROM best_fit_requests WHERE ip_hash = ${ip} AND created_at > NOW() - INTERVAL '1 hour')::int AS by_ip`;
    return rows[0].by_email >= 3 || rows[0].by_ip >= 10;
  } catch (err) {
    if (isMissingSchema(err)) throw new MigrationPendingError();
    throw err;
  }
}

export async function saveRequest(r: Omit<BfRequest, "id" | "confirm_sends" | "last_confirm_sent_at" | "confirmed_at" | "list_sent_at" | "created_at">, ip: string): Promise<BfRequest> {
  const id = randomUUID();
  const now = new Date().toISOString();
  const row: BfRequest = { ...r, id, confirm_sends: 1, last_confirm_sent_at: now, confirmed_at: null, list_sent_at: null, created_at: now };
  if (dryRun()) { mem.set(id, row); return row; }
  try {
    await sql()`INSERT INTO best_fit_requests (id, email, first_name, guide, from_slug, answers, matches, notes, ip_hash)
      VALUES (${id}, ${r.email}, ${r.first_name}, ${r.guide}, ${r.from_slug}, ${JSON.stringify(r.answers)}::jsonb, ${JSON.stringify(r.matches)}::jsonb, ${JSON.stringify(r.notes)}::jsonb, ${ip})`;
  } catch (err) {
    if (isMissingSchema(err)) throw new MigrationPendingError();
    throw err;
  }
  return row;
}

export async function getRequest(id: string): Promise<BfRequest | null> {
  if (dryRun()) return mem.get(id) ?? null;
  try {
    const rows = await sql()`SELECT * FROM best_fit_requests WHERE id = ${id} LIMIT 1`;
    return (rows[0] as BfRequest | undefined) ?? null;
  } catch (err) {
    if (isMissingSchema(err)) return null;
    throw err;
  }
}

/** Resend the confirm email: at most 3 sends per request, one a minute. */
export async function claimResend(id: string): Promise<BfRequest | "wait" | null> {
  if (dryRun()) {
    const r = mem.get(id);
    if (!r || r.confirmed_at) return null;
    if (r.confirm_sends >= 3 || Date.now() - Date.parse(r.last_confirm_sent_at) < 60_000) return "wait";
    r.confirm_sends++; r.last_confirm_sent_at = new Date().toISOString();
    return r;
  }
  const rows = await sql()`UPDATE best_fit_requests SET confirm_sends = confirm_sends + 1, last_confirm_sent_at = NOW()
    WHERE id = ${id} AND confirmed_at IS NULL AND confirm_sends < 3 AND last_confirm_sent_at < NOW() - INTERVAL '60 seconds' RETURNING *`;
  if (rows[0]) return rows[0] as BfRequest;
  return (await getRequest(id)) ? "wait" : null;
}

/** Marks the request confirmed. Returns the row and whether this call confirmed it (send the list once). */
export async function confirmRequest(id: string): Promise<{ row: BfRequest; first: boolean } | null> {
  if (dryRun()) {
    const r = mem.get(id);
    if (!r) return null;
    const first = !r.confirmed_at;
    if (first) r.confirmed_at = new Date().toISOString();
    return { row: r, first };
  }
  const rows = await sql()`UPDATE best_fit_requests SET confirmed_at = NOW() WHERE id = ${id} AND confirmed_at IS NULL RETURNING *`;
  if (rows[0]) return { row: rows[0] as BfRequest, first: true };
  const row = await getRequest(id);
  return row ? { row, first: false } : null;
}

export async function markListSent(id: string) {
  if (dryRun()) { const r = mem.get(id); if (r) r.list_sent_at = new Date().toISOString(); return; }
  await sql()`UPDATE best_fit_requests SET list_sent_at = NOW() WHERE id = ${id}`;
}

export async function unsubscribe(id: string) {
  if (dryRun()) return;
  await sql()`UPDATE best_fit_requests SET unsubscribed_at = COALESCE(unsubscribed_at, NOW()) WHERE id = ${id}`;
}

type Attachment = { filename: string; content: Buffer; contentType?: string; contentId?: string };

/** Sends one best-fit email. fromName overrides "MyGuestPlayers" as the sender name (the address stays the same).
 *  emailKey names the email (template / step, never the person): Neil gets a BCC of the first one each day
 *  (daily-bcc, Neil 2026-12-25). */
export async function send(to: string, subject: string, html: string, attachments?: Attachment[], fromName?: string, emailKey = "best-fit:" + subject) {
  if (dryRun() && to.toLowerCase() !== NEIL) { console.log(`[best-fit] dry run: not emailing ${to}`); return; }
  const key = process.env.RESEND_API_KEY;
  if (!key) { console.log("[best-fit] RESEND_API_KEY missing; email not sent"); return; }
  const { Resend } = await import("resend");
  const { error } = await sendWithDailyBcc(new Resend(key), emailKey, { from: fromName ? `${fromName} <notifications@soccer-near-me.com>` : FROM, to, replyTo: NEIL, subject, html, ...(attachments?.length ? { attachments } : {}) });
  if (error) throw new Error(`best-fit email failed: ${error.message}`);
}

/** Unconfirmed requests whose confirm email went out 20h to 6 days ago and got no reminder yet.
 *  One per email address (the newest request), so someone who asked twice gets one reminder. */
export async function dueReminders(): Promise<BfRequest[]> {
  if (dryRun()) return [];
  const q = sql();
  await q`ALTER TABLE best_fit_requests ADD COLUMN IF NOT EXISTS reminder_sent_at TIMESTAMPTZ`;
  const rows = await q`SELECT DISTINCT ON (lower(email)) * FROM best_fit_requests r
    WHERE confirmed_at IS NULL AND unsubscribed_at IS NULL AND reminder_sent_at IS NULL
      AND last_confirm_sent_at < NOW() - INTERVAL '20 hours' AND created_at > NOW() - INTERVAL '6 days'
      AND NOT EXISTS (SELECT 1 FROM best_fit_requests o WHERE lower(o.email) = lower(r.email)
        AND (o.confirmed_at IS NOT NULL OR o.unsubscribed_at IS NOT NULL OR o.reminder_sent_at IS NOT NULL))
    ORDER BY lower(email), created_at DESC`;
  return rows as BfRequest[];
}

/** Marks every request from this address as reminded, so no second reminder goes out. */
export async function markReminded(email: string) {
  if (dryRun()) return;
  await sql()`UPDATE best_fit_requests SET reminder_sent_at = NOW() WHERE lower(email) = lower(${email}) AND reminder_sent_at IS NULL`;
}

export async function sendConfirmReminder(r: BfRequest) {
  await send(r.email, "Your list is waiting", bfReminderHtml({ first: r.first_name, noun: nounOf(r.guide), count: r.matches?.length ?? 0, confirmUrl: confirmUrl(r.id) }), undefined, undefined, "best-fit-reminder");
}

export const confirmUrl = (id: string) => `${BF_SITE}/best-fit/confirm?t=${encodeURIComponent(signToken("c", id))}`;

export async function sendConfirm(r: BfRequest) {
  if (dryRun()) console.log(`[best-fit] dry run confirm link: ${confirmUrl(r.id)}`);
  await send(r.email, "Confirm your email to get your list", bfConfirmHtml({ first: r.first_name, noun: nounOf(r.guide), count: r.matches?.length ?? 0, confirmUrl: confirmUrl(r.id) }), undefined, undefined, "best-fit-confirm");
}

export function answersLine(a: Answers, guide: string): string {
  const ui = GUIDES[guide];
  if (!ui) return a.loc;
  const label = (q: { opts: { v: string; label: string }[] } | null | undefined, v?: string) => (v ? q?.opts.find((o) => o.v === v)?.label : undefined);
  const who = ui.fixedG ? "" : a.g === "both" ? "Boys and girls" : a.g === "girls" ? ui.gender?.girls ?? "Girls" : ui.gender?.boys ?? "Boys";
  const age = !a.by ? "" : ui.age?.kind === "grad" ? `class of ${a.by}` : `born ${a.by} (U${uAge(a.by)})`;
  const first = [who, age].filter(Boolean).join(", ");
  const lvl = a.lvl === "any" ? (ui.key === "world" ? "Anywhere" : "Any level") : label(ui.level, a.lvl);
  const tr = a.tr === "any" && ui.key === "world" ? "" : label(travelOf(ui), a.tr)?.toLowerCase();
  return [first.charAt(0).toUpperCase() + first.slice(1), a.loc, label(ui.wh, a.wh), lvl, label(ui.pr, a.pr), tr].filter(Boolean).join(" · ");
}

/** The list email's second tile (E17): "U10" over "Boys born in 2016"; college guides show the grad year. */
export function listAgeTile(a: Answers, guide: string): { num: string; label: string } | null {
  const ui = GUIDES[guide];
  if (!a.by) return null;
  const g = ui?.fixedG ?? a.g;
  const who = g === "both" ? "Boys and girls" : g === "girls" ? "Girls" : "Boys";
  return ui?.age?.kind === "grad" ? { num: String(a.by), label: `${who} · class of ${a.by}` } : { num: `U${uAge(a.by)}`, label: `${who} born in ${a.by}` };
}

export const listUrl = (id: string) => `${BF_SITE}/best-fit/list?t=${encodeURIComponent(signToken("v", id))}`;

const nounOf = (guide: string) => GUIDES[guide]?.noun ?? "clubs";
export const changeUrl = (r: Pick<BfRequest, "guide" | "answers" | "from_slug">) => `${BF_SITE}/best-fit?${answersQuery(r.guide, r.answers, r.from_slug ?? undefined)}`;
export const unsubscribeUrl = (id: string) => `${BF_SITE}/api/best-fit/unsubscribe?t=${encodeURIComponent(signToken("u", id))}`;
export const listSubject = (r: Pick<BfRequest, "first_name" | "guide" | "matches">) => {
  const n = r.matches.length;
  const noun = n === 1 ? nounOf(r.guide).replace(/ies$/, "y").replace(/s$/, "") : nounOf(r.guide);
  return `${r.first_name ? `${r.first_name}, your` : "Your"} ${n} best-fit ${noun} ${n === 1 ? "is" : "are"} ready`;
};

/** Email 2 (E17 design, Neil 2026-12-25): no clubs in the email, one button to the saved list on the site, the
 *  same list attached as a PDF. If the PDF fails the email still goes, without it (and without the PDF line). */
export async function buildListEmail(r: BfRequest) {
  const line = answersLine(r.answers, r.guide);
  let pdf: Buffer | null = null;
  try {
    const { listPdfHtml, renderListPdf } = await import("./list-pdf");
    pdf = await renderListPdf(await listPdfHtml({ guide: r.guide, matches: r.matches, answersLine: line, listUrl: listUrl(r.id) }));
  } catch (e) { console.error("[best-fit] list PDF failed; sending without it", e); }
  const html = bfListHtml({
    subject: listSubject(r), first: r.first_name, noun: nounOf(r.guide), count: r.matches.length, loc: r.answers.loc ?? "",
    allLevels: r.answers.lvl === "any", pdfAttached: !!pdf, age: listAgeTile(r.answers, r.guide),
    listUrl: listUrl(r.id), changeUrl: changeUrl(r), unsubscribeUrl: unsubscribeUrl(r.id),
    hbcu: r.guide === "hbcu",
  });
  const attachments: Attachment[] = pdf ? [{ filename: `Best-Fit-${nounOf(r.guide).charAt(0).toUpperCase()}${nounOf(r.guide).slice(1)}.pdf`, content: pdf, contentType: "application/pdf" }] : [];
  return { subject: listSubject(r), html, attachments, pdf };
}

export async function sendList(r: BfRequest) {
  const { subject, html, attachments } = await buildListEmail(r);
  await send(r.email, subject, html, attachments, undefined, "best-fit-list");
}
