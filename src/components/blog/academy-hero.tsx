// MLS academy hero on the pillar post (Neil 2026-12-23, from his ChatGPT design MLS-Stadium-1920):
// stadium photo, red-line kicker, big italic headline, subline, the academy search and a crest row.
// The headline is styled text, not a heading: the post keeps its one H1 below.
import { MLS_HERO_BG } from "@/data/mls-academies";
import { AcademySearch, CrestStrip } from "./academy-search";

export function AcademyHero() {
  return (
    <section className="ac-hero" aria-label="MLS academy guides">
      <div className="ac-top">
        <picture className="ac-bg">
          <source media="(max-width: 700px)" srcSet={MLS_HERO_BG.phone} />
          <source srcSet={`${MLS_HERO_BG.w960} 960w, ${MLS_HERO_BG.wide} 1920w`} sizes="100vw" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={MLS_HERO_BG.wide} alt="" width={1920} height={700} fetchPriority="high" decoding="async" />
        </picture>
        <div className="ac-in">
          <p className="ac-kicker">2026–27 Season</p>
          <p className="ac-title">MLS Academy<br />Guides<span>.</span></p>
          <p className="ac-sub">Tryouts, teams and guest play for all 30 clubs.</p>
          <AcademySearch />
        </div>
      </div>
      <CrestStrip />
    </section>
  );
}
