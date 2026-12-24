// Canada college soccer hero on the pillar post (Neil 2026-12-24): same look as the world academies
// hero (stadium photo until the campus art lands, red-line kicker, big italic headline, program
// search), with a row of conference chips that jump to each conference section of the article.
import { CANADA_HERO_BG, CANADA_PROGRAMS, CONFERENCES } from "@/data/canada-college";
import { CanadaSearch } from "./canada-search";
import "./academy-search.css";

export function CanadaHero() {
  const us = CANADA_PROGRAMS.filter((p) => p.assoc === "U SPORTS").length;
  const cc = CANADA_PROGRAMS.length - us;
  return (
    <section className="ac-hero" aria-label="College soccer in Canada">
      <div className="ac-top">
        <picture className="ac-bg">
          <source media="(max-width: 700px)" srcSet={CANADA_HERO_BG.phone} />
          <source srcSet={`${CANADA_HERO_BG.w960} 960w, ${CANADA_HERO_BG.wide} 1920w`} sizes="100vw" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={CANADA_HERO_BG.wide} alt="" width={1920} height={700} fetchPriority="high" decoding="async" />
        </picture>
        <div className="ac-in">
          <p className="ac-kicker">2026–27 Season</p>
          <p className="ac-title">College Soccer<br />in Canada<span>.</span></p>
          <p className="ac-sub">{us} U SPORTS universities and {cc} CCAA colleges. Find a school.</p>
          <CanadaSearch />
        </div>
      </div>
      <nav className="ac-crests ec-confs" aria-label="Conferences">
        <div className="ac-crests-in">
          <span className="ec-confs-h">Conferences</span>
          <ul>
            {CONFERENCES.map((c) => (
              <li key={c.id}><a href={`#${c.id}`}><small>{c.assoc === "CCAA" ? "CCAA" : "U SPORTS"}</small> {c.name}</a></li>
            ))}
          </ul>
        </div>
      </nav>
    </section>
  );
}
