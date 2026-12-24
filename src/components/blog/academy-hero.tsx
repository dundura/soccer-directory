// MLS academy hero on the pillar post (Neil 2026-12-23, from his ChatGPT design MLS-Stadium-1920):
// stadium photo, red-line kicker, big italic headline, subline, the academy search and a crest row.
// The headline is styled text, not a heading: the post keeps its one H1 below.
import { AcademySearch, CrestStrip } from "./academy-search";
// Since 2026-12-24 (pack 192) the photo + styled headline is Neil's titled art, shown whole, with the search on a band under it.
import { TitledHeroArt } from "./titled-hero-art";
import { PILLAR_ART } from "@/data/guide-banners";

export function AcademyHero() {
  return (
    <section className="ac-hero" aria-label="MLS academy guides">
      <TitledHeroArt art={PILLAR_ART.mls} />
      <div className="ih-band">
        <div className="ih-in">
          <p className="ac-sub">Tryouts, teams and guest play for all 30 clubs.</p>
          <AcademySearch />
        </div>
      </div>
      <CrestStrip />
    </section>
  );
}
