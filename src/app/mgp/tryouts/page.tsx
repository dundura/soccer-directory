// myguestplayers.com/tryouts: clubs and teams offering permanent roster spots (Neil 2026-12-17).
// Lists the approved tryout listings from Soccer Near Me in the MyGuestPlayers look.
import type { Metadata } from "next";
import { getGuestOpportunities, getGuestPosts, getTryouts } from "@/lib/db";
import { buildBoardItems } from "@/lib/board-items";
import { parseEndDate } from "@/lib/listing-dates";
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
  // Upcoming first, then a "Previous tryouts" section (Neil 2026-12-17). A tryout is past once its
  // dates have passed; dates we can't read ("Open", "April 29") count as past 90 days after posting.
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const isPast = (t: (typeof tryouts)[number]) => {
    const end = parseEndDate(t.dates);
    if (end) return end < today;
    return Date.now() - new Date(t.createdAt).getTime() > 90 * 86400000;
  };
  const toItem = (t: (typeof tryouts)[number]): BoardItem => {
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
  };
  const items: BoardItem[] = [...mgpTryouts, ...tryouts.filter((t) => !isPast(t)).map(toItem)];
  const previous: BoardItem[] = tryouts.filter(isPast).map((t) => ({ ...toItem(t), past: true }));
  return (
    <MgpPage width="wide">
      <div className="mx-auto max-w-[1180px]">
        <h1 className="text-3xl sm:text-[42px] font-extrabold tracking-tight text-primary">Tryouts</h1>
        <p className="mt-1 text-lg text-primary">Clubs and teams offering permanent roster spots.</p>
        <TryoutNote className="mt-4 mb-6" />
        <Column heading="Upcoming tryouts" items={items} emptyText="No upcoming tryouts right now." striped pageSize={10} />
        {previous.length > 0 && (
          <div className="mt-10 border-t-2 border-gray-200 pt-8">
            <p className="-mb-2 text-[15px] text-muted">These dates have passed. You can still contact the club about future tryouts.</p>
            <Column heading="Previous tryouts" items={previous} emptyText="" striped pageSize={10} />
          </div>
        )}
      </div>
    </MgpPage>
  );
}
