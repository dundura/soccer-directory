// MyGuestPlayers Quick Posts: short "want ads" from a team looking for players or a
// player/parent looking for a team. Server only. Tolerates migrations/add_mgp_quick_posts.sql
// not having run yet: reads return empty, writes throw MigrationPendingError.
import { neon } from "@neondatabase/serverless";
import { randomUUID } from "node:crypto";
import { MigrationPendingError, isMissingSchema } from "@/lib/mgp-engagement";
import { parseEndDate } from "@/lib/listing-dates";
import { checkOptionalHttpUrl } from "@/lib/safe-url";
import { revalidatePath } from "next/cache";
import { normalizeState, US_STATE_CODES, GENDERS, AGE_GROUPS } from "@/lib/guest-community";
import { QUICK_POST_DAYS, QUICK_POST_MAX, QUICK_POST_SOCIAL_MAX, cleanMessage, deriveTitle, type QuickPost, type QuickPostKind } from "@/lib/quick-posts-shared";
export * from "@/lib/quick-posts-shared";

const sql = neon(process.env.DATABASE_URL!);

export type QuickPostInput = {
  kind: QuickPostKind;
  message: string;
  gender?: string | null;
  ages?: string[];
  states: string[];
  city?: string | null;
  eventDates?: string | null;
  teamName?: string | null;
  originalPostUrl?: string | null;
  videoUrl?: string | null;
  socialLinks?: string[];
  addedByAdmin?: boolean;
};

const hasLinks = (i: QuickPostInput) => !!(i.videoUrl || i.socialLinks?.length);

/** Links live in columns added by migrations/add_mgp_quick_post_links.sql. Posts without
 *  links never touch them, so Quick Posts keep working before that migration runs. */
async function saveLinks(id: string, input: QuickPostInput): Promise<void> {
  await sql`UPDATE mgp_quick_posts SET video_url = ${input.videoUrl || null},
    social_links = ${input.socialLinks?.length ? JSON.stringify(input.socialLinks) : null} WHERE id = ${id}`;
}

/** Throws QuickPostLinksPendingError when links were given but their columns don't exist yet. */
async function checkLinksReady(input: QuickPostInput): Promise<void> {
  if (!hasLinks(input)) return;
  try {
    await sql`SELECT video_url, social_links FROM mgp_quick_posts LIMIT 0`;
  } catch (err) {
    if (isMissingSchema(err)) throw new QuickPostLinksPendingError();
    throw err;
  }
}

export class QuickPostLinksPendingError extends Error {
  constructor() { super("Video and social links are not switched on yet. Remove them to post now."); }
}

