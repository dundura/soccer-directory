// myguestplayers.com/tournaments: youth soccer tournaments (Neil 2026-12-22). Same approved rows as
// soccer-near-me.com/tournaments; tournament directors add theirs with "Add a tournament".
import type { Metadata } from "next";
import { getTournaments } from "@/lib/db";
import { splitTournaments, tournamentCard } from "@/lib/mgp-tournaments";
import { MgpPage } from "@/components/mgp/mgp-ui";
import { MgpBanner, MgpEmpty } from "@/components/mgp/mgp-cards";
import { MgpCardGrid } from "@/components/mgp/mgp-card-grid";
import { MgpIcon } from "@/components/mgp/mgp-icon";
import { FindTeamTabs } from "@/components/mgp/find-team-tabs";
import { dedupeByTitle, snmEventCards } from "@/lib/shared-listings";

export const revalidate = 300;
export const metadata: Metadata = {
  title: { absolute: "Youth Soccer Tournaments | MyGuestPlayers" },
  description: "Upcoming youth soccer and futsal tournaments. Tournament directors can add their events free.",
  alternates: { canonical: "https://myguestplayers.com/find-a-team?type=tournaments" },
};

export default async function MgpTournamentsPage() {
  const [tournaments, snmEvents] = await Promise.all([getTournaments().catch(() => []), snmEventCards("tournaments")]);
  const { upcoming, past } = splitTournaments(tournaments);
  // Plus club/team tournament events posted on Soccer Near Me (one record, shown on both sites).
  const items = [...upcoming.map(tournamentCard), ...dedupeByTitle(snmEvents, (e) => e.title, tournaments.map((t) => t.name))];
  const previous = past.map((t) => ({ ...tournamentCard(t), past: true }));
  return (
    <MgpPage bare>
      <MgpBanner title="Tournaments" text="Upcoming youth soccer and futsal tournaments. Running one? Add it free."
        action={<a className="mg-btn mg-secondary" href="/tournaments/new"><MgpIcon name="plus" size={18} />Add a tournament</a>} />
      <FindTeamTabs current="tournaments" />
      <div className="mg-wrap mg-page mg-dir">
        <nav className="mg-seg" aria-label="Tournaments">
          <a href="#upcoming" aria-current="page">Upcoming</a>
          {previous.length > 0 && <a href="#previous">Previous</a>}
        </nav>
        <section id="upcoming" aria-labelledby="tn-up" style={{ scrollMarginTop: 20 }}>
          <div className="mg-listbar"><h2 id="tn-up">{items.length} upcoming {items.length === 1 ? "tournament" : "tournaments"}</h2></div>
          {items.length ? <MgpCardGrid items={items} /> : <MgpEmpty title="No upcoming tournaments yet" text="Tournament directors can add theirs free." href="/tournaments/new" cta="Add a tournament" icon="trophy" />}
        </section>
        {previous.length > 0 && (
          <section id="previous" aria-labelledby="tn-prev" style={{ marginTop: 54, scrollMarginTop: 20 }}>
            <div className="mg-listbar"><h2 id="tn-prev">Previous tournaments</h2></div>
            <MgpCardGrid items={previous} pageSize={6} />
          </section>
        )}
      </div>
    </MgpPage>
  );
}
