// One record, shown on both sites (Neil 2026-12-22): listings created on Soccer Near Me show in the
// matching MyGuestPlayers section, and MyGuestPlayers listings show on the matching Soccer Near Me page.
// Nothing is copied; each card links to the record's own page on the site it was made on. Server only.
//   Tournaments: the same `tournaments` table on both sites (no work here).
//   SNM club/team events (listing_events: Tournament, Futsal, Tryout) -> MGP /tournaments, /futsal, /tryouts.
//   SNM international trips -> MGP Browse "International trips" tab and the home trips row.
//   MGP guest play listings that mention futsal -> SNM /futsal; MGP tryout events/posts -> SNM /tryouts;
//   MGP trips abroad -> SNM /international-trips.
import { getGuestOpportunities, getGuestPosts, getInternationalTrips } from "@/lib/db";
import { buildBoardItems } from "@/lib/board-items";
import { getDirectoryEventItems } from "@/lib/directory-events";
import type { DirectoryKey } from "@/lib/event-types";
import { parseEndDate } from "@/lib/listing-dates";
import { normalizeState } from "@/lib/guest-community";
import { MGP_ORIGIN } from "@/lib/mgp-metadata";
import { metaLine } from "@/components/mgp/mgp-ui";
import type { BoardItem } from "@/app/guest-play/board";
import type { DirItem } from "@/components/snm/directory-view";
import type { InternationalTrip } from "@/lib/types";

export const SNM_ORIGIN = "https://www.soccer-near-me.com";

/** Same event posted twice (once per site): compare titles without case, spaces or punctuation. */
export const sameTitleKey = (s?: string | null) => (s || "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** Drop items whose title is already in `seen` (or earlier in the list). */
export function dedupeByTitle<T>(items: T[], title: (x: T) => string | undefined, seen: Iterable<string | undefined | null> = []): T[] {
  const keys = new Set([...seen].map(sameTitleKey).filter(Boolean));
  return items.filter((x) => {
    const k = sameTitleKey(title(x));
    if (!k) return true;
    if (keys.has(k)) return false;
    keys.add(k);
    return true;
  });
}

const abs = (origin: string, href: string) => (/^https?:\/\//.test(href) ? href : `${origin}${href.startsWith("/") ? "" : "/"}${href}`);

// ---------- Soccer Near Me -> MyGuestPlayers ----------

/** Upcoming SNM club/team events of a directory type, as MyGuestPlayers cards (link to soccer-near-me.com/event/...). */
export async function snmEventCards(dir: DirectoryKey): Promise<BoardItem[]> {
  const rows = await getDirectoryEventItems(dir);
  return rows.map((d) => {
    const [when, who] = d.facts || [];
    const state = d.values.state || "";
    return {
      id: `snm-${d.id}`,
      kind: "team",
      href: abs(SNM_ORIGIN, d.href),
      title: d.name,
      meta: metaLine([d.kind, who, d.place, when]),
      ageGroup: d.values.age || "",
      gender: d.values.gender || "",
      location: d.place || "",
      region: normalizeState(state) || state,
      position: "",
      sortKey: "",
      featured: false,
      image: d.logo || d.image || undefined,
      logo: !!d.logo,
      tournament: dir === "tournaments",
      tryout: dir === "tryouts",
      futsal: dir === "futsal" || /futsal/i.test(d.text),
      blurb: d.snippet || undefined,
    } satisfies BoardItem;
  });
}

function tripEnded(t: InternationalTrip): boolean {
  const end = parseEndDate(t.dates);
  if (!end) return false;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return end < today;
}

/** Upcoming SNM international trips as MyGuestPlayers trip cards (Browse "International trips" tab). */
export async function snmTripCards(): Promise<BoardItem[]> {
  const trips = await getInternationalTrips().catch(() => [] as InternationalTrip[]);
  return trips.filter((t) => !tripEnded(t)).map((t) => {
    const created = t.createdAt ? new Date(t.createdAt).toISOString() : "";
    const end = parseEndDate(t.dates);
    return {
      id: `snm-trip-${t.id}`,
      kind: "team",
      href: `${SNM_ORIGIN}/international-trips/${t.slug}`,
      title: t.tripName,
      meta: metaLine([t.organizer, [t.ageGroup, t.gender].filter(Boolean).join(" "), t.destination, t.dates]),
      ageGroup: t.ageGroup || "",
      gender: t.gender || "",
      location: t.destination || "",
      region: "",
      position: "",
      trip: true,
      featured: !!t.featured,
      image: t.logo || t.teamPhoto || t.imageUrl || undefined,
      logo: !!t.logo,
      sortKey: (t.featured ? "1" : "0") + created,
      createdAt: created,
      endDate: end ? end.toISOString().slice(0, 10) : "",
    } satisfies BoardItem;
  });
}

// ---------- MyGuestPlayers -> Soccer Near Me ----------

type MgpFor = "futsal" | "tryouts" | "trips";

/** Open MyGuestPlayers team listings for an SNM directory page, as SNM cards (link to myguestplayers.com). */
export async function mgpCardsForSnm(want: MgpFor): Promise<DirItem[]> {
  try {
    const [opps, posts] = await Promise.all([getGuestOpportunities(), getGuestPosts().catch(() => [])]);
    const items = await buildBoardItems(opps, posts, [], { tryouts: want === "tryouts" });
    const picked = items.filter((i) => i.kind === "team" && !i.past && (want === "futsal" ? i.futsal : want === "trips" ? i.trip : true));
    const label = want === "tryouts" ? "Tryout" : want === "trips" ? "International trip" : "Futsal · Guest players";
    return picked.map((i) => {
      const ages = (i.ageGroups?.length ? i.ageGroups : [i.ageGroup]).filter(Boolean).join(", ");
      const state = i.region || "";
      return {
        id: `mgp-${i.id}`,
        href: abs(MGP_ORIGIN, i.href),
        name: i.title,
        kind: `${label} · MyGuestPlayers`,
        place: i.location || undefined,
        facts: [[ages, i.gender].filter(Boolean).join(" "), i.position, i.endDate ? `Until ${i.endDate}` : ""].filter(Boolean),
        snippet: i.blurb,
        image: i.logo ? null : i.image || null,
        logo: i.logo ? i.image || null : null,
        featured: !!i.featured,
        icon: want === "tryouts" ? "calendar-check" : want === "trips" ? "plane" : "target",
        text: [i.title, i.meta, i.location, i.blurb].filter(Boolean).join(" ").toLowerCase(),
        values: {
          state, city: "", gender: i.gender, age: i.ageGroup, level: "", past: "current",
          recruiting: "yes", region: "US", type: want === "tryouts" ? "Tryout" : "",
        },
      } satisfies DirItem;
    });
  } catch {
    return [];
  }
}
