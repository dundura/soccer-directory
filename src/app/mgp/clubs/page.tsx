// myguestplayers.com/clubs: the one club search (Neil 2026-12-24). Results come from the club pages we
// already have (see src/lib/club-index.ts) and each one opens that page. soccer-near-me.com has no copy:
// its "Clubs" menu item and search box ("powered by MyGuestPlayers") submit here.
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SignupWall } from "@/components/mgp/guest-guide";
import { auth } from "@/lib/auth";
import { CLUB_FREE_ROWS, CLUB_GATE_COOKIE } from "@/lib/club-leagues";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { ClubCard, ClubLeagueChips, ClubPager, ClubSearchForm } from "@/components/mgp/club-search";
import { LEAGUE_NAME, LEAGUE_SLUG, CLUB_LEAGUES, searchClubs, stateListPage, stateName } from "@/lib/club-index";

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v || "").trim().slice(0, 80);

/** "NC" -> "north-carolina" (the Find Your Club popup's state value). */
const stateSlugOf = (code: string) => { const n = code.length === 2 ? stateName(code) : ""; return n ? n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : undefined; };

function heading(state: string, league: string) {
  const lg = CLUB_LEAGUES.find((l) => LEAGUE_SLUG[l] === league);
  const where = state === "CAN" ? "Canada" : state === "INTL" ? "outside the US & Canada" : state ? stateName(state) : "";
  const what = lg ? `${LEAGUE_NAME[lg]} clubs` : "Youth soccer clubs";
  return where ? `${what} in ${where}` : what;
}

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const sp = await searchParams;
  const state = one(sp.state).toUpperCase();
  const league = one(sp.league);
  const filtered = !!(one(sp.q) || one(sp.city) || one(sp.page));
  const title = state || league ? `${heading(state, league)} | MyGuestPlayers` : "Youth Soccer Club Search | MyGuestPlayers";
  const u = new URLSearchParams();
  if (state) u.set("state", state);
  if (league) u.set("league", league);
  return {
    title: { absolute: title },
    description: "Search youth soccer clubs by name, state, city and league (ECNL, MLS NEXT, Girls Academy, ECNL RL, NPL and more). Each result opens the club's page.",
    alternates: { canonical: `https://myguestplayers.com/clubs${u.toString() ? `?${u}` : ""}` },
    // Typed searches and later pages aren't separate pages for Google; state/league views are.
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function MgpClubsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const params = { q: one(sp.q), state: one(sp.state).toUpperCase(), city: one(sp.city), league: one(sp.league), page: one(sp.page) };
  // Sign-up wall (Neil 2026-12-25, "they see some, and then it's walled"): the first 3 results are open to everyone (and
  // in the HTML for Google); the rest unlock after the Find Your Club sign-up (cookie) or for signed-in visitors. Club
  // pages themselves are never walled. Only the 3 blurred teaser cards (name, place, leagues; no links) are in the HTML.
  const unlocked = (await cookies()).get(CLUB_GATE_COOKIE)?.value === "1" || !!(await auth().catch(() => null))?.user;
  const r = await searchClubs({ ...params, page: unlocked ? Number(params.page) || 1 : 1 });
  const locked = !unlocked && r.total > CLUB_FREE_ROWS;
  const shown = locked ? r.rows.slice(0, CLUB_FREE_ROWS) : r.rows;
  const teaser = locked ? r.rows.slice(CLUB_FREE_ROWS, CLUB_FREE_ROWS + 3) : [];
  const stateList = params.state ? stateListPage(params.state) : null;
  const title = heading(params.state, params.league);
  const typed = params.q || params.city;
  return (
    <MgpPage bare>
      <section className="cs-hero">
        <div className="mg-wrap">
          <h1>{params.state || params.league ? title : "Find a youth soccer club"}</h1>
          <p className="cs-sub">Search by club name, state or city. Every result opens the club&apos;s page.</p>
          <ClubSearchForm q={params.q} state={params.state} city={params.city} league={params.league} />
        </div>
      </section>
      <div className="mg-wrap cs-page">
        <ClubLeagueChips params={params} active={r.league} counts={r.counts} />
        <div className="cs-bar">
          <h2>{r.total.toLocaleString()} {r.total === 1 ? "club" : "clubs"}{typed ? ` for “${[params.q, params.city].filter(Boolean).join(", ")}”` : ""}</h2>
          {stateList && !locked && <p><a href={stateList}>Every club in {stateName(params.state)}, with a map ›</a></p>}
        </div>
        {shown.length ? (
          <>
            <ul className="cs-grid">{shown.map((c) => <ClubCard key={c.key} c={c} />)}</ul>
            {locked && (
              <div className="cs-locked">
                <ul className="cs-grid sw-behind" aria-hidden="true">{teaser.map((c) => <ClubCard key={c.key} c={c} preview />)}</ul>
                <SignupWall total={r.total} noun={r.total === 1 ? "result" : "results"} state={params.state ? stateSlugOf(params.state) : undefined} server />
              </div>
            )}
          </>
        ) : (
          <div className="cs-empty">
            <p><strong>No clubs match that search.</strong></p>
            <p>Try fewer words, another state, or <a href="/clubs" className="font-bold underline">see all clubs</a>.</p>
          </div>
        )}
        {!locked && <ClubPager params={params} page={r.page} pages={r.pages} />}
        <p className="cs-note">
          {r.allCount.toLocaleString()} clubs: ECNL, MLS NEXT, Girls Academy and MLS academy pages on MyGuestPlayers, plus directory club listings.
          Missing your club? <a href="https://myguestplayers.com/get-listed" className="font-bold underline">Add it here</a>.
        </p>
      </div>
    </MgpPage>
  );
}
