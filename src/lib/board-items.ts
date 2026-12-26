// Board items (one card per open event, plus community posts), shared by the guest-play
// board and /browse. Server only.
import { listingHeadline, plainText } from "@/lib/listing-text";
import { locationRegion, normalizeState } from "@/lib/guest-community";
import { eventAgeGender, eventLocation, getEventsByListing, openEvents } from "@/lib/guest-events";
import { hasEnded, parseEndDate } from "@/lib/listing-dates";
import { metaLine } from "@/components/mgp/mgp-ui";
import { PLAYER_SEEKING_TEAM, TEAM_SEEKING_PLAYERS, type GuestOpportunity, type GuestPost, type PlayerProfile } from "@/lib/types";
import type { BoardItem } from "@/app/guest-play/board";
import { playerAvatarSrc } from "@/lib/mgp-avatars";
import { playerProfileFrame, postFrame, quickFrame, teamFrame } from "@/lib/listing-frame";
import { getLiveQuickPosts } from "@/lib/mgp-quick-posts";
import type { QuickPost } from "@/lib/quick-posts-shared";

function shortDate(iso: string): string {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? "" : `Posted ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}

function ageGender(age?: string, gender?: string): string {
  return [age, gender].filter(Boolean).join(" ");
}

const short = (t?: string | null) => { const x = plainText(t || ""); return x ? (x.length > 160 ? x.slice(0, 157).trimEnd() + "..." : x) : undefined; };

const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

/** A Quick Post as a board card (Neil 2026-12-25: quick posts go onto the board, not their own area).
 *  Team looking for players -> Opportunities; player/parent looking for a team -> Players. */
export function quickPostBoardItem(q: QuickPost): BoardItem {
  const kind: "team" | "player" = q.kind === "player" ? "player" : "team"; // anything unclear shows on Opportunities
  const location = [q.city, q.states.join(", ")].filter(Boolean).join(", ");
  const ages = q.ages.join(", ");
  const gender = kind === "player" ? (q.gender === "Boys" ? "Male" : q.gender === "Girls" ? "Female" : q.gender) : q.gender;
  const meta = metaLine([kind === "team" ? q.teamName : undefined, ageGender(ages, gender), location]);
  const created = iso2(q.createdAt);
  return {
    id: `quick-${q.id}`,
    kind,
    href: `/quick-posts/${q.id}`, // the Quick Post page keeps its reply form
    title: q.title,
    meta: meta || shortDate(q.createdAt),
    ageGroup: q.ages[0] || "",
    ageGroups: q.ages,
    gender: q.gender || "",
    location,
    region: q.states[0] || "",
    position: "",
    showcase: kind === "team" && /showcase/i.test(q.message),
    image: kind === "player" ? playerAvatarSrc({ gender: q.gender }) : undefined,
    avatar: kind === "player" && !!playerAvatarSrc({ gender: q.gender }),
    blurb: short(q.message),
    sortKey: "0" + created,
    createdAt: created,
    endDate: iso(parseEndDate(q.eventDates)),
    frame: quickFrame(q),
  };
}

const iso2 = (v: string) => { const d = new Date(v); return isNaN(d.getTime()) ? "" : d.toISOString(); };

/** tryouts: only tryout events/posts (the /tryouts page); otherwise tryouts are left out.
 *  quickPosts: live Quick Posts to mix in (guest play only); fetched here when not given. */
export async function buildBoardItems(all: GuestOpportunity[], allPosts: GuestPost[], players: PlayerProfile[] = [], opts: { tryouts?: boolean; quickPosts?: QuickPost[] } = {}): Promise<BoardItem[]> {
  const wantTryouts = !!opts.tryouts;
  if (wantTryouts) players = [];
  // Live Quick Posts (not deleted, filled or expired) are guest-play board posts too (Neil 2026-12-25).
  const quickPosts = wantTryouts ? [] : opts.quickPosts ?? (await getLiveQuickPosts().catch(() => []));
  // One card per OPEN event; ended and filled events (and Filled listings) leave the board.
  const eventsByListing = await getEventsByListing(all);
  const posts = allPosts.filter((p) => !p.filledAt && !hasEnded({ endsAt: p.endsAt, dates: p.eventDates }) && !!p.tryout === wantTryouts); // tryout posts show on /tryouts only, not guest play (Neil 2026-12-23)

  const items: BoardItem[] = [];
  for (const opp of all) {
    const open = openEvents(eventsByListing.get(opp.id) || [], opp.filledAt).filter((e) => !!e.tryout === wantTryouts);
    if (!wantTryouts) {
      // Guest play: one card per listing (Neil 2026-12-26): the next open event leads, "+N more" for the rest.
      if (!open.length) continue;
      const evs = [...open].sort((a, b) => (a.startDate || a.endDate || "9999").localeCompare(b.startDate || b.endDate || "9999"));
      const ev = evs[0];
      const state = ev.state || opp.state;
      const genders = [...new Set(evs.map((e) => e.gender).filter(Boolean))];
      const ranges = evs.map((e) => [e.startDate || "", e.endDate || iso(parseEndDate(e.datesText))] as [string, string]);
      items.push({
        id: `opp-${opp.id}`,
        kind: "team",
        href: `/guest-play/${opp.slug}`,
        title: opp.teamName,
        meta: metaLine([listingHeadline(ev.name, opp.teamName).title, eventAgeGender(ev), eventLocation(ev, { city: opp.city, state: opp.state }, true)]),
        ageGroup: ev.ageGroups[0] || "",
        ageGroups: [...new Set(evs.flatMap((e) => e.ageGroups))],
        gender: genders.length > 1 ? "Coed" : genders[0] || "",
        location: [ev.city || (ev.state ? "" : opp.city), state, opp.country].filter(Boolean).join(", "),
        region: normalizeState(state) || state || "",
        position: evs.map((e) => e.positions).filter(Boolean).join(", "),
        featured: !!opp.featured,
        image: opp.logo || undefined,
        logo: !!opp.logo,
        blurb: short(opp.description),
        sortKey: (opp.featured ? "1" : "0") + (opp.createdAt ? new Date(opp.createdAt).toISOString() : ""),
        follow: { listingId: opp.id, name: opp.teamName, href: `/guest-play/${opp.slug}#follow` },
        createdAt: opp.createdAt ? new Date(opp.createdAt).toISOString() : "",
        startDate: ev.startDate || "",
        endDate: ev.endDate || iso(parseEndDate(ev.datesText)),
        ranges: evs.length > 1 ? ranges : undefined,
        frame: teamFrame({ events: evs, level: opp.level, city: opp.city, state: opp.state, country: opp.country, description: opp.description }),
      });
      continue;
    }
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
        featured: !!opp.featured,
        image: opp.logo || undefined, // team logo only; the MyGuestPlayers mark when none (Neil 2026-12-17)
        logo: !!opp.logo,
        tryout: wantTryouts,
        blurb: short(opp.description),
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
      : metaLine([ageGender(post.ageGroup, post.gender === "Boys" ? "Male" : post.gender === "Girls" ? "Female" : post.gender), post.position, post.location]);
    items.push({
      id: `post-${post.id}`,
      kind,
      href: `/guest-play/posts/${post.slug}`,
      title: kind === "team" && wantTryouts ? listingHeadline(post.eventName, post.title).title : post.title,
      meta: structured || shortDate(post.createdAt),
      ageGroup: post.ageGroup || "",
      gender: post.gender || "",
      location: post.location || "",
      region: locationRegion(post.location),
      position: post.position || "",
      trip: /^abroad$/i.test((post.location || "").trim()),
      showcase: kind === "team" && /showcase/i.test(`${post.eventName || ""} ${post.title || ""}`),
      featured: !!post.isPinned,
      // Player with no photo: the avatar they picked, else the one matching the post's gender (Neil 2026-12-23);
      // neither -> the card's default photo. Teams keep the default photo.
      image: post.photos?.[0] || (kind === "player" ? playerAvatarSrc(post) : undefined),
      avatar: !post.photos?.[0] && kind === "player" && !!playerAvatarSrc(post),
      tryout: wantTryouts,
      blurb: short(post.body),
      sortKey: (post.isPinned ? "1" : "0") + new Date(post.createdAt).toISOString(),
      createdAt: new Date(post.createdAt).toISOString(),
      endDate: post.endsAt ? String(post.endsAt).slice(0, 10) : iso(parseEndDate(post.eventDates)),
      frame: wantTryouts ? undefined : postFrame({ kind, ...post }),
    });
  }
  // Guest Player Listings (player profiles open to guest play) are players on the board too (Neil 2026-12-17).
  for (const pl of players) {
    if (!pl.availableForGuestPlay) continue;
    const loc = [pl.city, pl.state].filter(Boolean).join(", ");
    const created = pl.createdAt ? new Date(pl.createdAt).toISOString() : "";
    items.push({
      id: `player-${pl.id}`,
      kind: "player",
      href: `/players/${pl.slug}`,
      title: pl.playerName,
      meta: metaLine([ageGender(pl.birthYear, pl.gender), [pl.position, pl.secondaryPosition].filter(Boolean).join(" / "), pl.league, loc]),
      ageGroup: pl.birthYear || "",
      gender: pl.gender || "",
      location: loc,
      region: locationRegion(loc),
      position: pl.position || "",
      featured: !!pl.featured,
      image: pl.teamPhoto || pl.previewImage || playerAvatarSrc({ gender: pl.gender }),
      avatar: !(pl.teamPhoto || pl.previewImage) && !!playerAvatarSrc({ gender: pl.gender }),
      blurb: short(pl.description),
      sortKey: (pl.featured ? "1" : "0") + created,
      createdAt: created,
      frame: playerProfileFrame(pl),
    });
  }
  for (const q of quickPosts) items.push(quickPostBoardItem(q));
  items.sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1));
  return items;
}

/** The home page shows three of each kind: featured first, then the newest (Neil 2026-12-17). */
export function homePicks(items: BoardItem[], per = 3, day = new Date().toISOString().slice(0, 10)): BoardItem[] {
  void day; // was a daily shuffle; now newest first (Neil 2026-12-17)
  const newest = (arr: BoardItem[]) => [...arr].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
  const pick = (kind: "team" | "player") => {
    const all = items.filter((i) => i.kind === kind && !i.trip && !i.tryout); // home: guest play only, no trips (Neil 2026-12-19)
    const ranked = [...newest(all.filter((i) => i.featured)), ...newest(all.filter((i) => !i.featured))];
    // Featured players: ones with a photo always come first (Neil 2026-12-19).
    // Then players with an avatar (Neil 2026-12-23), then the rest.
    if (kind === "player") return [...ranked.filter((i) => i.image && !i.avatar), ...ranked.filter((i) => i.avatar), ...ranked.filter((i) => !i.image)].slice(0, per);
    return ranked.slice(0, per);
  };
  return [...pick("team"), ...pick("player")].map((i) => ({ ...i, blurb: undefined })); // home: title and sub line only (Neil 2026-12-17)
}
