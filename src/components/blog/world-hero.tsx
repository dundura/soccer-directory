// World academies hero on the two world pillar posts (Neil 2026-12-24): same look as the MLS academy
// hero (stadium photo, red-line kicker, big italic headline, search), with a row of top-10 chips in
// place of the crest row. The headline is styled text, not a heading. The top 10 show each club's
// crest, in two rows of five (Neil 2026-12-24: "needs to be their shields ... and two rows").
import { WORLD_ACADEMIES, WORLD_HERO_BG, worldCrest } from "@/data/world-academies";
import { WorldSearch } from "./world-search";
import "./academy-search.css";

export function WorldHero({ mode }: { mode: "pillar" | "ranking" }) {
  const ranked = WORLD_ACADEMIES.filter((a) => !a.spot && !a.us);
  return (
    <section className="ac-hero" aria-label="World football academy guides">
      <div className="ac-top">
        <picture className="ac-bg">
          <source media="(max-width: 700px)" srcSet={WORLD_HERO_BG.phone} />
          <source srcSet={`${WORLD_HERO_BG.w960} 960w, ${WORLD_HERO_BG.wide} 1920w`} sizes="100vw" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={WORLD_HERO_BG.wide} alt="" width={1920} height={700} fetchPriority="high" decoding="async" />
        </picture>
        <div className="ac-in">
          <p className="ac-kicker">2026–27 Season</p>
          <p className="ac-title">World&rsquo;s Top<br />Academies<span>.</span></p>
          <p className="ac-sub">{mode === "ranking" ? `The top ${ranked.length}, ranked on published numbers.` : `How US players really get seen by the top ${ranked.length}.`}</p>
          <WorldSearch />
        </div>
      </div>
      <nav className="ac-crests wh-top" aria-label="Top 10 academies">
        <div className="wh-top-in">
          <span className="ec-confs-h">Top 10</span>
          <ol>
            {ranked.slice(0, 10).map((a) => (
              <li key={a.slug}>
                <a href={`/blog/${a.slug}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={worldCrest(a)} alt="" width={48} height={48} loading="lazy" decoding="async" />
                  <span><small>#{a.r}</small> {a.n}</span>
                </a>
              </li>
            ))}
          </ol>
        </div>
      </nav>
    </section>
  );
}
