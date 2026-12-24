// myguestplayers.com/clubs: the one club search (Neil 2026-12-24). Results come from the club pages we
// already have (see src/lib/club-index.ts) and each one opens that page. soccer-near-me.com has no copy:
// its "Clubs" menu item and search box ("powered by MyGuestPlayers") submit here.
import type { Metadata } from "next";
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
  const r = await searchClubs({ ...params, page: Number(params.page) || 1 });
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
        {r.rows.length ? (
          <ul className="cs-grid">{r.rows.map((c) => <ClubCard key={c.key} c={c} />)}</ul>
        ) : (
          <div className="cs-empty">
            <p><strong>No clubs match that search.</strong></p>
            <p>Try fewer words, another state, or <a href="/clubs" className="font-bold underline">see all clubs</a>.</p>
          </div>
        )}
        <ClubPager params={params} page={r.page} pages={r.pages} />
        <p className="cs-note">
          {r.allCount.toLocaleString()} clubs: ECNL, MLS NEXT, Girls Academy and MLS academy pages on MyGuestPlayers, plus club listings on Soccer Near Me.
          Missing your club? <a href="https://www.soccer-near-me.com/get-listed" className="font-bold underline">Add it on Soccer Near Me</a>.
        </p>
      </div>
    </MgpPage>
  );
}
