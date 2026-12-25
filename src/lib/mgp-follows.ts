// "Notify me of future events": families follow a team/club guest-play listing.
// Server only. Signed-in follows are confirmed at once; signed-out ones confirm by
// email (double opt-in, like area alerts). SENDING IS OFF unless MGP_ALERTS_SEND === "true":
// with it off, no confirmation or new-event email is sent; only a match count is logged.
import { neon } from "@neondatabase/serverless";
import { randomBytes, randomUUID } from "node:crypto";
import { MigrationPendingError, isMissingSchema } from "@/lib/mgp-engagement";
import { alertsSendingEnabled } from "@/lib/mgp-alerts";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { enrollFollowups } from "@/lib/snm-mgp-followups";
import { e04Html, heroGender } from "@/lib/e04-emails/render";
import { sendWithDailyBcc } from "@/lib/daily-bcc";

const sql = neon(process.env.DATABASE_URL!);
const token = () => randomBytes(24).toString("base64url");

async function listingExists(listingId: string): Promise<{ slug: string; name: string; gender: string } | null> {
  const rows = await sql`SELECT slug, team_name, gender FROM guest_opportunities WHERE id = ${listingId} AND status = 'approved' LIMIT 1`;
  return rows[0] ? { slug: String(rows[0].slug), name: String(rows[0].team_name), gender: String(rows[0].gender ?? "") } : null;
}

/**
 * Follow a listing. Signed-in (userId given): confirmed now. Signed-out: stored unconfirmed
 * and a confirmation link is emailed (only when sending is on). Re-following clears an unsubscribe.
 */
export async function followListing(listingId: string, email: string, userId: string | null): Promise<{ confirmed: boolean } | null> {
  const listing = await listingExists(listingId);
  if (!listing) return null;
  const addr = email.trim().toLowerCase();
  try {
    const existing = await sql`SELECT id, confirm_token, unsubscribe_token, confirmed_at FROM mgp_listing_follows WHERE opportunity_id = ${listingId} AND lower(email) = ${addr} LIMIT 1`;
    if (existing[0]) {
      if (userId) {
        await sql`UPDATE mgp_listing_follows SET user_id = ${userId}, confirmed_at = COALESCE(confirmed_at, NOW()), unsubscribed_at = NULL, updated_at = NOW() WHERE id = ${existing[0].id}`;
        if (!existing[0].confirmed_at) await enrollFollowups({ email: addr, source: "mgp-follow", gender: heroGender(listing.gender, listing.name) });
        return { confirmed: true };
      }
      await sql`UPDATE mgp_listing_follows SET unsubscribed_at = NULL, updated_at = NOW() WHERE id = ${existing[0].id}`;
      if (existing[0].confirmed_at) return { confirmed: true };
      await sendConfirm(addr, String(existing[0].confirm_token), String(existing[0].unsubscribe_token), listing.name, listing.gender);
      return { confirmed: false };
    }
    const confirmToken = token();
    if (userId) {
      await sql`INSERT INTO mgp_listing_follows (id, opportunity_id, email, user_id, confirm_token, unsubscribe_token, confirmed_at) VALUES (${randomUUID()}, ${listingId}, ${addr}, ${userId}, ${confirmToken}, ${token()}, NOW())`;
      // Signed-in follows are confirmed at once: 5 follow-ups, then Evergreen (E04, Neil 2026-12-25).
      await enrollFollowups({ email: addr, source: "mgp-follow", gender: heroGender(listing.gender, listing.name) });
      return { confirmed: true };
    }
    const unsubscribeToken = token();
    await sql`INSERT INTO mgp_listing_follows (id, opportunity_id, email, confirm_token, unsubscribe_token) VALUES (${randomUUID()}, ${listingId}, ${addr}, ${confirmToken}, ${unsubscribeToken})`;
    await sendConfirm(addr, confirmToken, unsubscribeToken, listing.name, listing.gender);
    return { confirmed: false };
  } catch (err) {
    if (isMissingSchema(err)) throw new MigrationPendingError();
    throw err;
  }
}

export async function unfollowListing(listingId: string, userId: string, email: string): Promise<void> {
  try {
    await sql`UPDATE mgp_listing_follows SET unsubscribed_at = NOW(), updated_at = NOW() WHERE opportunity_id = ${listingId} AND (user_id = ${userId} OR lower(email) = ${email.trim().toLowerCase()}) AND unsubscribed_at IS NULL`;
  } catch (err) {
    if (isMissingSchema(err)) throw new MigrationPendingError();
    throw err;
  }
}

/** Listing ids (of those given) the signed-in user follows. */
export async function followedListingIds(userId: string, email: string, ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  try {
    const rows = await sql`SELECT opportunity_id FROM mgp_listing_follows WHERE (user_id = ${userId} OR lower(email) = ${email.trim().toLowerCase()}) AND confirmed_at IS NOT NULL AND unsubscribed_at IS NULL`;
    const want = new Set(ids);
    return [...new Set(rows.map((r) => String(r.opportunity_id)))].filter((id) => want.has(id));
  } catch {
    return [];
  }
}

/** Confirmed, active followers of a listing (0 before the migration runs). */
export async function getFollowerCount(listingId: string): Promise<number> {
  try {
    const rows = await sql`SELECT COUNT(*)::int AS n FROM mgp_listing_follows WHERE opportunity_id = ${listingId} AND confirmed_at IS NOT NULL AND unsubscribed_at IS NULL`;
    return Number(rows[0]?.n) || 0;
  } catch {
    return 0;
  }
}

