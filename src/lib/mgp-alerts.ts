// MyGuestPlayers area alerts: sign-ups (double opt-in), matching, and sending.
// Server only. SENDING IS OFF unless MGP_ALERTS_SEND === "true": with it off, no
// confirmation email and no alert email is ever sent; matching only logs a count.
import { neon } from "@neondatabase/serverless";
import { randomBytes, randomUUID } from "node:crypto";
import { MigrationPendingError, isMissingSchema } from "@/lib/mgp-engagement";
import { normalizeState } from "@/lib/guest-community";
import { enrollFollowups } from "@/lib/snm-mgp-followups";
import { e04Html, heroGender } from "@/lib/e04-emails/render";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

const sql = neon(process.env.DATABASE_URL!);

export const ALERT_KINDS = ["team", "player", "both"] as const;
export type AlertKind = (typeof ALERT_KINDS)[number];

export function alertsSendingEnabled(): boolean {
  // Turned on by Neil 2026-12-17: sends unless MGP_ALERTS_SEND is set to "false".
  return process.env.MGP_ALERTS_SEND !== "false";
}

const token = () => randomBytes(24).toString("base64url");

export type AlertSignup = {
  email: string;
  userId?: string | null;
  kind: AlertKind;
  ageGroups: string[]; // empty = any
  gender?: string | null; // null = any
  state: string;
  city?: string | null;
};

export async function createAlertSubscription(input: AlertSignup): Promise<{ id: string; confirmToken: string; unsubscribeToken: string }> {
  const id = randomUUID();
  const confirmToken = token();
  const unsubscribeToken = token();
  // Picking several states makes one row per state (Neil 2026-12-23): send only ONE confirmation email for the
  // batch; confirming it confirms every state picked in the same sign-up (see confirmAlertSubscription).
  let alreadyMailed = false;
  try {
    const recent = await sql`SELECT 1 FROM mgp_alert_subscriptions WHERE email = ${input.email.toLowerCase()} AND confirmed_at IS NULL
      AND unsubscribed_at IS NULL AND created_at > NOW() - INTERVAL '10 minutes' LIMIT 1`;
    alreadyMailed = recent.length > 0;
  } catch { /* table missing: handled by the insert below */ }
  try {
    await sql`INSERT INTO mgp_alert_subscriptions (id, email, user_id, listing_kind, age_groups, gender, state, city, confirm_token, unsubscribe_token)
      VALUES (${id}, ${input.email.toLowerCase()}, ${input.userId || null}, ${input.kind}, ${input.ageGroups.join(",")}, ${input.gender || null}, ${normalizeState(input.state)}, ${input.city || null}, ${confirmToken}, ${unsubscribeToken})`;
  } catch (err) {
    if (isMissingSchema(err)) throw new MigrationPendingError();
    throw err;
  }
  if (alreadyMailed) console.log('[mgp-alerts] same sign-up batch; one confirmation email already sent');
  else if (alertsSendingEnabled()) await sendConfirmationEmail(input.email, confirmToken, unsubscribeToken, input.gender).catch((e) => console.error("[mgp-alerts] confirm email failed", e));
  else console.log("[mgp-alerts] sign-up stored; confirmation email NOT sent (MGP_ALERTS_SEND is off)");
  return { id, confirmToken, unsubscribeToken };
}

export async function confirmAlertSubscription(confirmToken: string): Promise<boolean> {
  try {
    const rows = await sql`UPDATE mgp_alert_subscriptions SET confirmed_at = COALESCE(confirmed_at, NOW()) WHERE confirm_token = ${confirmToken} AND unsubscribed_at IS NULL RETURNING id, email, created_at, gender`;
    if (!rows.length) return false;
    // Same sign-up, other states: rows for this email made within 10 minutes of this one.
    await sql`UPDATE mgp_alert_subscriptions SET confirmed_at = NOW() WHERE email = ${rows[0].email} AND confirmed_at IS NULL AND unsubscribed_at IS NULL
      AND created_at BETWEEN ${rows[0].created_at}::timestamptz - INTERVAL '10 minutes' AND ${rows[0].created_at}::timestamptz + INTERVAL '10 minutes'`;
    // Confirmed (double opt-in): 5 follow-ups, then Evergreen (E04, Neil 2026-12-25).
    await enrollFollowups({ email: String(rows[0].email), source: "mgp-alerts", gender: heroGender(rows[0].gender as string | null) });
    return true;
  } catch (err) {
    if (isMissingSchema(err)) return false;
    throw err;
  }
}

export async function unsubscribeAlert(unsubscribeToken: string): Promise<boolean> {
  try {
    const rows = await sql`UPDATE mgp_alert_subscriptions SET unsubscribed_at = COALESCE(unsubscribed_at, NOW()) WHERE unsubscribe_token = ${unsubscribeToken} RETURNING id`;
    return rows.length > 0;
  } catch (err) {
    if (isMissingSchema(err)) return false;
    throw err;
  }
}

/** A new listing, described in the terms subscribers choose by. */
export type AlertListing = {
  kind: "team" | "player"; // team = team needing players; player = player looking for a team
  title: string;
  url: string; // absolute
  ageGroup?: string;
  /** Several age groups / birth years (quick posts); matches if any one fits. */
  ageGroups?: string[];
  gender?: string;
  state?: string;
  /** Several states (quick posts); matches subscribers in any of them. */
  states?: string[];
  city?: string;
};

export type AlertMatch = { id: string; email: string; unsubscribeToken: string };

