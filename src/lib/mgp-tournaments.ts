// Tournaments on myguestplayers.com (/tournaments, Neil 2026-12-22). Same approved rows as
// soccer-near-me.com/tournaments: a tournament director adds one on either site and it shows on both.
import type { Tournament } from "@/lib/types";
import type { BoardItem } from "@/app/guest-play/board";
import { parseEndDate } from "@/lib/listing-dates";
import { metaLine } from "@/components/mgp/mgp-ui";
import { normalizeState } from "@/lib/guest-community";

/** Futsal listings: anything whose name, format or text says futsal. */
export const isFutsalText = (...parts: (string | null | undefined)[]) => /futsal/i.test(parts.filter(Boolean).join(" "));

export const isFutsalTournament = (t: Tournament) => isFutsalText(t.name, t.format, t.level, t.description);

/** Past once its dates have passed; dates we can't read count as past 180 days after posting. */
export function isPastTournament(t: Tournament): boolean {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const end = parseEndDate(t.dates);
  if (end) return end < today;
  return Date.now() - new Date(t.createdAt).getTime() > 180 * 86400000;
}

export function tournamentCard(t: Tournament): BoardItem {
  const loc = [t.city?.trim(), t.state?.trim()].filter(Boolean).join(", ");
  const end = parseEndDate(t.dates);
  return {
    id: `tournament-${t.id}`,
    kind: "team",
    href: `/tournaments/${t.slug}`,
    title: (t.name || "").trim(),
    meta: metaLine([[t.ageGroups, t.gender].filter(Boolean).join(" "), loc, t.dates]),
    ageGroup: "",
    gender: t.gender || "",
    location: loc,
    region: normalizeState(t.state) || t.state || "",
    position: "",
    sortKey: end ? end.toISOString() : "9999",
    featured: !!t.featured,
    image: t.logo || undefined,
    logo: !!t.logo,
    tournament: true,
    futsal: isFutsalTournament(t),
    createdAt: t.createdAt ? new Date(t.createdAt).toISOString() : "",
  };
}

/** Upcoming first (soonest first), then past ones. */
export function splitTournaments(list: Tournament[]): { upcoming: Tournament[]; past: Tournament[] } {
  const key = (t: Tournament) => parseEndDate(t.dates)?.getTime() ?? Number.MAX_SAFE_INTEGER;
  const upcoming = list.filter((t) => !isPastTournament(t)).sort((a, b) => Number(b.featured) - Number(a.featured) || key(a) - key(b));
  const past = list.filter(isPastTournament).sort((a, b) => key(b) - key(a));
  return { upcoming, past };
}
