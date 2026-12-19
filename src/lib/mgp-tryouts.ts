// Soccer Near Me tryouts shown on myguestplayers.com (/tryouts and /tryouts/[slug], Neil 2026-12-19).
// Same approved rows as soccer-near-me.com: a tryout posted and approved there shows here with no extra step.
import type { Tryout } from "@/lib/types";
import type { BoardItem } from "@/app/guest-play/board";
import { parseEndDate } from "@/lib/listing-dates";
import { metaLine } from "@/components/mgp/mgp-ui";

/** Past once its dates have passed; dates we can't read ("Open", "April 29") count as past 90 days after posting. */
export function isPastTryout(t: Tryout): boolean {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const end = parseEndDate(t.dates);
  if (end) return end < today;
  return Date.now() - new Date(t.createdAt).getTime() > 90 * 86400000;
}

export function tryoutCard(t: Tryout): BoardItem {
  const loc = [t.city, t.state].filter(Boolean).join(", ");
  return {
    id: `tryout-${t.id}`,
    kind: "team",
    href: `/tryouts/${t.slug}`,
    title: t.name,
    meta: metaLine([t.clubName, [t.ageGroup, t.gender].filter(Boolean).join(" "), loc, t.dates]),
    ageGroup: t.ageGroup || "",
    gender: t.gender || "",
    location: loc,
    region: t.state || "",
    position: "",
    sortKey: "",
    featured: !!t.featured,
    image: t.logo || undefined,
    logo: !!t.logo,
    tryout: true,
  } as BoardItem;
}
