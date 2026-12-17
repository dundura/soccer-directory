// MyGuestPlayers engagement data: Filled, request counts, "filled this month".
// Server only. Every function tolerates the engagement migration not having run yet
// (migrations/add_myguestplayers_engagement.sql): reads return 0 / empty, writes throw
// MigrationPendingError so the API can say so clearly.
import { neon } from "@neondatabase/serverless";
import { randomUUID } from "node:crypto";

const sql = neon(process.env.DATABASE_URL!);

export class MigrationPendingError extends Error {
  constructor() { super("This feature is not switched on yet."); }
}

/** Postgres "undefined column" / "undefined table". */
export function isMissingSchema(err: unknown): boolean {
  const code = (err as { code?: string })?.code;
  return code === "42703" || code === "42P01";
}

export type GuestListingKind = "opportunity" | "post";

/** Marks a listing Filled (or reopens it). Owner only unless asAdmin. Returns false if not found / not owner. */
export async function setListingFilled(kind: GuestListingKind, id: string, userId: string, asAdmin: boolean, filled: boolean): Promise<boolean> {
  try {
    const rows = kind === "opportunity"
      ? asAdmin
        ? await sql`UPDATE guest_opportunities SET filled_at = ${filled ? new Date().toISOString() : null} WHERE id = ${id} RETURNING slug`
        : await sql`UPDATE guest_opportunities SET filled_at = ${filled ? new Date().toISOString() : null} WHERE id = ${id} AND user_id = ${userId} RETURNING slug`
      : asAdmin
        ? await sql`UPDATE guest_posts SET filled_at = ${filled ? new Date().toISOString() : null} WHERE id = ${id} RETURNING slug`
        : await sql`UPDATE guest_posts SET filled_at = ${filled ? new Date().toISOString() : null} WHERE id = ${id} AND user_id = ${userId} RETURNING slug`;
    return rows.length > 0;
  } catch (err) {
    if (isMissingSchema(err)) throw new MigrationPendingError();
    throw err;
  }
}

/** One row per Request to play sent. Never blocks the request itself. */
export async function recordGuestPlayRequest(kind: GuestListingKind, slug: string, eventId?: string): Promise<void> {
  try {
    if (eventId) {
      try {
        await sql`INSERT INTO guest_play_requests (id, listing_kind, listing_slug, event_id) VALUES (${randomUUID()}, ${kind}, ${slug}, ${eventId})`;
        return;
      } catch (err) {
        if (!isMissingSchema(err)) throw err; // events migration not run: count it for the listing only
      }
    }
    await sql`INSERT INTO guest_play_requests (id, listing_kind, listing_slug) VALUES (${randomUUID()}, ${kind}, ${slug})`;
  } catch (err) {
    if (!isMissingSchema(err)) console.error("[guest-play] could not record request", err);
  }
}

export async function getRequestCount(kind: GuestListingKind, slug: string): Promise<number> {
  try {
    const rows = await sql`SELECT COUNT(*)::int AS n FROM guest_play_requests WHERE listing_kind = ${kind} AND listing_slug = ${slug}`;
    return Number(rows[0]?.n) || 0;
  } catch {
    return 0;
  }
}

/** Listings marked Filled since the first of this month (UTC). */
export async function getFilledThisMonth(): Promise<number> {
  try {
    const rows = await sql`SELECT
      (SELECT COUNT(*) FROM guest_opportunities WHERE filled_at >= date_trunc('month', NOW()))
      + (SELECT COUNT(*) FROM guest_posts WHERE filled_at >= date_trunc('month', NOW())) AS n`;
    return Number(rows[0]?.n) || 0;
  } catch {
    return 0;
  }
}

export type MyGuestPlayItem = { kind: GuestListingKind; id: string; slug: string; title: string; filled: boolean; href: string };

/** The signed-in user's team listings and team/player posts, for the dashboard panel. */
export async function getMyGuestPlayItems(userId: string): Promise<{ items: MyGuestPlayItem[]; filledAvailable: boolean }> {
  let filledAvailable = true;
  let opps: Record<string, unknown>[];
  let posts: Record<string, unknown>[];
  try {
    opps = await sql`SELECT id, slug, team_name, filled_at FROM guest_opportunities WHERE user_id = ${userId} AND status <> 'archived' ORDER BY created_at DESC`;
    posts = await sql`SELECT id, slug, title, filled_at FROM guest_posts WHERE user_id = ${userId} AND category IN ('Looking for Team', 'Looking for Players') ORDER BY created_at DESC`;
  } catch (err) {
    if (!isMissingSchema(err)) throw err;
    filledAvailable = false;
    opps = await sql`SELECT id, slug, team_name FROM guest_opportunities WHERE user_id = ${userId} AND status <> 'archived' ORDER BY created_at DESC`;
    posts = await sql`SELECT id, slug, title FROM guest_posts WHERE user_id = ${userId} AND category IN ('Looking for Team', 'Looking for Players') ORDER BY created_at DESC`;
  }
  const items: MyGuestPlayItem[] = [
    ...opps.map((r) => ({ kind: "opportunity" as const, id: String(r.id), slug: String(r.slug), title: String(r.team_name), filled: !!r.filled_at, href: `/guest-play/${r.slug}` })),
    ...posts.map((r) => ({ kind: "post" as const, id: String(r.id), slug: String(r.slug), title: String(r.title), filled: !!r.filled_at, href: `/guest-play/posts/${r.slug}` })),
  ];
  return { items, filledAvailable };
}

/** Optional post extras written after the insert (columns from the engagement migration). */
export async function setPostExtras(slug: string, extras: { endsAt?: string | null; addedByAdmin?: boolean }): Promise<void> {
  if (!extras.endsAt && !extras.addedByAdmin) return;
  try {
    // Boolean written as a literal (no boolean-typed parameter).
    if (extras.addedByAdmin) await sql`UPDATE guest_posts SET ends_at = ${extras.endsAt || null}, added_by_admin = true WHERE slug = ${slug}`;
    else await sql`UPDATE guest_posts SET ends_at = ${extras.endsAt || null} WHERE slug = ${slug}`;
  } catch (err) {
    if (isMissingSchema(err)) throw new MigrationPendingError();
    throw err;
  }
}

/** True once the engagement migration has run (checked before writes that need it). */
export async function engagementSchemaReady(): Promise<boolean> {
  try {
    await sql`SELECT filled_at, ends_at, added_by_admin FROM guest_posts LIMIT 0`;
    return true;
  } catch (err) {
    if (isMissingSchema(err)) return false;
    throw err;
  }
}