/** Confirmed, active subscribers whose area / type / age group / gender fit the listing. */
export async function findAlertMatches(listing: AlertListing): Promise<AlertMatch[]> {
  const states = [...new Set([...(listing.states || []), listing.state || ""].map((s) => normalizeState(s)).filter(Boolean))];
  if (states.length === 0) return [];
  let rows: Record<string, unknown>[] = [];
  try {
    const seen = new Set<string>();
    for (const state of states) {
      const part = await sql`SELECT id, email, unsubscribe_token, listing_kind, age_groups, gender, city FROM mgp_alert_subscriptions
        WHERE confirmed_at IS NOT NULL AND unsubscribed_at IS NULL AND lower(state) = lower(${state})`;
      for (const r of part) if (!seen.has(String(r.id))) { seen.add(String(r.id)); rows.push(r); }
    }
  } catch (err) {
    if (isMissingSchema(err)) return [];
    throw err;
  }
  const city = (listing.city || "").trim().toLowerCase();
  const listingAges = [...(listing.ageGroups || []), listing.ageGroup || ""].map((a) => a.trim().toLowerCase()).filter(Boolean);
  const gender = (listing.gender || "").trim().toLowerCase();
  return rows
    .filter((r) => r.listing_kind === "both" || r.listing_kind === listing.kind)
    .filter((r) => !r.city || (city && String(r.city).trim().toLowerCase() === city))
    .filter((r) => {
      const ages = String(r.age_groups || "").split(",").map((a) => a.trim().toLowerCase()).filter(Boolean);
      return ages.length === 0 || listingAges.some((a) => ages.includes(a));
    })
    .filter((r) => !r.gender || !gender || gender === "coed" || String(r.gender).toLowerCase() === gender)
    .map((r) => ({ id: String(r.id), email: String(r.email), unsubscribeToken: String(r.unsubscribe_token) }));
}

/** Called after a guest-play listing is created. Never throws (listing creation must not fail). */
export async function alertSubscribersAboutListing(listing: AlertListing): Promise<{ matched: number; sent: number }> {
  try {
    const matches = await findAlertMatches(listing);
    if (!alertsSendingEnabled()) {
      console.log(`[mgp-alerts] ${matches.length} matching subscriber(s) for "${listing.title}"; sending is OFF (MGP_ALERTS_SEND), nothing sent`);
      return { matched: matches.length, sent: 0 };
    }
    let sent = 0;
    for (const m of matches) {
      try { await sendAlertEmail(m, listing); sent++; } catch (e) { console.error("[mgp-alerts] alert email failed", e); }
    }
    return { matched: matches.length, sent };
  } catch (err) {
    console.error("[mgp-alerts] matching failed", err);
    return { matched: 0, sent: 0 };
  }
}

// ── Email (only reached when MGP_ALERTS_SEND === "true") ──────────────────────
const SITE = "https://myguestplayers.com";

/** emailKey names the email (not the recipient): Neil gets a BCC of the first one each day (daily-bcc). */
async function send(emailKey: string, to: string, subject: string, html: string) {
  if (!alertsSendingEnabled()) return; // belt and braces
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY missing");
  const { Resend } = await import("resend");
  await sendWithDailyBcc(new Resend(key), emailKey, { from: "MyGuestPlayers <notifications@soccer-near-me.com>", to, subject, html });
}

// E04 design (Neil approved 2026-12-25). "Manage email preferences" in the confirm email is this sign-up's own
// unsubscribe link (there is no alert settings page).
export function alertConfirmHtml(confirmUrl: string, preferencesUrl: string, gender?: string | null) {
  return e04Html("mgp-alerts-confirm", {
    brand: "mgp", g: heroGender(gender), subject: "Confirm your MyGuestPlayers alerts",
    values: { confirm_url: confirmUrl, preferences_url: preferencesUrl },
  });
}

/** A team listing uses the approved copy as is; a player listing (a player looking for a team) says so. */
const PLAYER_ALERT_SWAPS: [string, string][] = [
  ["A team near you needs a player.", "A player near you needs a team."],
  ["A local team is looking for guest players. Take a look at the opening.", "A local player is looking for a team to guest with. Take a look at the post."],
  ["See the details and how to contact the team.", "See the details and how to get in touch."],
  ["See the guest spot", "See the player"],
];
export function alertEmailHtml(listing: Pick<AlertListing, "kind" | "title" | "url" | "gender">, unsubscribeUrl: string) {
  return e04Html("mgp-new-alert", {
    brand: "mgp", g: heroGender(listing.gender, listing.title), subject: `New on MyGuestPlayers: ${listing.title}`,
    swaps: listing.kind === "player" ? PLAYER_ALERT_SWAPS : [],
    values: { listing_title: listing.title, listing_url: listing.url, unsubscribe_url: unsubscribeUrl },
  });
}

async function sendConfirmationEmail(email: string, confirmToken: string, unsubscribeToken: string, gender?: string | null) {
  const link = `${SITE}/api/guest-play/alerts/confirm?token=${encodeURIComponent(confirmToken)}`;
  const unsub = `${SITE}/api/guest-play/alerts/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;
  await send("mgp-alerts-confirm", email, "Confirm your MyGuestPlayers alerts", alertConfirmHtml(link, unsub, gender));
}

async function sendAlertEmail(m: AlertMatch, listing: AlertListing) {
  const unsub = `${SITE}/api/guest-play/alerts/unsubscribe?token=${encodeURIComponent(m.unsubscribeToken)}`;
  await send("mgp-new-alert", m.email, `New on MyGuestPlayers: ${listing.title}`, alertEmailHtml(listing, unsub));
}
