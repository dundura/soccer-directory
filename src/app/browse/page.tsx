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
  const latest = [...items].sort((a, b) => ((a.createdAt || "") < (b.createdAt || "") ? 1 : -1)).slice(0, 8);
  return (
    <MgpPage width="wide">
      <h1 className="text-3xl sm:text-[42px] font-extrabold tracking-tight text-primary mb-5">Search</h1>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px] max-w-[1240px]">
        <div className="min-w-0">
          <Suspense>
            <BrowseBoard items={items} />
          </Suspense>
        </div>
        {/* Quick Posts as a feed: the newest listings, whatever kind (Neil 2026-12-17). */}
        <aside aria-label="Latest posts" className="lg:border-l lg:border-gray-200 lg:pl-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-bold text-primary">Latest posts</h2>
            <a href="/browse?tab=all#listings" className="text-[15px] font-bold text-accent hover:underline">View all ›</a>
          </div>
          <div aria-hidden="true" className="mt-2 h-1 w-[48px] rounded bg-accent" />
          {latest.length === 0 ? <p className="mt-4 text-muted">No posts yet.</p> : (
            <ul className="mt-3">
              {latest.map((i) => (
                <li key={i.id} className="border-b border-gray-200">
                  <a href={i.href} className="group block py-3">
                    {/* Pill: navy for teams needing players, red for players looking for a team. */}
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white ${i.kind === "team" ? "bg-primary" : "bg-accent"}`}>{i.kind === "team" ? "Team" : "Player"}</span>
                    <span className="mt-1 block text-[16px] font-bold leading-snug text-primary group-hover:text-accent">{i.title}</span>
                    {i.meta && <span className="block text-[14px] text-muted">{i.meta}</span>}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </MgpPage>
  );
}
