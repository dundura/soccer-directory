// Quick Posts board: short "want ads" from teams and players/parents. Both hosts.
import { Suspense } from "react";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { MyQuickPosts, QuickPostBoard } from "@/components/mgp/quick-posts";
import { getLiveQuickPosts } from "@/lib/mgp-quick-posts";
import { quickPostsMeta } from "@/lib/mgp-page-meta";
import { getGuestOpportunities, getGuestPosts, getPlayerProfiles } from "@/lib/db";
import { buildBoardItems } from "@/lib/board-items";
import { Column } from "@/app/guest-play/board";

export const revalidate = 60; // new, filled or deleted listings and Quick Posts show within a minute
export const metadata = quickPostsMeta("snm");

export default async function QuickPostsPage() {
  // Every listing posted on MyGuestPlayers shows here too, newest first: one workflow, not a separate Quick Post (Neil 2026-12-17).
  const [posts, opps, gposts, players] = await Promise.all([getLiveQuickPosts(), getGuestOpportunities(), getGuestPosts().catch(() => []), getPlayerProfiles().catch(() => [])]);
  const latest = (await buildBoardItems(opps, gposts, players)).sort((a, b) => ((a.createdAt || "") < (b.createdAt || "") ? 1 : -1));
  return (
    <MgpPage>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-[48px] font-extrabold tracking-tight text-primary leading-tight">Quick Posts</h1>
          <p className="mt-2 text-lg text-primary">The newest teams looking for players and players looking for a team.</p>
        </div>
        <div className="flex flex-col items-stretch sm:items-end gap-2 shrink-0">
          <a href="/guest-play/posts/new" className="rounded-lg bg-accent px-7 py-3.5 text-center text-[17px] font-bold text-white hover:bg-accent-hover">Post a listing</a>
        </div>
      </div>
      <div className="mt-8">
        <Suspense fallback={null}><MyQuickPosts /></Suspense>
        <Column heading="Latest listings" items={latest} emptyText="No listings yet." />
        {posts.length > 0 && <div className="mt-10"><QuickPostBoard posts={posts} /></div>}
      </div>
    </MgpPage>
  );
}
