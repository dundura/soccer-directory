// Canada college soccer hero on the pillar post (Neil 2026-12-24): Neil's titled art (pack 192, set 154)
// shown whole, the program search on a navy band under it (TitledHeroArt, like the other pillars), and a
// row of conference chips that jump to each conference section of the article.
import { CANADA_PROGRAMS, CONFERENCES } from "@/data/canada-college";
import { TitledHeroArt } from "./titled-hero-art";
import { PILLAR_ART } from "@/data/guide-banners";
import { CanadaSearch } from "./canada-search";
import "./academy-search.css";

export function CanadaHero() {
  const us = CANADA_PROGRAMS.filter((p) => p.assoc === "U SPORTS").length;
  const cc = CANADA_PROGRAMS.length - us;
  return (
    <section className="ac-hero" aria-label="College soccer in Canada">
      <TitledHeroArt art={PILLAR_ART.canada} />
      <div className="ih-band">
        <div className="ih-in">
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
