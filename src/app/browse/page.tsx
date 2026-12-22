// Browse (MyGuestPlayers): one board with tabs and shared filters (redesign look, Neil 2026-12-19).
import { Suspense } from "react";
import { getGuestOpportunities, getGuestPosts, getPlayerProfiles } from "@/lib/db";
import { buildBoardItems } from "@/lib/board-items";
import { AGE_GROUPS } from "@/lib/guest-community";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { mgpBrowseMeta } from "@/lib/mgp-page-meta";
import { BrowseBoard, BrowseBoardStatic } from "./browse-board";
import { snmTripCards } from "@/lib/shared-listings";

export const revalidate = 60; // new, filled or ended listings show within a minute
export const metadata = mgpBrowseMeta();

export default async function BrowsePage() {
  const [all, posts, players, snmTrips] = await Promise.all([getGuestOpportunities(), getGuestPosts().catch(() => []), getPlayerProfiles().catch(() => []), snmTripCards()]);
  // International trips listed on Soccer Near Me show in the trips tab too (one record, both sites).
  const items = [...(await buildBoardItems(all, posts, players)), ...snmTrips];
  const states = [...new Set(items.map((i) => i.region).filter(Boolean))].sort();
  const present = new Set(items.flatMap((i) => (i.ageGroups?.length ? i.ageGroups : [i.ageGroup])).filter(Boolean));
  const ages = AGE_GROUPS.filter((a) => present.has(a));
  return (
    <MgpPage bare>
      {/* Fallback = the same list, server-rendered, so search engines see every listing (Neil, 2026-12-17). */}
      <Suspense fallback={<BrowseBoardStatic items={items} states={states} ages={ages} />}>
        <BrowseBoard items={items} states={states} ages={ages} />
      </Suspense>
    </MgpPage>
  );
}
