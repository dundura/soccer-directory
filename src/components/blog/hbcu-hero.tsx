// HBCU soccer hero on the pillar post (Neil 2026-12-24). Since Neil's titled art (pack 192, "153") the
// picture carries the headline, so it is shown whole with the school search on a navy band under it
// (TitledHeroArt, same as the other pillars). Under that: every school crest A-Z (Neil approved the 34
// crests 2026-12-24), each opening its program page, then division chips that jump to each section.
import { HBCU_DIVISIONS, HBCU_SCHOOLS, hbcuCrest, hbcuPath } from "@/data/hbcu-soccer";
import { PILLAR_ART } from "@/data/guide-banners";
import { HbcuSearch } from "./hbcu-search";
import { TitledHeroArt } from "./titled-hero-art";
import "./academy-search.css";

export function HbcuHero() {
  const n = HBCU_SCHOOLS.length;
  const az = [...HBCU_SCHOOLS].sort((a, b) => a.n.localeCompare(b.n));
  return (
    <section className="ac-hero" aria-label="HBCU soccer programs">
      <TitledHeroArt art={PILLAR_ART.hbcu} />
      <div className="ih-band">
        <div className="ih-in">
          <p className="ac-sub">All {n} HBCUs with soccer, by division.</p>
          <HbcuSearch />
        </div>
      </div>
      <nav className="ac-crests hh-crests" aria-label="HBCU soccer program pages">
        <div className="ac-crests-in">
          <ul>
            {az.map((s) => (
              <li key={s.slug}>
                <a href={hbcuPath(s.slug)} title={s.n}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={hbcuCrest(s.slug)} alt={s.n} width={84} height={84} loading="lazy" decoding="async" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>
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
