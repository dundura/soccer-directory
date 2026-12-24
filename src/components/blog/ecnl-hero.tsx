// ECNL clubs hero on the two ECNL pillar posts (Neil 2026-12-24, his ChatGPT art ecnl-girls/boys-hero-1920):
// stadium photo, red-line kicker, big italic headline, the club search and a row of conference chips.
// Same look as the MLS academy hero (academy-search.css). The headline is styled text, not a heading.
import { ECNL, type EcnlGender } from "@/data/ecnl-clubs";
import { EcnlSearch } from "./ecnl-search";
import "./academy-search.css";

export function EcnlHero({ gender }: { gender: EcnlGender }) {
  const s = ECNL[gender];
  return (
    <section className="ac-hero" aria-label={`${s.label} clubs search`}>
      <div className="ac-top">
        <picture className="ac-bg">
          <source media="(max-width: 700px)" srcSet={s.bg.phone} />
          <source srcSet={`${s.bg.w960} 960w, ${s.bg.wide} 1920w`} sizes="100vw" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.bg.wide} alt="" width={1920} height={846} fetchPriority="high" decoding="async" />
        </picture>
        <div className="ac-in">
          <p className="ac-kicker">2026–27 Season</p>
          <p className="ac-title">{s.label}<br />Clubs<span>.</span></p>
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
