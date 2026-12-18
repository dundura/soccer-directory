// Browse (MyGuestPlayers): one board with tabs and shared filters.
import { Suspense } from "react";
import { getGuestOpportunities, getGuestPosts, getPlayerProfiles } from "@/lib/db";
import { buildBoardItems } from "@/lib/board-items";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { mgpBrowseMeta } from "@/lib/mgp-page-meta";
import { BrowseBoard, BrowseBoardStatic } from "./browse-board";
import { LatestPosts } from "./latest-posts";

export const revalidate = 60; // new, filled or ended listings show within a minute
export const metadata = mgpBrowseMeta();

export default async function BrowsePage() {
  const [all, posts, players] = await Promise.all([getGuestOpportunities(), getGuestPosts().catch(() => []), getPlayerProfiles().catch(() => [])]);
  const items = await buildBoardItems(all, posts, players);
  const latest = [...items].sort((a, b) => ((a.createdAt || "") < (b.createdAt || "") ? 1 : -1)).slice(0, 40);
  return (
    <MgpPage width="wide">
      <h1 className="text-3xl sm:text-[42px] font-extrabold tracking-tight text-primary mb-5">Search</h1>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] max-w-[1240px]">
        <div className="min-w-0">
          {/* Fallback = the same list, server-rendered, so search engines see every listing (Neil, 2026-12-17). */}
          <Suspense fallback={<BrowseBoardStatic items={items} />}>
            <BrowseBoard items={items} />
          </Suspense>
        </div>
        {/* Quick Posts as a feed: the newest listings, whatever kind (Neil 2026-12-17). */}
        <aside aria-label="Latest posts" className="lg:border-l lg:border-gray-200 lg:pl-6">
          <LatestPosts items={latest} />
        </aside>
      </div>
    </MgpPage>
  );
}
