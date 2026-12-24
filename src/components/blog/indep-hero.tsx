// Independent MLS NEXT academies hero on the pillar post (Neil 2026-12-24): same look as the MLS and
// world academy heroes (stadium photo, red-line kicker, big italic headline, club search), with a row
// of top-10 chips under it. The headline is styled text, not a heading: the post keeps its one H1.
import { INDEP_CLUBS, INDEP_HERO_BG, indepProfilePath } from "@/data/mlsnext-independent";
import { IndepSearch } from "./indep-search";
import "./academy-search.css";

export function IndepHero() {
  return (
    <section className="ac-hero" aria-label="Independent MLS NEXT academies">
      <div className="ac-top">
        <picture className="ac-bg">
          <source media="(max-width: 700px)" srcSet={INDEP_HERO_BG.phone} />
          <source srcSet={`${INDEP_HERO_BG.w960} 960w, ${INDEP_HERO_BG.wide} 1920w`} sizes="100vw" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={INDEP_HERO_BG.wide} alt="" width={1920} height={700} fetchPriority="high" decoding="async" />
        </picture>
        <div className="ac-in">
          <p className="ac-kicker">MLS NEXT · 2026–27</p>
          <p className="ac-title">Independent<br />Academies<span>.</span></p>
          <p className="ac-sub">The {INDEP_CLUBS.length} independent Homegrown Division academies, ranked on published numbers.</p>
          <IndepSearch />
        </div>
      </div>
      <nav className="ac-crests ec-confs" aria-label="Top 10 independent academies">
        <div className="ac-crests-in">
          <span className="ec-confs-h">Top 10</span>
          <ul>
            {INDEP_CLUBS.slice(0, 10).map((c) => (
              <li key={c.slug}><a href={c.g ? `/blog/${c.g}` : indepProfilePath(c.slug)}><small>#{c.r}</small> {c.n}</a></li>
            ))}
          </ul>
        </div>
      </nav>
    </section>
  );
}
