// Independent MLS NEXT academies hero on the pillar post (Neil 2026-12-24): Neil's ChatGPT hero art (the
// headline is in the picture), the club search on a navy band under it, then the top 10 as crest chips
// in two rows of five, like the world academies hero. The post keeps its one H1.
import { INDEP_CLUBS, INDEP_PILLAR_ART, indepCrest, indepProfilePath } from "@/data/mlsnext-independent";
import { IndepSearch } from "./indep-search";
import { IndepCrest as ClubCrest } from "./indep-crest";
import "./academy-search.css";

export function IndepHero() {
  return (
    <section className="ac-hero ih" aria-label="Independent MLS NEXT academies">
      <div className="ih-art">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={INDEP_PILLAR_ART.header}
          srcSet={`${INDEP_PILLAR_ART.w960} 960w, ${INDEP_PILLAR_ART.header} 1600w`}
          sizes="(max-width: 1600px) 100vw, 1600px"
          alt="Best MLS NEXT academies (not the pro clubs) 2026-27"
          width={1600}
          height={900}
          fetchPriority="high"
          decoding="async"
        />
      </div>
      <div className="ih-band">
        <div className="ih-in">
          <p className="ac-sub">The {INDEP_CLUBS.length} independent Homegrown Division academies, ranked on published numbers.</p>
          <IndepSearch />
        </div>
      </div>
      <nav className="ac-crests wh-top" aria-label="Top 10 independent academies">
        <div className="wh-top-in">
          <span className="ec-confs-h">Top 10</span>
          <ol>
            {INDEP_CLUBS.slice(0, 10).map((c) => (
              <li key={c.slug}>
                <a href={c.g ? `/blog/${c.g}` : indepProfilePath(c.slug)}>
                  <ClubCrest src={indepCrest(c.slug)} name={c.n} size={40} className="ih-crest" />
                  <span><small>#{c.r}</small> {c.n}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </nav>
    </section>
  );
}
