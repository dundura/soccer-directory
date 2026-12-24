// Girls Academy clubs hero on the GA pillar post (Neil 2026-12-24): same look as the ECNL clubs hero
// (stadium photo, red-line kicker, big italic headline, club search, conference chips). Picking a club
// opens its profile page at /girls-academy/<club>. The headline is styled text, not a heading.
import { GA_ART, GA_CONFERENCES, GA_LABEL, GA_RANKING_ID, gaConfId, gaSearchClubs } from "@/data/ga-profiles";
import { EcnlSearch } from "./ecnl-search";
import "./academy-search.css";

export function GaHero() {
  const clubs = gaSearchClubs();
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
          <EcnlSearch clubs={clubs} rankingId={GA_RANKING_ID} label={GA_LABEL} side="girls" hrefBase="/girls-academy" />
        </div>
      </div>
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
