// Several events on one team/club guest-play listing. Server only.
// A listing with no rows in guest_opportunity_events is shown as one event built from
// its own columns, so older listings need no data rewrite. Until the migration runs,
// saving keeps working through those columns (first event only).
import { neon } from "@neondatabase/serverless";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { MigrationPendingError, isMissingSchema } from "@/lib/mgp-engagement";
import { alertSubscribersAboutListing } from "@/lib/mgp-alerts";
import { notifyFollowersOfNewEvent } from "@/lib/mgp-follows";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { displayValue } from "@/lib/listing-text";
import type { GuestOpportunity } from "@/lib/types";
import {
  LEGACY_EVENT_ID, eventIsOpen, formatEventDates, validateEvents, eventLocation,
  type GuestEvent,
} from "@/lib/guest-events-shared";

export * from "@/lib/guest-events-shared";

const sql = neon(process.env.DATABASE_URL!);

type ListingCols = Pick<GuestOpportunity, "id" | "tournament" | "dates" | "ageGroup" | "gender" | "positionsNeeded" | "originalPostUrl" | "filledAt"> & { level?: string };

const day = (v: unknown) => (v ? (v instanceof Date ? v.toISOString() : String(v)).slice(0, 10) : "");

function rowToEvent(r: Record<string, unknown>): GuestEvent {
  return {
    id: String(r.id),
    name: String(r.event_name || ""),
    startDate: day(r.start_date),
    endDate: day(r.end_date),
    datesText: String(r.dates_text || ""),
    ageGroups: String(r.age_groups || "").split(",").map((a) => a.trim()).filter(Boolean),
    gender: String(r.gender || ""),
    city: String(r.city || ""),
    state: String(r.state || ""),
    level: String(r.level || ""),
    positions: String(r.positions_needed || ""),
    originalPostUrl: String(r.original_post_url || ""),
    status: r.status === "filled" ? "filled" : "open",
    tryout: r.is_tryout === true,
  };
}

/** The one event an older listing describes with its own columns. */
export function legacyEvent(opp: ListingCols): GuestEvent {
  return {
    id: LEGACY_EVENT_ID,
    name: displayValue(opp.tournament) || "",
    startDate: "", endDate: "",
    datesText: opp.dates || "",
    ageGroups: (opp.ageGroup || "").split(",").map((a) => a.trim()).filter(Boolean),
    gender: opp.gender || "",
    city: "", state: "", level: "",
    positions: opp.positionsNeeded || "",
    originalPostUrl: opp.originalPostUrl || "",
    status: opp.filledAt ? "filled" : "open",
    tryout: false,
  };
}

async function eventRows(listingId?: string): Promise<Record<string, unknown>[] | null> {
  try {
    return listingId
      ? await sql`SELECT * FROM guest_opportunity_events WHERE opportunity_id = ${listingId} ORDER BY sort_order, created_at`
      : await sql`SELECT * FROM guest_opportunity_events ORDER BY sort_order, created_at`;
  } catch (err) {
    if (isMissingSchema(err)) return null;
    throw err;
  }
}

/** All events of a listing, in the owner's order (past and filled included). */
export async function getListingEvents(opp: ListingCols): Promise<GuestEvent[]> {
  const rows = await eventRows(opp.id).catch(() => null);
  return rows && rows.length ? rows.map(rowToEvent) : [legacyEvent(opp)];
}

/** Events for many listings at once (the board). */
export async function getEventsByListing(opps: ListingCols[]): Promise<Map<string, GuestEvent[]>> {
  const rows = (await eventRows().catch(() => null)) || [];
  const byId = new Map<string, GuestEvent[]>();
  for (const r of rows) {
    const k = String(r.opportunity_id);
    if (!byId.has(k)) byId.set(k, []);
    byId.get(k)!.push(rowToEvent(r));
  }
  const out = new Map<string, GuestEvent[]>();
  for (const o of opps) out.set(o.id, byId.get(o.id) || [legacyEvent(o)]);
  return out;
}

export const openEvents = (events: GuestEvent[], listingFilled?: string | null) =>
  listingFilled ? [] : events.filter((e) => eventIsOpen(e));

/** Keep the listing's own columns in step with its first open event (search, older pages). */
function parentColumns(events: GuestEvent[]) {
  const first = events.find((e) => eventIsOpen(e)) || events[0];
  return {
    tournament: first.name,
    dates: formatEventDates(first),
    ageGroup: first.ageGroups.join(", "),
    gender: first.gender,
    positionsNeeded: first.positions || "Any",
    level: first.level,
  };
}

/** Fill the single-event columns of a listing form submission from its Events rows. */
export function applyFirstEventToListingData(data: Record<string, string>): void {
  if (!data.events) return;
  let parsed: unknown;
  try { parsed = JSON.parse(data.events); } catch { return; }
  const { events } = validateEvents(parsed);
  if (!events.length) return;
  const p = parentColumns(events);
  data.tournament = p.tournament;
  data.dates = p.dates;
  data.ageGroup = p.ageGroup;
  data.gender = p.gender;
  data.positionsNeeded = p.positionsNeeded;
  if (!data.level && p.level) data.level = p.level;
}

/**
 * Save the Events rows of a listing (insert / update / remove / reorder).
 * Newly added events run the area-alert matcher and notify followers (both still
 * behind MGP_ALERTS_SEND). The row built from an older listing's columns is not "new".
 */
