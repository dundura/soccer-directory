// myguestplayers.com/clubs: the one club search (Neil 2026-12-24). Results come from the club pages we
// already have (see src/lib/club-index.ts) and each one opens that page. soccer-near-me.com has no copy:
// its "Clubs" menu item and search box ("powered by MyGuestPlayers") submit here.
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ClubGate } from "@/components/mgp/club-gate";
import { CLUB_FREE_ROWS, CLUB_GATE_COOKIE } from "@/lib/club-leagues";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { ClubCard, ClubLeagueChips, ClubPager, ClubSearchForm } from "@/components/mgp/club-search";
import { LEAGUE_NAME, LEAGUE_SLUG, CLUB_LEAGUES, searchClubs, stateListPage, stateName } from "@/lib/club-index";

type SP = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v || "").trim().slice(0, 80);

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
  // Email gate (Neil 2026-12-24): the first 6 results are open to everyone (and in the HTML for Google);
  // the rest unlock after an email. Club pages themselves are never gated.
  const unlocked = (await cookies()).get(CLUB_GATE_COOKIE)?.value === "1";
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
          {stateList && <p><a href={stateList}>Every club in {stateName(params.state)}, with a map ›</a></p>}
        </div>
        {shown.length ? (
          <>
            <ul className="cs-grid">{shown.map((c) => <ClubCard key={c.key} c={c} />)}</ul>
            {locked && (
              <div className="cs-locked">
                <ul className="cs-grid cs-blur" aria-hidden="true">{teaser.map((c) => <ClubCard key={c.key} c={c} preview />)}</ul>
                <ClubGate total={r.total} />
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
          {r.allCount.toLocaleString()} clubs: ECNL, MLS NEXT, Girls Academy and MLS academy pages on MyGuestPlayers, plus club listings on Soccer Near Me.
          Missing your club? <a href="https://www.soccer-near-me.com/get-listed" className="font-bold underline">Add it on Soccer Near Me</a>.
        </p>
      </div>
    </MgpPage>
  );
}
