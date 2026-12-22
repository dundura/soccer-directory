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
import type { BoardItem } from "@/app/guest-play/board";
import type { FutsalTeam } from "@/lib/types";

export const revalidate = 300;
export const metadata: Metadata = {
  title: { absolute: "Futsal Guest Players, Teams and Tournaments | MyGuestPlayers" },
  description: "Futsal teams looking for guest players, futsal players open to guest play, and upcoming futsal tournaments.",
  alternates: { canonical: "https://myguestplayers.com/futsal" },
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
  const [opps, posts, players, tournaments, teams] = await Promise.all([
    getGuestOpportunities(), getGuestPosts().catch(() => []), getPlayerProfiles().catch(() => []),
    getTournaments().catch(() => []), getFutsalTeams().catch(() => []),
  ]);
  const board = (await buildBoardItems(opps, posts, players)).filter((i) => i.futsal);
  const openings = [...board.filter((i) => i.kind === "team"), ...teams.filter((t) => t.lookingForPlayers).map(futsalTeamCard)];
  const futsalPlayers = board.filter((i) => i.kind === "player");
  const events = splitTournaments(tournaments.filter(isFutsalTournament)).upcoming.map(tournamentCard);
  const nothing = !openings.length && !futsalPlayers.length && !events.length;
  return (
    <MgpPage bare>
      <MgpBanner title="Futsal" text="Futsal teams looking for guest players, futsal players and futsal tournaments."
        action={<a className="mg-btn mg-secondary" href="/guest-play/posts/new"><MgpIcon name="plus" size={18} />Post a listing</a>} />
      <div className="mg-wrap mg-page mg-dir">
        <nav className="mg-seg" aria-label="Futsal">
          {openings.length > 0 && <a href="#openings">Teams</a>}
          {futsalPlayers.length > 0 && <a href="#players">Players</a>}
          <a href="#events">Tournaments</a>
          <a href="/browse?tab=futsal">Browse futsal</a>
        </nav>
        {nothing && <MgpEmpty title="No futsal listings yet" text="Put futsal in your listing title and it shows here." icon="users" />}
        <Section id="openings" title="Futsal teams looking for players" items={openings} />
        <Section id="players" title="Futsal players" items={futsalPlayers} />
        <Section id="events" title="Futsal tournaments" items={events}
          empty={nothing ? undefined : <MgpEmpty title="No futsal tournaments yet" text="Running one? Add it free." href="/tournaments/new" cta="Add a tournament" icon="trophy" />} />
      </div>
    </MgpPage>
  );
}
