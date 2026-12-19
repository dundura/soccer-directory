// Current events for a club or team profile, gathered from the records the site already has:
//  1. listing_events rows the owner added with "Add event" (linked by listing type + id),
//  2. approved tryouts linked to the profile (see getTryoutsForListing),
//  3. tryouts, camps, tournaments, scrimmages, futsal teams and special events whose optional
//     profile_type/profile_id link points at this profile,
//  4. a team's schedule entries only when the team runs them (tryout, camp, clinic, practice).
// Ended events are dropped; the rest are sorted by start day, undated ones last.
import { getListingEvents, getTryoutsForListing, getListingsLinkedToProfile, type LinkedListingRow } from "./db";
import type { TeamEvent } from "./types";
import { safeHttpUrl } from "./safe-url";
import { parseDayRange, dayRangeEnded, formatDayRange, todayIso, type DayRange } from "./event-dates";

const OWN_SCHEDULE_TYPES = /^(tryouts?|id camp|camps?|clinic|open practice|practice|training)$/i;

export type ProfileEvent = {
  key: string;
  title: string;
  href?: string;          // the event's own page, when it has one
  kind?: string;          // shown only when the title does not already say it
  who?: string;           // player eligibility, e.g. "U12 Boys"
  when?: string;
  time?: string;
  price?: string;
  location?: string;
  description?: string;
  registerUrl?: string;
  website?: string;
  flyer?: string;
  start?: string;
};

