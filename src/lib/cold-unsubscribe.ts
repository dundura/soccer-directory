// Unsubscribe for the club cold outreach emails (Neil approved 2026-12-25: few go out, but every one carries a link).
// Server only. The link is signed (best-fit token kind "x", the lower-cased address, no expiry) and points at
// /api/cold/unsubscribe on Soccer Near Me. One row per address in cold_unsubscribes (created on first use).
// Both cold senders (cron/cold-drip and focus/cold/send) skip anyone in it, and anyone who already unsubscribed
// from the other MyGuestPlayers / Soccer Near Me emails.
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { signToken, verifyToken } from "@/lib/best-fit/token";
import { COLD_UNSUBSCRIBE_PAGE } from "@/lib/e17-emails/emails";
import { REPLY_TO } from "@/lib/cold-emails";

type Sql = NeonQueryFunction<false, false>;
let _sql: Sql | null = null;
const db = () => (_sql ??= neon(process.env.DATABASE_URL!));

export const coldEmailKey = (email: string) => String(email ?? "").trim().toLowerCase();

/** The signed Unsubscribe link for one address. */
export const coldUnsubscribeUrl = (email: string) =>
  `${COLD_UNSUBSCRIBE_PAGE}?t=${encodeURIComponent(signToken("x", coldEmailKey(email)))}`;

/** The address in a cold unsubscribe link, or null for a bad/forged one. */
export function coldUnsubscribeEmail(token: string | null | undefined): string | null {
  const id = verifyToken("x", token);
  return id && id !== "expired" && id.includes("@") ? id : null;
}

/** List-Unsubscribe headers (RFC 2369 + RFC 8058 one-click) for Resend's `headers`. */
export const coldUnsubscribeHeaders = (email: string): Record<string, string> => ({
  "List-Unsubscribe": `<${coldUnsubscribeUrl(email)}>, <mailto:${REPLY_TO}?subject=unsubscribe>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
});

async function ensureTable(sql: Sql) {
  await sql`CREATE TABLE IF NOT EXISTS cold_unsubscribes (
    email TEXT PRIMARY KEY,
    unsubscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
}

/** Records the opt-out (idempotent). */
export async function unsubscribeCold(email: string, sql: Sql = db()) {
  const e = coldEmailKey(email);
  if (!e) return;
  await ensureTable(sql);
  await sql`INSERT INTO cold_unsubscribes (email) VALUES (${e}) ON CONFLICT (email) DO NOTHING`;
}

// The other MGP/SNM lists: an opt-out from any of them also stops the cold emails. A missing table is skipped.
const OTHER_OPT_OUTS = [
  (sql: Sql, e: string) => sql`SELECT 1 FROM best_fit_requests WHERE lower(email) = ${e} AND unsubscribed_at IS NOT NULL LIMIT 1`,
  (sql: Sql, e: string) => sql`SELECT 1 FROM snm_mgp_followups WHERE lower(email) = ${e} AND unsubscribed_at IS NOT NULL LIMIT 1`,
  (sql: Sql, e: string) => sql`SELECT 1 FROM mgp_guide_leads WHERE lower(email) = ${e} AND unsubscribed_at IS NOT NULL LIMIT 1`,
  (sql: Sql, e: string) => sql`SELECT 1 FROM mgp_alert_subscriptions WHERE lower(email) = ${e} AND unsubscribed_at IS NOT NULL LIMIT 1`,
  (sql: Sql, e: string) => sql`SELECT 1 FROM mgp_listing_follows WHERE lower(email) = ${e} AND unsubscribed_at IS NOT NULL LIMIT 1`,
];

/** True when no cold email may go to this address. */
export async function isColdUnsubscribed(email: string, sql: Sql = db()): Promise<boolean> {
  const e = coldEmailKey(email);
  if (!e) return true;
  await ensureTable(sql);
  const own = (await sql`SELECT 1 FROM cold_unsubscribes WHERE email = ${e} LIMIT 1`) as unknown[];
  if (own.length) return true;
  for (const q of OTHER_OPT_OUTS) {
    try {
      if (((await q(sql, e)) as unknown[]).length) return true;
    } catch { /* table not created yet: nothing to opt out of */ }
  }
  return false;
}
