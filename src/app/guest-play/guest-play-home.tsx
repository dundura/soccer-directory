// The guest-play board page, shared by soccer-near-me.com/guest-play and myguestplayers.com/ (Neil, 2026-12-17).
// mgp: adds the intro + FAQ section and the structured data (myguestplayers.com only).
import { getFilledThisMonth } from "@/lib/mgp-engagement";
import { AlertSignup } from "@/components/mgp/alert-signup";
import { Suspense } from "react";
import { getGuestOpportunities, getGuestPosts, getPlayerProfiles } from "@/lib/db";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { JsonLd } from "@/components/mgp/json-ld";
import { buildBoardItems, homePicks } from "@/lib/board-items";
import { MGP_HOME_FAQ, MGP_HOME_INTRO, mgpHomeJsonLd } from "@/lib/mgp-home-faq";
import { BoardView, CommunityBoard } from "./board";

export async function GuestPlayHome({ mgp = false }: { mgp?: boolean }) {
  const [all, allPosts, filledThisMonth, players] = await Promise.all([
    getGuestOpportunities(),
    getGuestPosts().catch(() => []),
    getFilledThisMonth(),
    getPlayerProfiles().catch(() => []),
  ]);
  const items = homePicks(await buildBoardItems(all, allPosts, players));
  // On myguestplayers.com ?view= links 301 to /browse, so the buttons go there directly (Neil, 2026-12-17).
  const teamsHref = mgp ? "/browse?tab=teams" : "?view=teams#listings";
  const playersHref = mgp ? "/browse?tab=players" : "?view=players#listings";

  return (
    <MgpPage width="wide">
      {mgp && <JsonLd data={mgpHomeJsonLd()} />}
      <section className="text-center pt-2 pb-8 sm:pb-10">
        <h1 className="text-4xl sm:text-[56px] font-extrabold tracking-tight text-primary leading-tight">
          Find a team. Find a guest player.
        </h1>
        <p className="mt-3 text-lg sm:text-2xl text-primary">Guest player spots for youth tournaments, showcases and trips.</p>
        <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-7">
          <a href={teamsHref} className="sm:w-[324px] rounded-lg bg-accent px-6 py-4 text-xl font-bold text-white hover:bg-accent-hover transition-colors">Find a team</a>
          <a href={playersHref} className="sm:w-[324px] rounded-lg border-2 border-primary px-6 py-[14px] text-xl font-bold text-primary hover:bg-primary hover:text-white transition-colors">Find guest players</a>
        </div>
        {filledThisMonth > 0 && (
          <p className="mt-5 text-[17px] font-bold text-primary">
            {filledThisMonth === 1 ? "1 guest spot filled this month" : `${filledThisMonth} guest spots filled this month`}
          </p>
        )}
      </section>
      {/* Fallback = the same board, server-rendered, so the listings are in the page HTML (Neil, 2026-12-17). */}
      <Suspense fallback={<BoardView items={items} filters={false} />}>
        <CommunityBoard items={items} filters={false} />
      </Suspense>
      <div className="mt-12">
        <Suspense fallback={null}><AlertSignup /></Suspense>
      </div>
      {mgp && <MgpHomeFaq />}
    </MgpPage>
  );
}

/** Plain intro + FAQ under the board on myguestplayers.com; the FAQPage JSON-LD uses the same text. */
function MgpHomeFaq() {
  return (
    <section aria-labelledby="about-guest-play" className="mx-auto mt-14 max-w-[880px] border-t border-gray-200 pt-10 text-primary">
      <h2 id="about-guest-play" className="text-[28px] sm:text-[32px] font-bold">Guest player opportunities for youth soccer</h2>
      <div aria-hidden="true" className="mt-3 h-1 w-[60px] rounded bg-accent" />
      <p className="mt-4 text-[17px] leading-relaxed">{MGP_HOME_INTRO}</p>
      <h2 className="mt-10 text-[24px] sm:text-[28px] font-bold">Guest player questions</h2>
      <div aria-hidden="true" className="mt-3 h-1 w-[60px] rounded bg-accent" />
      <div className="mt-4 divide-y divide-gray-200">
        {MGP_HOME_FAQ.map((f) => (
          <div key={f.q} className="py-5">
            <h3 className="text-lg sm:text-[21px] font-bold">{f.q}</h3>
            <p className="mt-2 text-[16px] leading-relaxed">{f.a}</p>
            <a href={f.link.href} className="mt-2 inline-block text-[15px] font-bold text-accent hover:underline">{f.link.label} ›</a>
          </div>
        ))}
      </div>
    </section>
  );
}
