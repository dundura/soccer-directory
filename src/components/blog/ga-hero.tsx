// Girls Academy clubs hero on the GA pillar post (Neil 2026-12-24): same look as the ECNL clubs hero
// (stadium photo, red-line kicker, big italic headline, club search, conference chips). Picking a club
// opens its profile page at /girls-academy/<club>. The headline is styled text, not a heading.
// Under it: the top 10 with each club's crest (two rows of five, like the world academies hero), then
// the conference chips. Neil's rule: logos everywhere, initials when a club has none.
import { GA_ART, GA_CONFERENCES, GA_CREST_BASE, GA_LABEL, GA_NO_CREST, GA_RANKING_ID, gaConfId, gaCrest, gaProfilePath, gaProfiles, gaSearchClubs } from "@/data/ga-profiles";
import { ClubCrest } from "./club-crest";
import { EcnlSearch } from "./ecnl-search";
import "./academy-search.css";

export function GaHero() {
  const clubs = gaSearchClubs();
  const top = [...gaProfiles()].sort((a, b) => a.r - b.r).slice(0, 10);
  return (
    <section className="ac-hero" aria-label={`${GA_LABEL} clubs search`}>
      <div className="ac-top">
        <picture className="ac-bg">
          <source media="(max-width: 700px)" srcSet={GA_ART.hero.phone} />
          <source srcSet={`${GA_ART.hero.w960} 960w, ${GA_ART.hero.wide} 1920w`} sizes="100vw" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={GA_ART.hero.wide} alt="" width={1920} height={846} fetchPriority="high" decoding="async" />
        </picture>
        <div className="ac-in">
          <p className="ac-kicker">2026–27 Season</p>
          <p className="ac-title">Girls Academy<br />Clubs<span>.</span></p>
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