export async function confirmFollow(confirmToken: string): Promise<string | null> {
  try {
    const rows = await sql`UPDATE mgp_listing_follows f SET confirmed_at = COALESCE(f.confirmed_at, NOW()), updated_at = NOW() FROM guest_opportunities o WHERE f.confirm_token = ${confirmToken} AND f.unsubscribed_at IS NULL AND o.id = f.opportunity_id RETURNING o.slug, f.email, o.gender, o.team_name`;
    // Confirmed (double opt-in): 5 follow-ups, then Evergreen (E04, Neil 2026-12-25).
    if (rows[0]) await enrollFollowups({ email: String(rows[0].email), source: "mgp-follow", gender: heroGender(rows[0].gender as string | null, rows[0].team_name as string | null) });
    return rows[0] ? String(rows[0].slug) : null;
  } catch (err) {
    if (isMissingSchema(err)) return null;
    throw err;
  }
}

export async function unsubscribeFollow(unsubscribeToken: string): Promise<string | null> {
  try {
    const rows = await sql`UPDATE mgp_listing_follows f SET unsubscribed_at = COALESCE(f.unsubscribed_at, NOW()), updated_at = NOW() FROM guest_opportunities o WHERE f.unsubscribe_token = ${unsubscribeToken} AND o.id = f.opportunity_id RETURNING o.slug`;
    return rows[0] ? String(rows[0].slug) : null;
  } catch (err) {
    if (isMissingSchema(err)) return null;
    throw err;
  }
}

/** One email per confirmed follower when the owner adds a new event. Never throws. */
export async function notifyFollowersOfNewEvent(n: { listingId: string; club: string; event: string; dates: string; location: string; url: string; gender?: string | null }): Promise<{ matched: number; sent: number }> {
  try {
    let rows: Record<string, unknown>[] = [];
    try {
      rows = await sql`SELECT email, unsubscribe_token FROM mgp_listing_follows WHERE opportunity_id = ${n.listingId} AND confirmed_at IS NOT NULL AND unsubscribed_at IS NULL`;
    } catch (err) {
      if (!isMissingSchema(err)) throw err;
    }
    const subject = `${n.club} added a new event: ${[n.event, n.dates, n.location].filter(Boolean).join(", ")}`;
    if (!alertsSendingEnabled()) {
      console.log(`[mgp-follows] ${rows.length} follower(s) for "${subject}"; sending is OFF (MGP_ALERTS_SEND), nothing sent`);
      return { matched: rows.length, sent: 0 };
    }
    let sent = 0;
    for (const r of rows) {
      const unsub = `${MGP_ORIGIN}/api/guest-play/follow/unsubscribe?token=${encodeURIComponent(String(r.unsubscribe_token))}`;
      try {
        await send("mgp-new-event", String(r.email), subject, newEventHtml(n, subject, unsub));
        sent++;
      } catch (e) { console.error("[mgp-follows] email failed", e); }
    }
    return { matched: rows.length, sent };
  } catch (err) {
    console.error("[mgp-follows] notify failed", err);
    return { matched: 0, sent: 0 };
  }
}

/** emailKey names the email (not the recipient): Neil gets a BCC of the first one each day (daily-bcc). */
async function send(emailKey: string, to: string, subject: string, html: string) {
  if (!alertsSendingEnabled()) return; // belt and braces
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY missing");
  const { Resend } = await import("resend");
  await sendWithDailyBcc(new Resend(key), emailKey, { from: "MyGuestPlayers <notifications@soccer-near-me.com>", to, subject, html });
}

// E04 design (Neil approved 2026-12-25).
export function newEventHtml(n: { club: string; event: string; dates: string; location: string; url: string; gender?: string | null }, subject: string, unsubscribeUrl: string) {
  return e04Html("mgp-new-event", {
    brand: "mgp", g: heroGender(n.gender, n.event, n.club), subject,
    values: { club_name: n.club, event_name: n.event, event_dates: n.dates, event_location: n.location, listing_url: n.url, unsubscribe_url: unsubscribeUrl },
  });
}
export function followConfirmHtml(club: string, confirmUrl: string, unsubscribeUrl: string, gender?: string | null) {
  return e04Html("mgp-follow-confirm", {
    brand: "mgp", g: heroGender(gender, club), subject: `Confirm: get emails when ${club} adds events`,
    values: { club_name: club, confirm_url: confirmUrl, unsubscribe_url: unsubscribeUrl },
  });
}

async function sendConfirm(email: string, confirmToken: string, unsubscribeToken: string, club: string, gender?: string | null) {
  if (!alertsSendingEnabled()) {
    console.log("[mgp-follows] follow stored; confirmation email NOT sent (MGP_ALERTS_SEND is off)");
    return;
  }
  const link = `${MGP_ORIGIN}/api/guest-play/follow/confirm?token=${encodeURIComponent(confirmToken)}`;
  const unsub = `${MGP_ORIGIN}/api/guest-play/follow/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;
  await Promise.resolve().then(() => send("mgp-follow-confirm", email, `Confirm: get emails when ${club} adds events`, followConfirmHtml(club, link, unsub, gender))).catch((e) => console.error("[mgp-follows] confirm email failed", e));
}
