// Youth soccer tournaments hero on the pillar post (Neil 2026-12-24): same look as the ECNL / MLS
// heroes (academy-search.css): photo, red-line kicker, big italic headline, the tournament search and
// a row of type chips that jump to the article's sections. The headline is styled text, not a heading.
import { TOURNAMENTS, TOURNAMENT_TYPES, tournamentPicks } from "@/data/tournaments";
import { TournamentSearch } from "./tournament-search";
import "./academy-search.css";
import "./tournament.css";
// Since 2026-12-24 (pack 192) the photo + styled headline is Neil's titled art, shown whole, with the search on a band under it.
import { TitledHeroArt } from "./titled-hero-art";
import { PILLAR_ART } from "@/data/guide-banners";

export const TOURNAMENT_TABLE_ID = "tournament-list";

export function TournamentHero() {
  const us = TOURNAMENTS.filter((t) => t.co === "USA").length;
  const intl = TOURNAMENTS.length - us;
  const counts = new Map<string, number>();
  for (const t of TOURNAMENTS) counts.set(t.t, (counts.get(t.t) ?? 0) + 1);
  return (
    <section className="ac-hero tm-hero" aria-label="Youth soccer tournament search">
      <TitledHeroArt art={PILLAR_ART.tournaments} />
      <div className="ih-band">
        <div className="ih-in">
          <p className="ac-sub">{us} US events + {intl} international. Dates, ages and guest play.</p>
          <TournamentSearch rows={tournamentPicks()} tableId={TOURNAMENT_TABLE_ID} />
        </div>
      </div>
      <nav className="ac-crests ec-confs" aria-label="Tournament types">
        <div className="ac-crests-in">
          <span className="ec-confs-h">Jump to</span>
          <ul>
            {TOURNAMENT_TYPES.filter((x) => counts.get(x.t)).map((x) => (
              <li key={x.id}><a href={`#${x.id}`}>{x.label} <small>{counts.get(x.t)}</small></a></li>
            ))}
          </ul>
        </div>
      </nav>
    </section>
  );
}
