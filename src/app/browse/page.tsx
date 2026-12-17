// Browse (MyGuestPlayers): one board with tabs and shared filters.
import { Suspense } from "react";
import { getGuestOpportunities, getGuestPosts, getPlayerProfiles } from "@/lib/db";
import { buildBoardItems } from "@/lib/board-items";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { mgpBrowseMeta } from "@/lib/mgp-page-meta";
import { BrowseBoard } from "./browse-board";

export const revalidate = 60; // new, filled or ended listings show within a minute
export const metadata = mgpBrowseMeta();

export default async function BrowsePage() {
  const [all, posts, players] = await Promise.all([getGuestOpportunities(), getGuestPosts().catch(() => []), getPlayerProfiles().catch(() => [])]);
  const items = await buildBoardItems(all, posts, players);
  return (
    <MgpPage width="wide">
      <h1 className="text-3xl sm:text-[42px] font-extrabold tracking-tight text-primary">Search</h1>
      <p className="mt-1 mb-5 text-lg text-primary">Teams needing guest players and players looking for a team.</p>
      <Suspense>
        <BrowseBoard items={items} />
      </Suspense>
    </MgpPage>
  );
}
