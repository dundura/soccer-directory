// Board items (one card per open event, plus community posts), shared by the guest-play
// board and /browse. Server only.
import { listingHeadline } from "@/lib/listing-text";
import { locationRegion, normalizeState } from "@/lib/guest-community";
import { eventAgeGender, eventLocation, getEventsByListing, openEvents } from "@/lib/guest-events";
import { hasEnded, parseEndDate } from "@/lib/listing-dates";
import { metaLine } from "@/components/mgp/mgp-ui";
import { PLAYER_SEEKING_TEAM, TEAM_SEEKING_PLAYERS, type GuestOpportunity, type GuestPost } from "@/lib/types";
import type { BoardItem } from "@/app/guest-play/board";

function shortDate(iso: string): string {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : `Posted ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

function ageGender(age?: string, gender?: string): string {
  return [age, gender].filter(Boolean).join(" ");
}

const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

export async function buildBoardItems(all: GuestOpportunity[], allPosts: GuestPost[]): Promise<BoardItem[]> {
  // One card per OPEN event; ended and filled events (and Filled listings) leave the board.
  const eventsByListing = await getEventsByListing(all);
  const posts = allPosts.filter((p) => !p.filledAt && !hasEnded({ endsAt: p.endsAt, dates: p.eventDates }));

  const items: BoardItem[] = [];
  for (const opp of all) {
    const open = openEvents(eventsByListing.get(opp.id) || [], opp.filledAt);
    for (const ev of open) {
      const head = listingHeadline(ev.name, opp.teamName);
      const state = ev.state || opp.state;
      items.push({
        id: `opp-${opp.id}-${ev.id}`,
        kind: "team",
        // Several events: link to that event on the listing page.
        href: open.length > 1 ? `/guest-play/${opp.slug}#event-${ev.id}` : `/guest-play/${opp.slug}`,
        // Heading = event name (or team name); one line under it: team · age · location.
        title: head.title,
        meta: metaLine([head.subtitle, eventAgeGender(ev), eventLocation(ev, { city: opp.city, state: opp.state }, true)]),
        ageGroup: ev.ageGroups[0] || "",
        ageGroups: ev.ageGroups,
        gender: ev.gender || "",
        location: [ev.city || (ev.state ? "" : opp.city), state, opp.country].filter(Boolean).join(", "),
        region: normalizeState(state) || state || "",
        position: ev.positions || "",
        sortKey: (opp.featured ? "1" : "0") + (opp.createdAt ? new Date(opp.createdAt).toISOString() : "") + String(99 - open.indexOf(ev)).padStart(2, "0"),
        follow: { listingId: opp.id, name: opp.teamName, href: `/guest-play/${opp.slug}#follow` },
        createdAt: opp.createdAt ? new Date(opp.createdAt).toISOString() : "",
        startDate: ev.startDate || "",
        endDate: ev.endDate || iso(parseEndDate(ev.datesText)),
      });
    }
  }
  for (const post of posts) {
    const kind = post.category === TEAM_SEEKING_PLAYERS ? "team" : post.category === PLAYER_SEEKING_TEAM ? "player" : null;
    if (!kind) continue; // older forum categories are not listed on the board (individual post pages still open)
    const structured = kind === "team"
      ? metaLine([listingHeadline(post.eventName, post.title).subtitle, ageGender(post.ageGroup, post.gender), post.location])
      : metaLine([ageGender(post.ageGroup, post.gender), post.level, post.location, post.eventName]);
    items.push({
      id: `post-${post.id}`,
      kind,
      href: `/guest-play/posts/${post.slug}`,
      title: kind === "team" ? listingHeadline(post.eventName, post.title).title : post.title,
      meta: structured || shortDate(post.createdAt),
      ageGroup: post.ageGroup || "",
      gender: post.gender || "",
      location: post.location || "",
      region: locationRegion(post.location),
      position: post.position || "",
      sortKey: (post.isPinned ? "1" : "0") + new Date(post.createdAt).toISOString(),
      createdAt: new Date(post.createdAt).toISOString(),
      endDate: post.endsAt ? String(post.endsAt).slice(0, 10) : iso(parseEndDate(post.eventDates)),
    });
  }
  items.sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1));
  return items;
}
