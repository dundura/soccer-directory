// myguestplayers.com/futsal: the futsal section (Neil 2026-12-22). Guest play listings, players and
// tournaments whose title, event or text mention futsal, plus Soccer Near Me futsal teams looking for players.
import type { Metadata } from "next";
import { getFutsalTeams, getGuestOpportunities, getGuestPosts, getPlayerProfiles, getTournaments } from "@/lib/db";
import { buildBoardItems } from "@/lib/board-items";
import { isFutsalTournament, splitTournaments, tournamentCard } from "@/lib/mgp-tournaments";
import { metaLine, MgpPage } from "@/components/mgp/mgp-ui";
import { MgpBanner, MgpEmpty } from "@/components/mgp/mgp-cards";
import { MgpCardGrid } from "@/components/mgp/mgp-card-grid";
import { MgpIcon } from "@/components/mgp/mgp-icon";
import { FindTeamTabs } from "@/components/mgp/find-team-tabs";
import type { BoardItem } from "@/app/guest-play/board";
import type { FutsalTeam } from "@/lib/types";
import { dedupeByTitle, snmEventCards } from "@/lib/shared-listings";

export const revalidate = 300;
export const metadata: Metadata = {
  title: { absolute: "Futsal Guest Players, Teams and Tournaments | MyGuestPlayers" },
  description: "Futsal teams looking for guest players, futsal players open to guest play, and upcoming futsal tournaments.",
  alternates: { canonical: "https://myguestplayers.com/find-a-team?type=futsal" },
};

function futsalTeamCard(t: FutsalTeam): BoardItem {
  const loc = [t.city, t.state].filter(Boolean).join(", ");
  return {
    id: `futsal-${t.id}`, kind: "team", href: `https://www.soccer-near-me.com/futsal/${t.slug}`, title: t.name,
    meta: metaLine([[t.ageGroup, t.gender].filter(Boolean).join(" "), t.positionsNeeded, loc]),
    ageGroup: t.ageGroup || "", gender: t.gender || "", location: loc, region: t.state || "", position: t.positionsNeeded || "",
    sortKey: "", featured: !!t.featured, image: t.logo || undefined, logo: !!t.logo, futsal: true,
  };
}

function Section({ id, title, items, empty }: { id: string; title: string; items: BoardItem[]; empty?: React.ReactNode }) {
  if (!items.length && !empty) return null;
  return (
    <section id={id} aria-labelledby={`${id}-h`} style={{ marginTop: 40, scrollMarginTop: 20 }}>
      <div className="mg-listbar"><h2 id={`${id}-h`}>{title}</h2></div>
      {items.length ? <MgpCardGrid items={items} pageSize={6} /> : empty}
    </section>
  );
}

export default async function MgpFutsalPage() {
  const [opps, posts, players, tournaments, teams, snmFutsal, snmTourneys] = await Promise.all([
    getGuestOpportunities(), getGuestPosts().catch(() => []), getPlayerProfiles().catch(() => []),
    getTournaments().catch(() => []), getFutsalTeams().catch(() => []),
    snmEventCards("futsal"), snmEventCards("tournaments"),
  ]);
  const board = (await buildBoardItems(opps, posts, players)).filter((i) => i.futsal);
  // Soccer Near Me futsal events (club/team "Futsal" events) are openings too; one card per title.
  const baseOpenings = [...board.filter((i) => i.kind === "team"), ...teams.filter((t) => t.lookingForPlayers).map(futsalTeamCard)];
  const openings = [...baseOpenings, ...dedupeByTitle(snmFutsal, (i) => i.title, baseOpenings.map((i) => i.title))];
  const futsalPlayers = board.filter((i) => i.kind === "player");
  // Every other Soccer Near Me futsal team, so each SNM futsal listing shows here too.
  const otherTeams = teams.filter((t) => !t.lookingForPlayers).map(futsalTeamCard);
  const futsalTourneys = tournaments.filter(isFutsalTournament);
  const events = [
    ...splitTournaments(futsalTourneys).upcoming.map(tournamentCard),
    ...dedupeByTitle(snmTourneys.filter((e) => e.futsal), (e) => e.title, futsalTourneys.map((t) => t.name)),
  ];
  const nothing = !openings.length && !futsalPlayers.length && !events.length && !otherTeams.length;
  return (
    <MgpPage bare>
      <MgpBanner title="Futsal" text="Futsal teams looking for guest players, futsal players and futsal tournaments."
        action={<a className="mg-btn mg-secondary" href="/guest-play/posts/new"><MgpIcon name="plus" size={18} />Post a listing</a>} />
      <FindTeamTabs current="futsal" />
      <div className="mg-wrap mg-page mg-dir">
        <nav className="mg-seg" aria-label="Futsal">
          {openings.length > 0 && <a href="#openings">Teams</a>}
          {futsalPlayers.length > 0 && <a href="#players">Players</a>}
          <a href="#events">Tournaments</a>
          {otherTeams.length > 0 && <a href="#clubs">More teams</a>}
          <a href="/browse?tab=futsal">Browse futsal</a>
        </nav>
        {nothing && <MgpEmpty title="No futsal listings yet" text="Put futsal in your listing title and it shows here." icon="users" />}
        <Section id="openings" title="Futsal teams looking for players" items={openings} />
        <Section id="players" title="Futsal players" items={futsalPlayers} />
        <Section id="events" title="Futsal tournaments" items={events}
          empty={nothing ? undefined : <MgpEmpty title="No futsal tournaments yet" text="Running one? Add it free." href="/tournaments/new" cta="Add a tournament" icon="trophy" />} />
        <Section id="clubs" title="More futsal teams" items={otherTeams} />
      </div>
    </MgpPage>
  );
}
