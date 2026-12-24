// ECNL clubs hero on the two ECNL pillar posts (Neil 2026-12-24, his ChatGPT art ecnl-girls/boys-hero-1920):
// stadium photo, red-line kicker, big italic headline, the club search and a row of conference chips.
// Same look as the MLS academy hero (academy-search.css). The headline is styled text, not a heading.
import { ECNL, type EcnlGender } from "@/data/ecnl-clubs";
import { EcnlSearch } from "./ecnl-search";
import "./academy-search.css";
// Since 2026-12-24 (pack 192) the photo + styled headline is Neil's titled art, shown whole, with the search on a band under it.
import { TitledHeroArt } from "./titled-hero-art";
import { PILLAR_ART } from "@/data/guide-banners";

export function EcnlHero({ gender }: { gender: EcnlGender }) {
  const s = ECNL[gender];
  return (
    <section className="ac-hero" aria-label={`${s.label} clubs search`}>
      <TitledHeroArt art={gender === "girls" ? PILLAR_ART.ecnlGirls : PILLAR_ART.ecnlBoys} />
      <div className="ih-band">
        <div className="ih-in">
          <p className="ac-sub">Full list + rankings for all {s.clubs.length} clubs.</p>
          <EcnlSearch clubs={s.clubs} rankingId={s.rankingId} label={s.label} side={gender} />
        </div>
      </div>
      <nav className="ac-crests ec-confs" aria-label={`${s.label} conferences`}>
        <div className="ac-crests-in">
          <span className="ec-confs-h">Conferences</span>
          <ul>
            {s.conferences.map(([name, id, n]) => (
              <li key={id}><a href={`#${id}`}>{name} <small>{n}</small></a></li>
            ))}
          </ul>
        </div>
      </nav>
    </section>
  );
}