function parseLinks(v: unknown): string[] {
  if (typeof v !== "string" || !v) return [];
  try { const a = JSON.parse(v); return Array.isArray(a) ? a.map(String).filter((u) => /^https?:\/\//i.test(u)).slice(0, QUICK_POST_SOCIAL_MAX) : []; } catch { return []; }
}

const list = (v: unknown) => String(v || "").split(",").map((s) => s.trim()).filter(Boolean);
const str = (v: unknown) => (v == null || v === "" ? undefined : String(v));
const iso = (v: unknown) => (v instanceof Date ? v.toISOString() : String(v));

/** 30 days after posting, or the day after the event ends when the event dates can be read. */
export function computeExpiry(eventDates: string | null | undefined, from = new Date()): Date {
  const end = parseEndDate(eventDates || "");
  if (end) {
    const d = new Date(end); d.setDate(d.getDate() + 1); d.setHours(0, 0, 0, 0);
    return d;
  }
  return new Date(from.getTime() + QUICK_POST_DAYS * 24 * 3600 * 1000);
}

/** Validates and normalises input. Returns an error message or the clean input. */
export function validateQuickPost(raw: Record<string, unknown>): { error: string } | { input: QuickPostInput } {
  const kind = raw.kind as QuickPostKind;
  if (kind !== "team" && kind !== "player") return { error: "Choose whether you're a team or a player/parent." };
  const message = cleanMessage(typeof raw.message === "string" ? raw.message : "");
  if (!message) return { error: "Write your post." };
  if (message.length > QUICK_POST_MAX) return { error: `Keep it to ${QUICK_POST_MAX} characters.` };
  const states = [...new Set((Array.isArray(raw.states) ? raw.states : []).map((s) => normalizeState(String(s))))];
  if (states.length === 0) return { error: "Pick at least one state." };
  if (states.some((s) => !US_STATE_CODES[s]) || states.length > 10) return { error: "Pick states from the list." };
  const gender = typeof raw.gender === "string" && raw.gender ? raw.gender : null;
  if (gender && !GENDERS.includes(gender)) return { error: "Pick a gender from the list." };
  const ages = [...new Set((Array.isArray(raw.ages) ? raw.ages : []).map(String))];
  if (ages.some((a) => !AGE_GROUPS.includes(a))) return { error: "Pick ages from the list." };
  const link = checkOptionalHttpUrl(typeof raw.originalPostUrl === "string" && raw.originalPostUrl.trim() === "" ? null : raw.originalPostUrl);
  if (!link.ok) return { error: "The Facebook link must be a full link starting with https://" };
  const video = checkOptionalHttpUrl(typeof raw.videoUrl === "string" && raw.videoUrl.trim() === "" ? null : raw.videoUrl);
  if (!video.ok) return { error: "The video link must be a full link starting with https://" };
  const rawSocial = (Array.isArray(raw.socialLinks) ? raw.socialLinks : []).map((s) => String(s ?? "").trim()).filter(Boolean);
  if (rawSocial.length > QUICK_POST_SOCIAL_MAX) return { error: `Add up to ${QUICK_POST_SOCIAL_MAX} social links.` };
  const socialLinks: string[] = [];
  for (const s of rawSocial) {
    const c = checkOptionalHttpUrl(s);
    if (!c.ok || !c.value) return { error: "Each social link must be a full link starting with https://" };
    if (!socialLinks.includes(c.value)) socialLinks.push(c.value);
  }
  const short = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "") || null;
  return {
    input: {
      kind, message, gender, ages, states,
      city: short(raw.city, 80), eventDates: short(raw.eventDates, 80), teamName: short(raw.teamName, 80),
      originalPostUrl: link.value, videoUrl: video.value, socialLinks,
    },
  };
}

function map(r: Record<string, unknown>): QuickPost {
  const name = str(r.poster_name);
  return {
    id: String(r.id), userId: String(r.user_id), kind: r.poster_kind === "player" ? "player" : "team",
    message: String(r.message), title: String(r.title), gender: str(r.gender), ages: list(r.ages), states: list(r.states),
    city: str(r.city), eventDates: str(r.event_dates), teamName: str(r.team_name), addedByAdmin: r.added_by_admin === true,
    originalPostUrl: str(r.original_post_url), videoUrl: str(r.video_url), socialLinks: parseLinks(r.social_links), posterFirstName: name ? name.trim().split(/\s+/)[0] : undefined,
    expiresAt: iso(r.expires_at), filledAt: r.filled_at ? iso(r.filled_at) : undefined, createdAt: iso(r.created_at),
    contactCount: Number(r.contact_count) || 0,
  };
}

const SELECT = `SELECT q.*, u.name AS poster_name,
  (SELECT COUNT(*)::int FROM mgp_quick_post_contacts c WHERE c.post_id = q.id) AS contact_count
  FROM mgp_quick_posts q LEFT JOIN users u ON u.id = q.user_id`;

/** Live posts (not deleted, not filled, not expired), newest first. */
export async function getLiveQuickPosts(limit = 200): Promise<QuickPost[]> {
  try {
    const rows = await sql.query(`${SELECT} WHERE q.deleted_at IS NULL AND q.filled_at IS NULL AND q.expires_at > NOW()
      ORDER BY q.created_at DESC LIMIT $1`, [limit]);
    return (rows as Record<string, unknown>[]).map(map);
  } catch (err) {
    if (isMissingSchema(err)) return [];
    throw err;
  }
}

/** Any post that isn't deleted (owner views, contact relay). */
export async function getQuickPost(id: string): Promise<QuickPost | null> {
  try {
    const rows = await sql.query(`${SELECT} WHERE q.id = $1 AND q.deleted_at IS NULL`, [id]);
    return rows[0] ? map(rows[0] as Record<string, unknown>) : null;
  } catch (err) {
    if (isMissingSchema(err)) return null;
    throw err;
  }
}

/** The user's own posts, including filled/expired ones, for the "Your posts" strip. */
export async function getMyQuickPosts(userId: string): Promise<QuickPost[]> {
  try {
    const rows = await sql.query(`${SELECT} WHERE q.user_id = $1 AND q.deleted_at IS NULL ORDER BY q.created_at DESC LIMIT 50`, [userId]);
    return (rows as Record<string, unknown>[]).map(map);
  } catch (err) {
    if (isMissingSchema(err)) return [];
    throw err;
  }
}

export async function createQuickPost(input: QuickPostInput, userId: string): Promise<QuickPost> {
  const id = randomUUID();
  const expires = computeExpiry(input.eventDates).toISOString();
  await checkLinksReady(input);
  try {
    // Booleans are written as SQL literals (no boolean-typed parameter).
    if (input.addedByAdmin) {
      await sql`INSERT INTO mgp_quick_posts (id, user_id, poster_kind, message, title, gender, ages, states, city, event_dates, team_name, added_by_admin, original_post_url, expires_at)
        VALUES (${id}, ${userId}, ${input.kind}, ${input.message}, ${deriveTitle(input.message)}, ${input.gender || null}, ${(input.ages || []).join(",")},
          ${input.states.join(",")}, ${input.city || null}, ${input.eventDates || null}, ${input.teamName || null}, true, ${input.originalPostUrl || null}, ${expires})`;
    } else {
      await sql`INSERT INTO mgp_quick_posts (id, user_id, poster_kind, message, title, gender, ages, states, city, event_dates, team_name, original_post_url, expires_at)
        VALUES (${id}, ${userId}, ${input.kind}, ${input.message}, ${deriveTitle(input.message)}, ${input.gender || null}, ${(input.ages || []).join(",")},
          ${input.states.join(",")}, ${input.city || null}, ${input.eventDates || null}, ${input.teamName || null}, ${input.originalPostUrl || null}, ${expires})`;
    }
    if (hasLinks(input)) await saveLinks(id, input);
  } catch (err) {
    if (isMissingSchema(err)) throw new MigrationPendingError();
    throw err;
  }
  return (await getQuickPost(id))!;
}

/** Owner edit (admins may edit any). Recomputes title and expiry. Returns false if not found / not allowed. */
export async function updateQuickPost(id: string, input: QuickPostInput, userId: string, asAdmin: boolean): Promise<boolean> {
  const post = await getQuickPost(id);
  if (!post || (!asAdmin && post.userId !== userId)) return false;
  const expires = computeExpiry(input.eventDates, new Date(post.createdAt)).toISOString();
  await checkLinksReady(input);
  try {
    await sql`UPDATE mgp_quick_posts SET poster_kind = ${input.kind}, message = ${input.message}, title = ${deriveTitle(input.message)},
      gender = ${input.gender || null}, ages = ${(input.ages || []).join(",")}, states = ${input.states.join(",")}, city = ${input.city || null},
      event_dates = ${input.eventDates || null}, team_name = ${input.teamName || null}, original_post_url = ${input.originalPostUrl || null},
      expires_at = ${expires}, updated_at = NOW()
      WHERE id = ${id}`;
    // Write links when given, or to clear ones the post already had.
    if (hasLinks(input) || post.videoUrl || post.socialLinks.length) await saveLinks(id, input);
    return true;
  } catch (err) {
    if (isMissingSchema(err)) throw new MigrationPendingError();
    throw err;
  }
}

export async function setQuickPostFilled(id: string, userId: string, asAdmin: boolean, filled: boolean): Promise<boolean> {
  const post = await getQuickPost(id);
  if (!post || (!asAdmin && post.userId !== userId)) return false;
  try {
    if (filled) await sql`UPDATE mgp_quick_posts SET filled_at = NOW(), updated_at = NOW() WHERE id = ${id}`;
    else await sql`UPDATE mgp_quick_posts SET filled_at = NULL, updated_at = NOW() WHERE id = ${id}`;
    return true;
  } catch (err) {
    if (isMissingSchema(err)) throw new MigrationPendingError();
    throw err;
  }
}

/** Soft delete (owner or admin). */
export async function deleteQuickPost(id: string, userId: string, asAdmin: boolean): Promise<boolean> {
  const post = await getQuickPost(id);
  if (!post || (!asAdmin && post.userId !== userId)) return false;
  try {
    await sql`UPDATE mgp_quick_posts SET deleted_at = NOW() WHERE id = ${id}`;
    return true;
  } catch (err) {
    if (isMissingSchema(err)) throw new MigrationPendingError();
    throw err;
  }
}

/** Spam control: one message per sender per post per day, and at most 20 per sender per day. */
export async function contactAllowed(postId: string, senderId: string): Promise<{ ok: true } | { ok: false; reason: string }> {
  try {
    const rows = await sql`SELECT
      (SELECT COUNT(*)::int FROM mgp_quick_post_contacts WHERE post_id = ${postId} AND sender_user_id = ${senderId} AND created_at > NOW() - INTERVAL '1 day') AS same,
      (SELECT COUNT(*)::int FROM mgp_quick_post_contacts WHERE sender_user_id = ${senderId} AND created_at > NOW() - INTERVAL '1 day') AS total`;
    if (Number(rows[0]?.same) > 0) return { ok: false, reason: "You've already messaged this poster today. They'll reply by email." };
    if (Number(rows[0]?.total) >= 20) return { ok: false, reason: "You've sent a lot of messages today. Please try again tomorrow." };
    return { ok: true };
  } catch (err) {
    if (isMissingSchema(err)) throw new MigrationPendingError();
    throw err;
  }
}

export async function recordQuickPostContact(postId: string, senderId: string): Promise<void> {
  await sql`INSERT INTO mgp_quick_post_contacts (id, post_id, sender_user_id) VALUES (${randomUUID()}, ${postId}, ${senderId})`;
}

/** The poster's account email, for the relay only. Never sent to the browser. */
export async function getQuickPostOwnerEmail(post: QuickPost): Promise<string | null> {
  const rows = await sql`SELECT email FROM users WHERE id = ${post.userId}`;
  return rows[0]?.email ? String(rows[0].email) : null;
}


/** Pages that show Quick Posts (both hosts): the board and the home page. */
export function revalidateQuickPosts() {
  for (const p of ["/browse", "/mgp/browse", "/guest-play", "/mgp/guest-play", "/mgp"]) revalidatePath(p);
}
