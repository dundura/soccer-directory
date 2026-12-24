// Girls Academy clubs hero on the GA pillar post (Neil 2026-12-24): same look as the ECNL clubs hero
// (stadium photo, red-line kicker, big italic headline, club search, conference chips). Picking a club
// opens its profile page at /girls-academy/<club>. The headline is styled text, not a heading.
// Under it: the top 10 with each club's crest (two rows of five, like the world academies hero), then
// the conference chips. Neil's rule: logos everywhere, initials when a club has none.
import { GA_CONFERENCES, GA_CREST_BASE, GA_LABEL, GA_NO_CREST, GA_RANKING_ID, gaConfId, gaCrest, gaProfilePath, gaProfiles, gaSearchClubs } from "@/data/ga-profiles";
import { ClubCrest } from "./club-crest";
import { EcnlSearch } from "./ecnl-search";
import "./academy-search.css";
// Since 2026-12-24 (pack 192) the photo + styled headline is Neil's titled art, shown whole, with the search on a band under it.
import { TitledHeroArt } from "./titled-hero-art";
import { PILLAR_ART } from "@/data/guide-banners";

export function GaHero() {
  const clubs = gaSearchClubs();
  const top = [...gaProfiles()].sort((a, b) => a.r - b.r).slice(0, 10);
  return (
    <section className="ac-hero" aria-label={`${GA_LABEL} clubs search`}>
      <TitledHeroArt art={PILLAR_ART.ga} />
      <div className="ih-band">
        <div className="ih-in">
          <p className="ac-sub">Full list + rankings for all {clubs.length} GA clubs.</p>
          <EcnlSearch clubs={clubs} rankingId={GA_RANKING_ID} label={GA_LABEL} side="girls" hrefBase="/girls-academy" crestBase={GA_CREST_BASE} noCrest={GA_NO_CREST} />
        </div>
      </div>
      <nav className="ac-crests wh-top" aria-label={`Top 10 ${GA_LABEL} clubs`}>
        <div className="wh-top-in">
          <span className="ec-confs-h">Top 10</span>
          <ol>
            {top.map((c) => (
              <li key={c.slug}>
                <a href={gaProfilePath(c.slug)}>
                  <ClubCrest src={gaCrest(c.slug)} name={c.n} size={48} />
                  <span><small>#{c.r}</small> {c.n}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </nav>
      <nav className="ac-crests ec-confs" aria-label={`${GA_LABEL} conferences`}>
        <div className="ac-crests-in">
          <span className="ec-confs-h">Conferences</span>
          <ul>
            {GA_CONFERENCES.map(([name, , n]) => (
              <li key={name}><a href={`#${gaConfId(name)}`}>{name} <small>{n}</small></a></li>
            ))}
          </ul>
        </div>
      </nav>
    </section>
  );
}
