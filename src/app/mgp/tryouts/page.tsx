// myguestplayers.com/tryouts: clubs and teams offering permanent roster spots (Neil 2026-12-17).
// Lists the approved tryout listings from Soccer Near Me in the MyGuestPlayers look.
import type { Metadata } from "next";
import { getGuestOpportunities, getGuestPosts, getTryouts } from "@/lib/db";
import { buildBoardItems } from "@/lib/board-items";
import { MgpPage, metaLine, TryoutNote } from "@/components/mgp/mgp-ui";
import { Column, type BoardItem } from "@/app/guest-play/board";

export const revalidate = 300;
export const metadata: Metadata = {
  title: { absolute: "Tryouts | MyGuestPlayers" },
  description: "Youth soccer clubs and teams holding tryouts for permanent roster spots.",
  alternates: { canonical: "https://myguestplayers.com/tryouts" },
};

export default async function MgpTryoutsPage() {
  const [tryouts, opps, posts] = await Promise.all([getTryouts().catch(() => []), getGuestOpportunities(), getGuestPosts().catch(() => [])]);
  // Tryout events and team posts marked "We offer tryouts" come first.
  const mgpTryouts = await buildBoardItems(opps, posts, [], { tryouts: true });
  const items: BoardItem[] = [...mgpTryouts, ...tryouts.map((t) => {
    const loc = [t.city, t.state].filter(Boolean).join(", ");
    return {
      id: `tryout-${t.id}`,
      kind: "team",
      href: `https://www.soccer-near-me.com/tryouts/${t.slug}`,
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
    } as BoardItem;
  })];
  return (
    <MgpPage width="wide">
      <div className="mx-auto max-w-[1180px]">
        <h1 className="text-3xl sm:text-[42px] font-extrabold tracking-tight text-primary">Tryouts</h1>
        <p className="mt-1 text-lg text-primary">Clubs and teams offering permanent roster spots.</p>
        <TryoutNote className="mt-4 mb-6" />
        <Column heading="Upcoming tryouts" items={items} emptyText="No tryouts listed yet." striped />
      </div>
    </MgpPage>
  );
}