export async function saveListingEvents(listingId: string, raw: unknown, opts: { created?: boolean } = {}): Promise<{ events: GuestEvent[]; added: GuestEvent[] }> {
  const { events, errors } = validateEvents(raw);
  const firstError = Object.entries(errors)[0];
  if (firstError) throw new Error(`Event ${Number(firstError[0]) + 1}: ${firstError[1]}`);

  const existing = await eventRows(listingId);
  if (existing === null) {
    // Migration not run: the listing's own columns already hold the first event.
    if (events.length > 1) throw new MigrationPendingError();
    const added = opts.created ? events : [];
    await notifyNewEvents(listingId, added);
    return { events, added };
  }
  const existingIds = new Set(existing.map((r) => String(r.id)));
  const keep = new Set<string>();
  const added: GuestEvent[] = [];
  for (const [i, e] of events.entries()) {
    const isExisting = !!e.id && existingIds.has(e.id);
    if (!isExisting) {
      const isLegacy = e.id === LEGACY_EVENT_ID;
      e.id = randomUUID();
      if (opts.created || !isLegacy) added.push(e);
    }
    keep.add(e.id);
    const vals = [e.name, e.startDate || null, e.endDate || null, e.datesText || null, e.ageGroups.join(","), e.gender || null, e.city || null, e.state || null, e.level || null, e.positions || null, e.originalPostUrl || null, e.status, i, e.tryout];
    if (isExisting) {
      await sql.query(`UPDATE guest_opportunity_events SET event_name=$1, start_date=$2, end_date=$3, dates_text=$4, age_groups=$5, gender=$6, city=$7, state=$8, level=$9, positions_needed=$10, original_post_url=$11, status=$12, sort_order=$13, is_tryout=$14, updated_at=NOW() WHERE id=$15 AND opportunity_id=$16`, [...vals, e.id, listingId]);
    } else {
      await sql.query(`INSERT INTO guest_opportunity_events (event_name, start_date, end_date, dates_text, age_groups, gender, city, state, level, positions_needed, original_post_url, status, sort_order, is_tryout, id, opportunity_id) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`, [...vals, e.id, listingId]);
    }
  }
  for (const id of existingIds) if (!keep.has(id)) await sql`DELETE FROM guest_opportunity_events WHERE id = ${id} AND opportunity_id = ${listingId}`;
  const p = parentColumns(events);
  await sql`UPDATE guest_opportunities SET tournament = ${p.tournament}, dates = ${p.dates}, age_group = ${p.ageGroup}, gender = ${p.gender}, positions_needed = ${p.positionsNeeded}, updated_at = NOW() WHERE id = ${listingId}`;
  await notifyNewEvents(listingId, added);
  return { events, added };
}

async function notifyNewEvents(listingId: string, added: GuestEvent[]): Promise<void> {
  if (!added.length) return;
  const rows = await sql`SELECT slug, team_name, city, state FROM guest_opportunities WHERE id = ${listingId} LIMIT 1`.catch(() => []);
  const l = rows[0];
  if (!l) return;
  const listing = { city: String(l.city || ""), state: String(l.state || "") };
  for (const e of added) {
    if (!eventIsOpen(e)) continue;
    const url = `${MGP_ORIGIN}/guest-play/${l.slug}#event-${e.id}`;
    const location = eventLocation(e, listing);
    await alertSubscribersAboutListing({
      kind: "team", title: `${e.name} · ${l.team_name}`, url,
      ageGroups: e.ageGroups, gender: e.gender, state: e.state || listing.state, city: e.city || (e.state ? "" : listing.city),
    });
    await notifyFollowersOfNewEvent({ listingId, club: String(l.team_name), event: e.name, dates: formatEventDates(e), location, url, gender: e.gender });
  }
}

/** Owner (or admin) marks one event filled / open again. */
export async function setEventFilled(eventId: string, userId: string, asAdmin: boolean, filled: boolean): Promise<string | null> {
  try {
    const rows = asAdmin
      ? await sql`UPDATE guest_opportunity_events e SET status = ${filled ? "filled" : "open"}, updated_at = NOW() FROM guest_opportunities o WHERE e.id = ${eventId} AND o.id = e.opportunity_id RETURNING o.slug`
      : await sql`UPDATE guest_opportunity_events e SET status = ${filled ? "filled" : "open"}, updated_at = NOW() FROM guest_opportunities o WHERE e.id = ${eventId} AND o.id = e.opportunity_id AND o.user_id = ${userId} RETURNING o.slug`;
    return rows[0] ? String(rows[0].slug) : null;
  } catch (err) {
    if (isMissingSchema(err)) throw new MigrationPendingError();
    throw err;
  }
}

/** "Request to play" counts per event id for one listing. */
export async function getRequestCountsByEvent(slug: string): Promise<Record<string, number>> {
  try {
    const rows = await sql`SELECT event_id, COUNT(*)::int AS n FROM guest_play_requests WHERE listing_kind = 'opportunity' AND listing_slug = ${slug} AND event_id IS NOT NULL GROUP BY event_id`;
    return Object.fromEntries(rows.map((r) => [String(r.event_id), Number(r.n) || 0]));
  } catch {
    return {};
  }
}

export function revalidateListing(slug: string) {
  for (const p of [`/guest-play/${slug}`, `/mgp/guest-play/${slug}`, "/guest-play", "/mgp/guest-play", "/mgp"]) revalidatePath(p);
}
