// HBCU soccer hero on the pillar post (Neil 2026-12-24): same look as the MLS / world academy heroes
// (photo, red-line kicker, big italic headline, search), with a row of division chips that jump to
// each division's section. No school logos or marks. The headline is styled text, not a heading.
import { HBCU_DIVISIONS, HBCU_HERO_BG, HBCU_SCHOOLS } from "@/data/hbcu-soccer";
import { HbcuSearch } from "./hbcu-search";
import "./academy-search.css";

export function HbcuHero() {
  const n = HBCU_SCHOOLS.length;
  return (
    <section className="ac-hero" aria-label="HBCU soccer programs">
      <div className="ac-top">
        <picture className="ac-bg">
          <source media="(max-width: 700px)" srcSet={HBCU_HERO_BG.phone} />
          <source srcSet={`${HBCU_HERO_BG.w960} 960w, ${HBCU_HERO_BG.wide} 1920w`} sizes="100vw" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={HBCU_HERO_BG.wide} alt="" width={1920} height={700} fetchPriority="high" decoding="async" />
        </picture>
        <div className="ac-in">
          <p className="ac-kicker">2026–27 Season</p>
          <p className="ac-title">HBCU<br />Soccer<span>.</span></p>
          <p className="ac-sub">All {n} HBCUs with soccer, by division.</p>
          <HbcuSearch />
        </div>
      </div>
      <nav className="ac-crests ec-confs" aria-label="HBCU soccer by division">
        <div className="ac-crests-in">
          <span className="ec-confs-h">Divisions</span>
          <ul>
            {HBCU_DIVISIONS.map((d) => {
              const c = HBCU_SCHOOLS.filter((s) => s.div === d.div).length;
              return c ? (
                <li key={d.div}><a href={`#${d.id}`}>{d.label} <small>{c}</small></a></li>
              ) : null;
            })}
          </ul>
        </div>
      </nav>
    </section>
  );
}
