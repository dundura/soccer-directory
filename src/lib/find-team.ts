// Cards for myguestplayers.com/find-a-team "All" and "Guest play" tabs (Neil 2026-12-22).
// The Tryouts, Tournaments and Futsal tabs are the existing pages; this only builds the combined lists.
import { getFutsalTeams, getGuestOpportunities, getGuestPosts, getTournaments, getTryouts } from "@/lib/db";
import { buildBoardItems } from "@/lib/board-items";
import { isPastTryout, tryoutCard } from "@/lib/mgp-tryouts";
import { splitTournaments, tournamentCard } from "@/lib/mgp-tournaments";
import { dedupeByTitle, snmEventCards, snmTripCards, SNM_ORIGIN } from "@/lib/shared-listings";
import { metaLine } from "@/components/mgp/mgp-ui";
import type { BoardItem } from "@/app/guest-play/board";

/** Guest play openings (team listings and posts, trips abroad included) from both sites. */
export async function guestPlayTeamItems(): Promise<BoardItem[]> {
  const [opps, posts, snmTrips] = await Promise.all([getGuestOpportunities(), getGuestPosts().catch(() => []), snmTripCards()]);
  const board = (await buildBoardItems(opps, posts, [])).filter((i) => i.kind === "team");
  return [...board, ...dedupeByTitle(snmTrips, (i) => i.title, board.map((i) => i.title))];
}

/** Everything a player can join: guest play, tryouts, tournaments and futsal teams. */
export async function allTeamItems(): Promise<BoardItem[]> {
  const [guest, tryouts, opps, posts, tournaments, futsalTeams, snmTryouts, snmTourneys, snmFutsal] = await Promise.all([
    guestPlayTeamItems(), getTryouts().catch(() => []), getGuestOpportunities(), getGuestPosts().catch(() => []),
    getTournaments().catch(() => []), getFutsalTeams().catch(() => []),
    snmEventCards("tryouts"), snmEventCards("tournaments"), snmEventCards("futsal"),
  ]);
  const mgpTryouts = await buildBoardItems(opps, posts, [], { tryouts: true });
  const futsal: BoardItem[] = futsalTeams.filter((t) => t.lookingForPlayers).map((t) => {
    const loc = [t.city, t.state].filter(Boolean).join(", ");
    return {
      id: `futsal-${t.id}`, kind: "team", href: `${SNM_ORIGIN}/futsal/${t.slug}`, title: t.name,
      meta: metaLine([[t.ageGroup, t.gender].filter(Boolean).join(" "), t.positionsNeeded, loc]),
      ageGroup: t.ageGroup || "", gender: t.gender || "", location: loc, region: t.state || "", position: t.positionsNeeded || "",
      sortKey: "", featured: !!t.featured, image: t.logo || undefined, logo: !!t.logo, futsal: true,
    };
  });
  const list = [
    ...guest,
    ...mgpTryouts,
    ...tryouts.filter((t) => !isPastTryout(t)).map(tryoutCard),
    ...splitTournaments(tournaments).upcoming.map(tournamentCard),
    ...futsal,
  ];
  const key = (i: BoardItem) => `${i.title} ${i.region}`;
  const snm = dedupeByTitle([...snmTryouts, ...snmTourneys, ...snmFutsal], key, list.map(key));
  const seen = new Set<string>();
  // Featured first, then the rest in the order above.
  return [...list, ...snm].filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true)))
    .sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
}