/** Accepts "example.com" as well as full URLs; returns null for anything unsafe. */
export function webUrl(url?: string | null): string | null {
  const u = (url || "").trim();
  if (!u) return null;
  return safeHttpUrl(/^https?:\/\//i.test(u) ? u : `https://${u}`);
}

const blank = (s?: string | null) => {
  const t = (s || "").trim();
  return /^(?:undefined|null|n\/a|none|tbd|tba|unknown|-+)$/i.test(t) ? "" : t;
};

/** Owner text can hold simple HTML from the rich editor; events show it as plain paragraphs. */
const plain = (s?: string | null) => blank(
  (s || "").replace(/<\/(p|div|li|h\d)>|<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"')
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n"),
);

const yearOf = (d?: string) => {
  const y = d ? new Date(d).getFullYear() : NaN;
  return Number.isFinite(y) ? y : undefined;
};

/** Drops a leading copy of the profile name ("Terryville SC Open Tryout" -> "Open Tryout"). */
function eventTitle(title: string, profileName: string): string {
  const t = title.trim();
  const n = profileName.trim();
  if (n && t.toLowerCase().startsWith(n.toLowerCase() + " ")) {
    const rest = t.slice(n.length).replace(/^[\s:–—|-]+/, "").trim();
    if (rest.length > 2) return rest;
  }
  return t;
}

function joinWho(age?: string, gender?: string) {
  const a = blank(age), g = blank(gender);
  if (!a) return g;
  if (!g || a.toLowerCase().includes(g.toLowerCase())) return a;
  return `${a} ${g}`;
}

const LINKED: Record<LinkedListingRow["table"], { path: string; name: string; kind: string; kindField?: string }> = {
  tryouts: { path: "tryouts", name: "name", kind: "Tryout", kindField: "tryout_type" },
  camps: { path: "camps", name: "name", kind: "Camp", kindField: "camp_type" },
  tournaments: { path: "tournaments", name: "name", kind: "Tournament" },
  scrimmages: { path: "scrimmages", name: "team_name", kind: "Scrimmage" },
  futsal_teams: { path: "futsal", name: "name", kind: "Futsal" },
  special_events: { path: "special-events", name: "name", kind: "Event", kindField: "event_type" },
};

export async function getProfileEvents(opts: {
  listingType: "club" | "team";
  listingId: string;
  name: string;
  state: string;
  ownerId: string | null;
  teamEvents?: TeamEvent[];
  teamUpdatedAt?: string;
  teamSlug?: string;
}): Promise<ProfileEvent[]> {
  const today = todayIso();
  const [owned, tryouts, linked] = await Promise.all([
    getListingEvents(opts.listingType, String(opts.listingId)).catch(() => []),
    getTryoutsForListing(opts.name, opts.state, opts.ownerId).catch(() => []),
    getListingsLinkedToProfile(opts.listingType, String(opts.listingId)).catch(() => [] as LinkedListingRow[]),
  ]);

  const out: (ProfileEvent & { range: DayRange })[] = [];

  for (const e of owned) {
    const start = (e.eventDate || "").trim();
    const end = (e.endDate || "").trim();
    const range = parseDayRange(end ? `${start} ${end}` : start, yearOf(e.createdAt));
    const iso = /^\d{4}-\d{2}-\d{2}$/.test(start);
    const title = eventTitle(e.title, opts.name);
    const kind = blank(e.eventType);
    out.push({
      key: `le-${e.id}`,
      title,
      href: `/event/${e.slug || e.id}`,
      kind: kind && kind !== "Other" && !title.toLowerCase().includes(kind.toLowerCase()) ? kind : undefined,
      who: joinWho(e.ages, e.gender),
      when: iso ? formatDayRange(range) : blank(e.eventDate),
      time: blank(e.eventTime),
      price: blank(e.price),
      location: [blank(e.location), blank(e.address)].filter(Boolean).join(", ") || undefined,
      description: plain(e.description),
      registerUrl: webUrl(e.registerUrl) || undefined,
      website: webUrl(e.website) || undefined,
      flyer: webUrl(e.previewImage) || undefined,
      range,
    });
  }

  // Directory listings explicitly linked to this profile (profile_type/profile_id).
  const seenTryouts = new Set(tryouts.map((t) => t.id));
  for (const { table, row } of linked) {
    const g = (k: string) => (row[k] === null || row[k] === undefined ? undefined : String(row[k]));
    if (table === "tryouts" && seenTryouts.has(String(row.id))) continue;
    if (row.is_past === true) continue;
    const meta = LINKED[table];
    const name = g(meta.name) || "";
    if (!name) continue;
    const range = parseDayRange(g("dates"), yearOf(g("created_at")));
    const title = eventTitle(name, opts.name);
    const kind = (meta.kindField && blank(g(meta.kindField))) || meta.kind;
    out.push({
      key: `${table}-${String(row.id)}`,
      title,
      href: `/${meta.path}/${g("slug")}`,
      kind: title.toLowerCase().includes(kind.toLowerCase()) ? undefined : kind,
      who: joinWho(g("age_group") || g("age_groups") || g("age_range"), g("gender")),
      when: blank(g("dates")) || blank(g("availability")),
      time: blank(g("time")),
      price: blank(g("cost") || g("price") || g("entry_fee")),
      location: blank(g("location")) || [blank(g("city")), blank(g("state"))].filter(Boolean).join(", "),
      description: plain(g("description")),
      registerUrl: webUrl(g("registration_url")) || undefined,
      website: webUrl(g("website")) || undefined,
      range,
    });
  }

  for (const t of tryouts) {
    if (t.isPast) continue;
    const range = parseDayRange(t.dates, yearOf(t.createdAt));
    const title = eventTitle(t.name, opts.name);
    const kind = blank(t.tryoutType) || "Tryout";
    out.push({
      key: `tr-${t.id}`,
      title,
      href: `/tryouts/${t.slug}`,
      kind: title.toLowerCase().includes(kind.toLowerCase()) || /try ?out/i.test(title) ? undefined : kind,
      who: joinWho(t.ageGroup, t.gender),
      when: blank(t.dates),
      time: blank(t.time),
      price: blank(t.cost),
      location: blank(t.location) || [blank(t.city), blank(t.state)].filter(Boolean).join(", "),
      description: plain(t.description),
      registerUrl: webUrl(t.registrationUrl) || undefined,
      website: webUrl(t.website) || undefined,
      range,
    });
  }

  (opts.teamEvents || []).forEach((e, i) => {
    const pageHref = opts.teamSlug ? `/teams/${opts.teamSlug}/events/${i}` : undefined;
    const name = blank(e?.name);
    if (!name) return;
    const kind = blank(e.type);
    // Only events the team runs itself. Tournaments, showcases and games on the team's
    // schedule are events it plays in, so they never show as the team's events.
    if (!OWN_SCHEDULE_TYPES.test(kind)) return;
    const range = parseDayRange(e.date, yearOf(opts.teamUpdatedAt));
    out.push({
      key: `te-${i}`,
      title: name,
      href: pageHref,
      kind: kind && !name.toLowerCase().includes(kind.toLowerCase()) ? kind : undefined,
      when: blank(e.date),
      location: blank(e.location),
      range,
    });
  });

  return out
    .filter((e) => !dayRangeEnded(e.range, today))
    .sort((a, b) => (a.range.start || "9999").localeCompare(b.range.start || "9999") || a.title.localeCompare(b.title))
    .map(({ range, ...e }) => ({ ...e, start: range.start }));
}


/** One entry of a team's own schedule (by its position), only if it is an event the team runs. */
export function scheduleEventAt(events: TeamEvent[] | string | null | undefined, i: number): TeamEvent | null {
  let list: TeamEvent[] = [];
  try { list = Array.isArray(events) ? events : events ? JSON.parse(events) : []; } catch { list = []; }
  const e = Number.isInteger(i) && i >= 0 ? list[i] : undefined;
  if (!e || !blank(e.name) || !OWN_SCHEDULE_TYPES.test(blank(e.type))) return null;
  return e;
}
