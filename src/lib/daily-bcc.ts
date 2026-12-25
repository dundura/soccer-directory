// Neil's review copy of every automatic email (Neil 2026-12-25): "bcc me on at least one of the emails in the
// sequences a day so that i can review... i don't need to get multiple same emails... just want to make sure i
// bcc all emails at some point for review."
//
// So every send on MyGuestPlayers / Soccer Near Me goes through sendWithDailyBcc with a key naming the email
// (one key per template / sequence step, never per recipient). The first send of each key per New York day carries
// Neil's BCC; the rest of that day's sends of it do not. An email addressed to Neil gets no BCC on top.
//
// The record is one tiny Neon table, daily_bcc_log (email_key, day), claimed with INSERT ... ON CONFLICT DO NOTHING
// RETURNING, so parallel lambdas and redeploys can't each hand out the day's copy. A per-instance map in front
// saves the round trip for the rest of a batch. If the database can't be reached, the map decides: better a second
// copy than none. A send that fails hands its claim back, so the next send of that email carries the copy.
import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

export const NEIL = "neil@anytime-soccer.com";

type Addr = string | string[] | null | undefined;

const list = (a: Addr): string[] =>
  (Array.isArray(a) ? a : a ? [a] : []).flatMap((x) => String(x).split(",")).map((x) => x.trim()).filter(Boolean);
const isNeil = (a: string) => a.toLowerCase().includes(NEIL);

/** The calendar day in New York, e.g. "2026-12-25". */
export const etDay = (now: Date = new Date()) => now.toLocaleDateString("en-CA", { timeZone: "America/New_York" });

/** Claims (key, day): true only for the first caller. Swappable for tests. */
export type BccStore = {
  claim: (key: string, day: string) => Promise<boolean>;
  release: (key: string, day: string) => Promise<void>;
};

type Sql = NeonQueryFunction<false, false>;
let _sql: Sql | null = null;
const db = () => (_sql ??= neon(process.env.DATABASE_URL!));
let ready: Promise<void> | null = null;
const ensureTable = () =>
  (ready ??= (async () => {
    await db()`CREATE TABLE IF NOT EXISTS daily_bcc_log (
      email_key TEXT NOT NULL, day DATE NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (email_key, day))`;
  })().catch((e) => { ready = null; throw e; }));

export const neonBccStore: BccStore = {
  async claim(key, day) {
    await ensureTable();
    const rows = await db()`INSERT INTO daily_bcc_log (email_key, day) VALUES (${key}, ${day})
      ON CONFLICT DO NOTHING RETURNING email_key`;
    return rows.length > 0;
  },
  async release(key, day) {
    await ensureTable();
    await db()`DELETE FROM daily_bcc_log WHERE email_key = ${key} AND day = ${day}`;
  },
};

const seen = new Map<string, string>();
export const resetDailyBccForTests = () => seen.clear();

/** True for the first send of this email key today (New York). */
export async function claimDailyBcc(key: string, now: Date = new Date(), store: BccStore = neonBccStore): Promise<boolean> {
  const day = etDay(now);
  // Marked before the await, so two sends racing in one instance can't both win.
  if (seen.get(key) === day) return false;
  seen.set(key, day);
  try {
    return await store.claim(key, day);
  } catch (e) {
    console.error("[daily-bcc] claim failed, using memory:", e instanceof Error ? e.message : e);
    return true;
  }
}

/** Hands today's copy back (the send that carried it failed). */
export async function releaseDailyBcc(key: string, now: Date = new Date(), store: BccStore = neonBccStore): Promise<void> {
  const day = etDay(now);
  if (seen.get(key) === day) seen.delete(key);
  try {
    await store.release(key, day);
  } catch (e) {
    console.error("[daily-bcc] release failed:", e instanceof Error ? e.message : e);
  }
}

/** The bcc for one send: anyone else already on it, plus Neil when this is today's first send of `key` and the
 *  email isn't already addressed to him. `claimed` says whether this send took the day's copy. */
export async function dailyBcc(
  key: string,
  to: Addr,
  bcc?: Addr,
  now: Date = new Date(),
  store: BccStore = neonBccStore,
): Promise<{ bcc: string[] | undefined; claimed: boolean }> {
  const rest = list(bcc).filter((a) => !isNeil(a));
  if (list(to).some(isNeil)) return { bcc: rest.length ? rest : undefined, claimed: false };
  const claimed = await claimDailyBcc(key, now, store);
  const out = claimed ? [...rest, NEIL] : rest;
  return { bcc: out.length ? out : undefined, claimed };
}

type Client<P, R> = { emails: { send: (payload: P) => Promise<R> } };

/** resend.emails.send with Neil's daily BCC. `key` names the email (template / sequence step), not the recipient.
 *  Any Neil BCC already in the payload is replaced by the daily rule; other BCCs are kept. */
export async function sendWithDailyBcc<P extends { to: Addr; bcc?: Addr }, R>(
  client: Client<P, R>,
  key: string,
  payload: P,
  store: BccStore = neonBccStore,
): Promise<R> {
  const now = new Date();
  const { bcc, claimed } = await dailyBcc(key, payload.to, payload.bcc, now, store);
  const { bcc: _drop, ...rest } = payload;
  void _drop;
  const final = (bcc ? { ...rest, bcc } : rest) as P;
  try {
    const res = await client.emails.send(final);
    if (claimed && res && typeof res === "object" && (res as { error?: unknown }).error) await releaseDailyBcc(key, now, store);
    return res;
  } catch (e) {
    if (claimed) await releaseDailyBcc(key, now, store);
    throw e;
  }
}
