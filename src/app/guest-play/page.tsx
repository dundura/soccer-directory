import { pageMeta } from "@/lib/og";
import { getFilledThisMonth } from "@/lib/mgp-engagement";
import { AlertSignup } from "@/components/mgp/alert-signup";
import { Suspense } from "react";
import { getGuestOpportunities, getGuestPosts, getPlayerProfiles } from "@/lib/db";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { buildBoardItems, homePicks } from "@/lib/board-items";
import { CommunityBoard } from "./board";

export const revalidate = 60; // new, filled or deleted listings and Quick Posts show within a minute

export const metadata = pageMeta("/guest-play", "Guest Player Opportunities | Soccer Near Me", "Find a team or find a guest player. Guest player spots for youth tournaments, showcases and trips.");

export default async function GuestPlayPage() {
  const [all, allPosts, filledThisMonth, players] = await Promise.all([
    getGuestOpportunities(),
    getGuestPosts().catch(() => []),
    getFilledThisMonth(),
    getPlayerProfiles().catch(() => []),
  ]);
  const items = homePicks(await buildBoardItems(all, allPosts, players));

  return (
    <MgpPage width="wide">
      <section className="text-center pt-2 pb-8 sm:pb-10">
        <h1 className="text-4xl sm:text-[56px] font-extrabold tracking-tight text-primary leading-tight">
          Find a team. Find a guest player.
        </h1>
        <p className="mt-3 text-lg sm:text-2xl text-primary">Guest player spots for youth tournaments, showcases and trips.</p>
        <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-7">
          <a href="?view=teams#listings" className="sm:w-[324px] rounded-lg bg-accent px-6 py-4 text-xl font-bold text-white hover:bg-accent-hover transition-colors">Find a team</a>
          <a href="?view=players#listings" className="sm:w-[324px] rounded-lg border-2 border-primary px-6 py-[14px] text-xl font-bold text-primary hover:bg-primary hover:text-white transition-colors">Find guest players</a>
        </div>
        {filledThisMonth > 0 && (
          <p className="mt-5 text-[17px] font-bold text-primary">
            {filledThisMonth === 1 ? "1 guest spot filled this month" : `${filledThisMonth} guest spots filled this month`}
          </p>
        )}
      </section>
      <Suspense>
        <CommunityBoard items={items} filters={false} />
      </Suspense>
      <div className="mt-12">
        <Suspense fallback={null}><AlertSignup /></Suspense>
      </div>
    </MgpPage>
  );
}
